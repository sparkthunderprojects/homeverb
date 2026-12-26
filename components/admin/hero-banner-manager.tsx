'use client';

import { useState, useRef, useCallback } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Upload, Trash2, ImageIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

type Status = 'idle' | 'uploading' | 'success' | 'error';

export function HeroBannerManager({
  currentBannerUrl,
  bannerUpdatedAt,
}: {
  currentBannerUrl: string | null;
  bannerUpdatedAt: string | null;
}) {
  const supabase = createSupabaseBrowserClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [activeBanner, setActiveBanner] = useState<string | null>(currentBannerUrl);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus('idle');
    setMessage('');

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setStatus('error');
      setMessage('Please select a PNG, JPG or WEBP image.');
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setStatus('error');
      setMessage(`File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum size is 5MB.`);
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setStatus('idle');
    setMessage('');
  }, []);

  const handleApply = async () => {
    if (!selectedFile) return;

    setStatus('uploading');
    setMessage('');

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setStatus('error');
        setMessage('You must be signed in to upload a banner.');
        return;
      }

      // Generate a unique filename
      const ext = selectedFile.name.split('.').pop() || 'webp';
      const fileName = `hero-${Date.now()}.${ext}`;
      const filePath = `${fileName}`;

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('homeverb-hero-banners')
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: selectedFile.type,
        });

      if (uploadError) {
        setStatus('error');
        setMessage(`Upload failed: ${uploadError.message}`);
        return;
      }

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from('homeverb-hero-banners')
        .getPublicUrl(uploadData.path);

      const publicUrl = urlData.publicUrl;

      // Upsert into site_settings
      const { error: dbError } = await supabase
        .from('site_settings')
        .upsert(
          {
            key: 'hero_banner_url',
            value: publicUrl,
            updated_by: user.id,
          },
          { onConflict: 'key' }
        );

      if (dbError) {
        setStatus('error');
        setMessage(`Failed to save banner URL: ${dbError.message}`);
        return;
      }

      setActiveBanner(publicUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      setStatus('success');
      setMessage('Banner applied successfully. The homepage now shows your new hero image.');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'An unexpected error occurred.');
    }
  };

  const handleReset = async () => {
    setStatus('uploading');
    setMessage('');

    try {
      // Delete the setting from site_settings
      const { error: dbError } = await supabase
        .from('site_settings')
        .delete()
        .eq('key', 'hero_banner_url');

      if (dbError) {
        setStatus('error');
        setMessage(`Failed to reset banner: ${dbError.message}`);
        return;
      }

      setActiveBanner(null);
      setSelectedFile(null);
      setPreviewUrl(null);
      setStatus('success');
      setMessage('Banner removed. The homepage will now show the default hero design.');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'An unexpected error occurred.');
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setStatus('idle');
    setMessage('');
  };

  return (
    <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
      {/* Section header */}
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-slate-600" />
          <h2 className="text-base font-semibold text-slate-900">Hero Banner</h2>
        </div>
        <p className="mt-0.5 text-sm text-slate-500">
          Upload a custom hero background image for the homepage. If no banner is set, the default design is used.
        </p>
      </div>

      <div className="space-y-5 px-5 py-5">
        {/* Current banner preview */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Current banner</h3>
          {activeBanner ? (
            <div className="relative overflow-hidden rounded-[3px] border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeBanner}
                alt="Current hero banner"
                className="h-48 w-full object-cover"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                <p className="text-xs font-medium text-white">
                  Active banner
                  {bannerUpdatedAt && (
                    <span className="ml-2 text-white/70">
                      Updated {new Date(bannerUpdatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center rounded-[3px] border border-dashed border-slate-300 bg-slate-50">
              <div className="text-center">
                <ImageIcon className="mx-auto mb-1 h-8 w-8 text-slate-300" />
                <p className="text-sm text-slate-500">No custom banner set — using default</p>
              </div>
            </div>
          )}
        </div>

        {/* Upload area */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Upload new banner</h3>
          <div
            className="flex flex-col items-center justify-center rounded-[3px] border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 transition hover:border-teal-400"
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) {
                const fakeEvent = { target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>;
                handleFileChange(fakeEvent);
              }
            }}
            onDragOver={(e) => e.preventDefault()}
          >
            <Upload className="mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm text-slate-600">
              Drag and drop an image here, or
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 rounded-[3px] bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Browse files
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <p className="mt-2 text-xs text-slate-400">
              PNG, JPG or WEBP — maximum 5MB
            </p>
          </div>
        </div>

        {/* Selected file preview */}
        {selectedFile && previewUrl && (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">Selected image</h3>
            <div className="relative overflow-hidden rounded-[3px] border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Selected banner preview"
                className="h-48 w-full object-cover"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                <p className="text-xs font-medium text-white">
                  {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(1)}MB)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Status messages */}
        {status === 'success' && (
          <div className="flex items-center gap-2 rounded-[3px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-center gap-2 rounded-[3px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleApply}
            disabled={!selectedFile || status === 'uploading'}
            className="inline-flex items-center gap-2 rounded-[3px] bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === 'uploading' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Apply Banner
              </>
            )}
          </button>

          {selectedFile && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={status === 'uploading'}
              className="rounded-[3px] border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
          )}

          {activeBanner && (
            <button
              type="button"
              onClick={handleReset}
              disabled={status === 'uploading'}
              className="inline-flex items-center gap-2 rounded-[3px] border border-red-300 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Remove Banner
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
