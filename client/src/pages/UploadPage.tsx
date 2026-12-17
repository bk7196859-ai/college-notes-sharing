import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, UploadCloud } from 'lucide-react';
import { UploadNoteForm } from '../components/UploadNoteForm';

export function UploadPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-hero-mesh px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6 mb-6 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-white">
                <UploadCloud className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  Upload Study Notes
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Share verified PDF notes with your college community.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Reviewed before publishing
            </span>
          </div>

          <UploadNoteForm
            onSuccess={() => {
              setTimeout(() => navigate('/dashboard?tab=uploads'), 1200);
            }}
          />
        </div>
      </div>
    </div>
  );
}
