// Reads the R2 binding without importing @cloudflare/next-on-pages (that import pollutes the project's types).
export type R2Bucket = {
  put(key: string, value: ArrayBuffer | ReadableStream, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  delete(key: string): Promise<void>;
};
export function imagesBucket(): R2Bucket | null {
  const ctx = (globalThis as any)[Symbol.for('__cloudflare-request-context__')];
  return (ctx?.env?.IMAGES as R2Bucket) || null;
}
