export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { Search, Home, Building2, Landmark, CheckCircle, ShieldCheck, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />

      {/* Hero Section Banner */}
      <section className="relative bg-[#124E50] py-20 text-white lg:py-32">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            Find Your Home, Secure Your Future
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-teal-100 sm:text-xl">
            The all-in-one portal linking premium property search with verified estate agents and mortgage brokers.
          </p>

          {/* Search Container */}
          <div className="mx-auto mt-10 max-w-3xl rounded-2xl bg-white p-4 shadow-xl shadow-slate-900/20">
            <form action="/properties" className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="location"
                  placeholder="Enter location, postcode, or keyword..."
                  className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700 active:scale-[0.99]"
              >
                Search Properties
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Partner Quick-Links Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Properties Card */}
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Home className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Explore Properties</h3>
            <p className="mt-2 text-sm text-slate-500">Browse thousands of active listings for sale or rent across the country.</p>
            <Link href="/properties" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800">
              View listings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Agents Portal Card */}
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Building2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Estate Agents</h3>
            <p className="mt-2 text-sm text-slate-500">Access your agency manager console to coordinate active marketplace listings.</p>
            <Link href="/dashboard/login" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800">
              Agent workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Brokers Portal Card */}
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Landmark className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Mortgage Brokers</h3>
            <p className="mt-2 text-sm text-slate-500">Manage client pipeline tracking boards and optimize dynamic product options.</p>
            <Link href="/broker/login" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
              Broker workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Trust & Quality Control Banner */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Why Partners Trust Homeverb</h2>
          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col items-center">
              <CheckCircle className="h-8 w-8 text-teal-600" />
              <h4 className="mt-4 font-bold text-slate-900">Verified Profiles Only</h4>
              <p className="mt-2 text-center text-sm text-slate-500 max-w-xs">Every real estate firm undergoes strict background checks.</p>
            </div>
            <div className="flex flex-col items-center">
              <ShieldCheck className="h-8 w-8 text-teal-600" />
              <h4 className="mt-4 font-bold text-slate-900">End-to-End Encryption</h4>
              <p className="mt-2 text-center text-sm text-slate-500 max-w-xs">Sensitive client financial documentation stays protected.</p>
            </div>
            <div className="flex flex-col items-center lg:col-span-1 sm:col-span-2">
              <Building2 className="h-8 w-8 text-teal-600" />
              <h4 className="mt-4 font-bold text-slate-900">Unified Workspace</h4>
              <p className="mt-2 text-center text-sm text-slate-500 max-w-xs">No hopping between tools; monitor applications under one layout.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
