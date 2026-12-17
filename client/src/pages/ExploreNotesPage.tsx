import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ACADEMIC_YEARS, DEPARTMENTS, SEMESTERS } from '../lib/constants';
import { ExploreNotesResponse } from '../types';
import { NoteCard } from '../components/NoteCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ExploreNotesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || 'ALL');
  const [semester, setSemester] = useState(searchParams.get('semester') || 'ALL');
  const [academicYear, setAcademicYear] = useState(searchParams.get('academicYear') || 'ALL');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recent');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [data, setData] = useState<ExploreNotesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Sync state when URL changes externally (e.g., from navbar/footer links)
  useEffect(() => {
    setQueryInput(searchParams.get('q') || '');
    setDepartment(searchParams.get('department') || 'ALL');
    setSemester(searchParams.get('semester') || 'ALL');
    setAcademicYear(searchParams.get('academicYear') || 'ALL');
    setSort(searchParams.get('sort') || 'recent');
    setPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const q = searchParams.get('q');
      const dept = searchParams.get('department');
      const sem = searchParams.get('semester');
      const yr = searchParams.get('academicYear');
      const srt = searchParams.get('sort');
      const pg = searchParams.get('page');

      if (q) params.set('q', q);
      if (dept && dept !== 'ALL') params.set('department', dept);
      if (sem && sem !== 'ALL') params.set('semester', sem);
      if (yr && yr !== 'ALL') params.set('academicYear', yr);
      if (srt) params.set('sort', srt);
      if (pg) params.set('page', pg);

      const res = await apiFetch<ExploreNotesResponse>(`/api/notes?${params.toString()}`);
      setData(res);
    } catch (err) {
      console.error('Explore notes fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [searchParams, user?.id]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const updateUrlParams = (overrides: Record<string, string | number>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(overrides).forEach(([k, v]) => {
      const str = String(v);
      if (!str || str === 'ALL') {
        next.delete(k);
      } else {
        next.set(k, str);
      }
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams({ q: queryInput.trim(), page: 1 });
  };

  const handleReset = () => {
    setQueryInput('');
    setSearchParams({});
  };

  const handleToggleSave = async (noteId: string) => {
    if (!user) {
      showToast('Please log in to save notes to your dashboard.', 'info');
      return;
    }
    setSavingId(noteId);
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/api/notes/${noteId}/save`, {
        method: 'POST',
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              notes: prev.notes.map((n) => (n.id === noteId ? { ...n, isSaved: res.saved } : n)),
            }
          : prev
      );
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update bookmark.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const departmentOptions = Array.from(
    new Set([...DEPARTMENTS, ...(data?.filters.departments || [])])
  );
  const semesterOptions = Array.from(
    new Set([...SEMESTERS, ...(data?.filters.semesters || [])])
  );
  const yearOptions = Array.from(
    new Set([...ACADEMIC_YEARS, ...(data?.filters.academicYears || [])])
  );

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 dark:bg-slate-950">
      <div className="border-b border-slate-200 bg-hero-mesh py-10 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
              <BookOpen className="h-3.5 w-3.5" />
              Verified Notes Library
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Explore Approved Notes
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
              Search by subject, topic, college, or tag. Filter by department, semester, and
              academic year.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Search notes, subjects, colleges, or tags..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={department}
                  onChange={(e) => updateUrlParams({ department: e.target.value, page: 1 })}
                  aria-label="Filter by department"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="ALL">All Departments</option>
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={semester}
                  onChange={(e) => updateUrlParams({ semester: e.target.value, page: 1 })}
                  aria-label="Filter by semester"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="ALL">All Semesters</option>
                  {semesterOptions.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={academicYear}
                  onChange={(e) => updateUrlParams({ academicYear: e.target.value, page: 1 })}
                  aria-label="Filter by academic year"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="ALL">All Years</option>
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1 flex gap-2">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
                >
                  Go
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Filter className="h-3.5 w-3.5" />
                <span>
                  {data ? `${data.pagination.total} approved notes found` : 'Loading notes...'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Sort:</span>
                  <select
                    value={sort}
                    onChange={(e) => updateUrlParams({ sort: e.target.value, page: 1 })}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="popular">Most Downloaded</option>
                    <option value="rating">Highest Rated</option>
                    <option value="title">Title (A–Z)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : data && data.notes.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onToggleSave={handleToggleSave}
                  saving={savingId === note.id}
                />
              ))}
            </div>

            {data.pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateUrlParams({ page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => updateUrlParams({ page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              No matching approved notes found
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Try clearing a filter or searching with broader subject keywords.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Show All Approved Notes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
