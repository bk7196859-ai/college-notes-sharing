import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { DEPARTMENTS, SEMESTERS } from '../lib/constants';
import { HomeStatsResponse, NoteCardData } from '../types';
import { NoteCard } from '../components/NoteCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<HomeStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<HomeStatsResponse>('/api/stats')
      .then((res) => setData(res))
      .catch((err) => console.error('Failed to load home stats:', err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const handleToggleSave = async (noteId: string) => {
    if (!user) {
      showToast('Please log in to bookmark notes to your dashboard.', 'info');
      return;
    }
    setSavingId(noteId);
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/api/notes/${noteId}/save`, {
        method: 'POST',
      });
      const updateList = (list: NoteCardData[]) =>
        list.map((n) => (n.id === noteId ? { ...n, isSaved: res.saved } : n));

      setData((prev) =>
        prev
          ? {
              ...prev,
              recentNotes: updateList(prev.recentNotes),
              popularNotes: updateList(prev.popularNotes),
            }
          : prev
      );
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save note.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const deptCountMap = new Map(data?.departments.map((d) => [d.name, d.count]) || []);
  const semCountMap = new Map(data?.semesters.map((s) => [s.name, s.count]) || []);

  const statItems = [
    {
      label: 'Total Students',
      value: data?.stats.totalStudents ?? 0,
      icon: Users,
      gradient: 'from-blue-500 to-brand-600',
    },
    {
      label: 'Total Notes',
      value: data?.stats.totalNotes ?? 0,
      icon: FileText,
      gradient: 'from-brand-600 to-accent-600',
    },
    {
      label: 'Total Downloads',
      value: data?.stats.totalDownloads ?? 0,
      icon: Download,
      gradient: 'from-accent-500 to-purple-600',
    },
    {
      label: 'Total Subjects',
      value: data?.stats.totalSubjects ?? 0,
      icon: BookOpen,
      gradient: 'from-indigo-500 to-blue-600',
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-hero-mesh border-b border-slate-200/80 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm dark:border-brand-800 dark:bg-slate-900/90 dark:text-brand-300">
                <Sparkles className="h-3.5 w-3.5 text-accent-600" />
                <span>College Notes Sharing • Share Knowledge. Learn Together.</span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                Your Knowledge,{' '}
                <span className="bg-gradient-to-r from-brand-600 via-blue-600 to-accent-600 bg-clip-text text-transparent">
                  Your Community.
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Discover verified lecture notes, revision guides, and exam-ready PDFs shared by
                college students across departments and semesters. Upload your own study materials,
                preview PDFs directly in your browser, and collaborate with peers.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:opacity-95"
                >
                  <Search className="h-4 w-4" />
                  Explore Notes
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/upload"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-brand-600"
                >
                  <Upload className="h-4 w-4 text-brand-600" />
                  Share Your Notes
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Moderated PDF Quality
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Instant In-Browser PDF Reader
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  100% Free for Students
                </span>
              </div>
            </div>

            {/* CSS & SVG Educational Visual Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md">
                <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-brand-500/20 via-accent-500/20 to-blue-400/20 blur-2xl" />

                <div className="relative rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900/95">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-white">
                        <GraduationCap className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Verified PDF Repository
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Stored securely in PostgreSQL
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                      Approved
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 dark:border-brand-900/50 dark:bg-brand-900/20">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
                          CSE • Semester 3
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          PDF • 1.8 MB
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                        Data Structures & Algorithms Master Notes
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-brand-200 dark:bg-brand-950">
                          <div className="h-2 w-4/5 rounded-full bg-gradient-to-r from-brand-600 to-accent-600" />
                        </div>
                        <span className="text-[11px] font-semibold text-brand-700 dark:text-brand-300">
                          4.9 ★
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                        <FileCheck2 className="h-5 w-5 text-brand-600 mb-1.5" />
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Magic-Byte Verified
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Real PDF validation
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                        <Database className="h-5 w-5 text-accent-600 mb-1.5" />
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Zero Data Loss
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Persistent binary DB
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex absolute -bottom-5 -left-6 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg animate-float-slow dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-100 text-accent-600 dark:bg-accent-700/30 dark:text-accent-300">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Peer Reviewed
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Every upload checked
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Database Statistics Section */}
      <section className="mx-auto -mt-8 w-full max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                      {loading ? '—' : item.value.toLocaleString()}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${item.gradient} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Uploaded Notes */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Fresh From Campus
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              Recently Uploaded Notes
            </h2>
          </div>
          <Link
            to="/explore?sort=recent"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            View all recent notes
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : data && data.recentNotes.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.recentNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onToggleSave={handleToggleSave}
                saving={savingId === note.id}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-slate-600 dark:text-slate-300">
              No approved notes yet. Be the first student to upload study materials!
            </p>
            <Link
              to="/upload"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <Upload className="h-4 w-4" />
              Upload Notes
            </Link>
          </div>
        )}
      </section>

      {/* Popular Notes */}
      <section className="bg-slate-100/70 py-16 dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
                Most Downloaded
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                Popular Notes
              </h2>
            </div>
            <Link
              to="/explore?sort=popular"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              Explore top resources
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!loading && data && data.popularNotes.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.popularNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onToggleSave={handleToggleSave}
                  saving={savingId === note.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Browse By Department */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            Academic Streams
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            Browse By Department
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Jump straight into verified lecture PDFs organized by university department.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {DEPARTMENTS.map((dept) => {
            const count = deptCountMap.get(dept) ?? 0;
            return (
              <Link
                key={dept}
                to={`/explore?department=${encodeURIComponent(dept)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-900/40 dark:text-brand-300">
                  <Layers className="h-4 w-4" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 line-clamp-2 dark:text-white">
                  {dept}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {count} {count === 1 ? 'note' : 'notes'} available
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Browse By Semester */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-brand-50 via-white to-accent-50 p-8 sm:p-10 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
                Semester Quick Filter
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                Browse By Semester
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Select your current semester to find syllabus-aligned lecture handouts and exam
                revision packets.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SEMESTERS.map((sem) => {
                const count = semCountMap.get(sem) ?? 0;
                return (
                  <Link
                    key={sem}
                    to={`/explore?semester=${encodeURIComponent(sem)}`}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-sm transition hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-700 dark:bg-slate-950 dark:hover:border-brand-600"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{sem}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {count} {count === 1 ? 'note' : 'notes'}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Simple Workflow
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Create Student Account',
                desc: 'Register with your college, department, and year of study in under a minute.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Upload PDF Notes',
                desc: 'Attach clean PDF notes up to 15 MB with subject, semester, and descriptive tags.',
                icon: Upload,
              },
              {
                step: '03',
                title: 'Quality Review',
                desc: 'Admins review pending uploads so only readable, accurate resources go public.',
                icon: ShieldCheck,
              },
              {
                step: '04',
                title: 'Preview, Save & Download',
                desc: 'Read PDFs directly in-browser, bookmark favorites, and download anytime.',
                icon: Download,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-2xl font-black text-slate-200 dark:text-slate-800">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
              Built For Reliability
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              Why Choose Us
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                title: 'Persistent PostgreSQL PDF Storage',
                desc: 'Every uploaded PDF binary is validated and stored directly in PostgreSQL so notes never disappear across restarts or redeployments.',
                icon: Database,
              },
              {
                title: 'Strict Security & Validation',
                desc: 'HTTP-only JWT cookies, bcrypt password hashing, role-based access, and binary PDF signature checks protect your account and downloads.',
                icon: ShieldCheck,
              },
              {
                title: 'Interactive PDF Reader & Ratings',
                desc: 'Inspect pages with zoom and pagination before downloading, save favorites to your dashboard, and leave helpful peer ratings.',
                icon: BookOpen,
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Student Community Banner */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 p-8 text-white shadow-soft sm:p-12">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <GraduationCap className="h-4 w-4" />
                Student Community
              </span>
              <h2 className="text-2xl font-extrabold sm:text-4xl">
                Ready to help fellow students ace their next exam?
              </h2>
              <p className="text-sm leading-relaxed text-blue-100 sm:text-base">
                Join {data ? data.stats.totalStudents : 'fellow'} students already collaborating on
                College Notes Sharing. Upload your organized lecture notes or explore curated
                materials across subjects.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              {user ? (
                <Link
                  to="/upload"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-blue-50"
                >
                  <Upload className="h-4 w-4" />
                  Upload Notes Now
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-blue-50"
                  >
                    Join Free Today
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
                  >
                    Browse Library
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
