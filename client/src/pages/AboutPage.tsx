import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Database, HeartHandshake, ShieldCheck, Upload } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <section className="bg-hero-mesh border-b border-slate-200 py-16 dark:border-slate-800">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            <BookOpen className="h-3.5 w-3.5" />
            Our Mission
          </span>
          <h1 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-5xl dark:text-white">
            Built so great lecture notes reach every student.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            College Notes Sharing connects students across campuses and departments so high-quality
            study guides, unit summaries, and formula sheets remain accessible long after a
            semester ends.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Moderated Academic Quality
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Every uploaded PDF enters a review queue. Moderators verify readability, subject
              metadata, and relevance before notes become publicly searchable.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-600 dark:bg-accent-700/20 dark:text-accent-300">
              <Database className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Durable Binary Storage
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Unlike ephemeral file folders that wipe on server restarts, every PDF document is
              stored directly in PostgreSQL as verified binary data.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Collaborative Learning
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Students rate notes, bookmark essential exam packets, and track their contributions
              and download history in a clean personal dashboard.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/explore"
            className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
          >
            Explore Notes Library
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <Upload className="h-4 w-4 text-brand-600" />
            Contribute a PDF
          </Link>
        </div>
      </section>
    </div>
  );
}
