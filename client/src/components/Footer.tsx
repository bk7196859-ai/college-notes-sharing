import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mail, ShieldCheck, Upload } from 'lucide-react';
import { DEPARTMENTS } from '../lib/constants';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-base font-bold text-slate-900 dark:text-white">
                  College Notes Sharing
                </span>
                <span className="block text-xs font-medium text-brand-600 dark:text-brand-400">
                  Share Knowledge. Learn Together.
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              A trusted academic community where college students upload, review, preview, and
              download verified PDF study resources across departments and semesters.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="hover:text-brand-600 dark:hover:text-brand-400">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-brand-600 dark:hover:text-brand-400">
                  Explore Approved Notes
                </Link>
              </li>
              <li>
                <Link to="/upload" className="inline-flex items-center gap-1.5 hover:text-brand-600 dark:hover:text-brand-400">
                  <Upload className="h-3.5 w-3.5" />
                  Share Your Notes
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-brand-600 dark:hover:text-brand-400">
                  Student Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Popular Departments
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {DEPARTMENTS.slice(0, 5).map((dept) => (
                <li key={dept}>
                  <Link
                    to={`/explore?department=${encodeURIComponent(dept)}`}
                    className="hover:text-brand-600 dark:hover:text-brand-400"
                  >
                    {dept}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Community & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/about" className="hover:text-brand-600 dark:hover:text-brand-400">
                  About Us & Guidelines
                </Link>
              </li>
              <li>
                <Link to="/contact" className="inline-flex items-center gap-1.5 hover:text-brand-600 dark:hover:text-brand-400">
                  <Mail className="h-3.5 w-3.5" />
                  Contact Support
                </Link>
              </li>
              <li className="pt-2">
                <div className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>PDFs validated & persisted in PostgreSQL</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} College Notes Sharing. Built for students, by students.</p>
          <p>Share Knowledge. Learn Together.</p>
        </div>
      </div>
    </footer>
  );
}
