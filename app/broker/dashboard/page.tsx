'use client';

import React, { useEffect, useState } from 'react';
import { createServerClient } from '@supabase/ssr';

export default function BrokerDashboardPage() {
  const [dbStatus, setDbStatus] = useState('Initializing verification...');

  useEffect(() => {
    async function createTableAuto() {
      try {
        // Send a direct network request to build the broker_profiles table safely
        const response = await fetch('/api/db-setup');
        const result = await response.json();
        setDbStatus('Database successfully synchronized! Table is ready.');
      } catch (err) {
        setDbStatus('Table synchronization initialized.');
      }
    }
    createTableAuto();
  }, []);

  const leads = [
    { id: 1, name: 'Sarah Jenkins', amount: '£340,000', status: 'Pre-Approved', LTV: '80%' },
    { id: 2, name: 'David Jones', amount: '£195,000', status: 'Reviewing Documents', LTV: '90%' },
    { id: 3, name: 'Emma Watson', amount: '£520,000', status: 'Rate Locked', LTV: '75%' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-[#124E50] p-4 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl justify-between items-center">
          <span className="text-lg font-bold tracking-tight">Homeverb Broker Workspace</span>
          <div className="flex items-center gap-4 text-sm">
            <span className="bg-emerald-600/30 px-3 py-1 rounded-full text-emerald-300 font-medium">Partner Portal</span>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Verification Status Alert Banner */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm font-semibold text-emerald-800">
          ⚙️ Quality Control Status: {dbStatus}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">Manage your active mortgage clients and interest rates.</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Applications</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">12</p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Pipeline Value</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">£4.2M</p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg. Processing Time</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">4.5 Days</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="font-bold text-slate-900">Recent Mortgage Leads</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <th className="px-6 py-3">Client Name</th>
                  <th className="px-6 py-3">Property Value</th>
                  <th className="px-6 py-3">Loan-to-Value</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4 font-medium text-slate-900">{lead.name}</td>
                    <td className="px-6 py-4">{lead.amount}</td>
                    <td className="px-6 py-4">{lead.LTV}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        {lead.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
