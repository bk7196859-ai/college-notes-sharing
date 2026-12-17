import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Trash2,
  Upload,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';
import {
  ACADEMIC_YEARS,
  DEPARTMENTS,
  SEMESTERS,
  YEARS_OF_STUDY,
  evaluatePasswordStrength,
  formatDate,
  formatFileSize,
} from '../lib/constants';
import { DashboardResponse, NoteCardData } from '../types';
import { UploadNoteForm } from '../components/UploadNoteForm';
import { NoteCard } from '../components/NoteCard';

type DashboardTab =
  | 'overview'
  | 'upload'
  | 'uploads'
  | 'saved'
  | 'history'
  | 'profile'
  | 'password';

export function DashboardPage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = (searchParams.get('tab') as DashboardTab) || 'overview';
  const [activeTab, setActiveTab] = useState<DashboardTab>(tabParam);

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit Note Modal state
  const [editingNote, setEditingNote] = useState<NoteCardData | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    subject: '',
    department: '',
    semester: '',
    academicYear: '',
    collegeName: '',
    description: '',
    tags: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    collegeName: user?.collegeName || '',
    department: user?.department || DEPARTMENTS[0],
    yearOfStudy: user?.yearOfStudy || YEARS_OF_STUDY[0],
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setActiveTab(tabParam);
  }, [tabParam]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName,
        collegeName: user.collegeName,
        department: user.department,
        yearOfStudy: user.yearOfStudy,
      });
    }
  }, [user]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<DashboardResponse>('/api/dashboard');
      setDashboard(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.', 'info');
    navigate('/');
  };

  const openEditModal = (note: NoteCardData) => {
    setEditingNote(note);
    setEditForm({
      title: note.title,
      subject: note.subject,
      department: note.department,
      semester: note.semester,
      academicYear: note.academicYear,
      collegeName: note.collegeName,
      description: note.description,
      tags: note.tags.join(', '),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote) return;
    setSavingEdit(true);
    try {
      const res = await apiFetch<{ note: NoteCardData; message: string }>(
        `/api/notes/${editingNote.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(editForm),
        }
      );
      showToast(res.message, 'success');
      setEditingNote(null);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update note.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteNote = async (noteId: string, title: string) => {
    if (!window.confirm(`Delete "${title}" permanently from PostgreSQL?`)) return;
    try {
      await apiFetch(`/api/notes/${noteId}`, { method: 'DELETE' });
      showToast('Note deleted successfully.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete note.', 'error');
    }
  };

  const handleToggleSave = async (noteId: string) => {
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/api/notes/${noteId}/save`, {
        method: 'POST',
      });
      showToast(res.message, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update saved note.', 'error');
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ user: typeof user; message: string }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      if (res.user) setUser(res.user);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const strength = evaluatePasswordStrength(pwForm.newPassword);
    if (!strength.isStrong) {
      showToast('New password must meet all strength requirements.', 'error');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify(pwForm),
      });
      showToast(res.message, 'success');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const statusBadge = (status: NoteCardData['status']) => {
    if (status === 'APPROVED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approved
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
          <XCircle className="h-3.5 w-3.5" />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
        <Clock className="h-3.5 w-3.5" />
        Pending Review
      </span>
    );
  };

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload Notes', icon: Upload },
    { id: 'uploads', label: 'My Uploads', icon: FileText },
    { id: 'saved', label: 'Saved Notes', icon: Bookmark },
    { id: 'history', label: 'Download History', icon: History },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'password', label: 'Change Password', icon: KeyRound },
  ];

  const pwStrength = evaluatePasswordStrength(pwForm.newPassword);

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-8 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4 dark:border-slate-800">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-base font-extrabold text-white">
                  {user?.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {user?.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user?.department}
                  </p>
                </div>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchTab(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </nav>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="lg:col-span-9 space-y-6">
            {loading && !dashboard ? (
              <div className="flex min-h-[400px] items-center justify-center rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              </div>
            ) : (
              <>
                {activeTab === 'overview' && dashboard && (
                  <div className="space-y-6">
                    {/* Welcome Banner */}
                    <div className="rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 p-6 text-white shadow-soft sm:p-8">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                            Student Dashboard
                          </p>
                          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                            Welcome back, {user?.fullName}!
                          </h1>
                          <p className="mt-1 text-sm text-blue-100">
                            {user?.collegeName} • {user?.department} • {user?.yearOfStudy}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => switchTab('upload')}
                          className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-blue-50"
                        >
                          <Upload className="h-4 w-4" />
                          Upload New PDF
                        </button>
                      </div>
                    </div>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Total Notes Uploaded
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                          {dashboard.summary.totalUploads}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {dashboard.summary.approvedCount} approved • {dashboard.summary.pendingCount} pending
                        </p>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Downloads Of Your Notes
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-brand-600 dark:text-brand-400">
                          {dashboard.summary.totalDownloadsReceived}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Total peer downloads across uploads
                        </p>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Total Saved Notes
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-accent-600 dark:text-accent-400">
                          {dashboard.summary.totalSavedNotes}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Bookmarked study materials
                        </p>
                      </div>
                    </div>

                    {/* Recently Uploaded & Account Info */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Recently Uploaded Notes
                          </h2>
                          <button
                            type="button"
                            onClick={() => switchTab('uploads')}
                            className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                          >
                            Manage all
                          </button>
                        </div>

                        {dashboard.myUploads.length === 0 ? (
                          <p className="text-sm text-slate-500 py-4">
                            You haven&apos;t uploaded any notes yet. Share your first PDF today!
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {dashboard.myUploads.slice(0, 4).map((note) => (
                              <div
                                key={note.id}
                                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                              >
                                <div className="min-w-0">
                                  <Link
                                    to={`/notes/${note.id}`}
                                    className="block truncate text-sm font-bold text-slate-900 hover:text-brand-600 dark:text-white"
                                  >
                                    {note.title}
                                  </Link>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {note.subject} • {note.downloadCount} downloads
                                  </p>
                                </div>
                                {statusBadge(note.status)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Account Information
                          </h2>
                          <button
                            type="button"
                            onClick={() => switchTab('profile')}
                            className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="space-y-2.5 text-sm">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Email</dt>
                            <dd className="font-semibold text-slate-900 dark:text-white truncate">
                              {user?.email}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">College</dt>
                            <dd className="font-semibold text-slate-900 dark:text-white text-right">
                              {user?.collegeName}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Department</dt>
                            <dd className="font-semibold text-slate-900 dark:text-white text-right">
                              {user?.department}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Year</dt>
                            <dd className="font-semibold text-slate-900 dark:text-white">
                              {user?.yearOfStudy}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Member Since</dt>
                            <dd className="font-semibold text-slate-900 dark:text-white">
                              {user ? formatDate(user.createdAt) : ''}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {/* Favourite Notes Preview */}
                    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          Favourite Notes
                        </h2>
                        <button
                          type="button"
                          onClick={() => switchTab('saved')}
                          className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                        >
                          View all saved
                        </button>
                      </div>
                      {dashboard.savedNotes.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No saved notes yet. Bookmark helpful PDFs from Explore Notes to find them
                          quickly here.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {dashboard.savedNotes.slice(0, 2).map((item) => (
                            <NoteCard
                              key={item.note.id}
                              note={item.note}
                              onToggleSave={handleToggleSave}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'upload' && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      Upload New Notes
                    </h2>
                    <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">
                      Upload a PDF (max 15 MB). It will be stored in PostgreSQL and reviewed by an
                      admin before going live.
                    </p>
                    <UploadNoteForm
                      onSuccess={() => {
                        loadDashboard();
                        switchTab('uploads');
                      }}
                    />
                  </div>
                )}

                {activeTab === 'uploads' && dashboard && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                          My Uploads ({dashboard.myUploads.length})
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          Track approval status, edit note details, or delete your uploads.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchTab('upload')}
                        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
                      >
                        <Upload className="h-4 w-4" />
                        Upload PDF
                      </button>
                    </div>

                    {dashboard.myUploads.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
                        <p className="text-sm text-slate-500">You have not uploaded any notes yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {dashboard.myUploads.map((note) => (
                          <div
                            key={note.id}
                            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {statusBadge(note.status)}
                                  <span className="text-xs font-semibold text-slate-500">
                                    {note.subject} • {note.semester} • {formatFileSize(note.fileSize)}
                                  </span>
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                  {note.title}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Uploaded {formatDate(note.createdAt)} • {note.downloadCount} downloads
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/notes/${note.id}`}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(note)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(note.id, note.title)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>
                            </div>

                            {note.status === 'REJECTED' && (
                              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-bold">Rejection Reason: </span>
                                  <span>{note.rejectionReason || 'No reason provided.'}</span>
                                  <span className="block mt-1 opacity-80">
                                    Tip: Edit your note metadata to fix issues and resubmit for review.
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'saved' && dashboard && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                      Saved Notes ({dashboard.savedNotes.length})
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Quick access to your bookmarked PDF study materials.
                    </p>
                    {dashboard.savedNotes.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
                        <p className="text-sm text-slate-500">
                          No saved notes yet. Browse Explore Notes to bookmark study guides.
                        </p>
                        <Link
                          to="/explore"
                          className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white"
                        >
                          Explore Notes
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {dashboard.savedNotes.map((item) => (
                          <NoteCard
                            key={item.note.id}
                            note={item.note}
                            onToggleSave={handleToggleSave}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'history' && dashboard && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                      Download History
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Recent PDF notes you downloaded while signed in.
                    </p>
                    {dashboard.downloadHistory.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
                        <p className="text-sm text-slate-500">No downloads recorded yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {dashboard.downloadHistory.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                          >
                            <div>
                              <Link
                                to={`/notes/${item.note.id}`}
                                className="text-sm font-bold text-slate-900 hover:text-brand-600 dark:text-white"
                              >
                                {item.note.title}
                              </Link>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {item.note.subject} • {item.note.department} • Downloaded{' '}
                                {formatDate(item.downloadedAt)}
                              </p>
                            </div>
                            <a
                              href={`/api/notes/${item.note.id}/download`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download Again
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'profile' && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                      My Profile
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Keep your academic profile details accurate.
                    </p>
                    <form onSubmit={handleProfileUpdate} className="space-y-4 max-w-xl">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={profileForm.fullName}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, fullName: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Email Address
                        </label>
                        <input
                          type="email"
                          disabled
                          value={user?.email || ''}
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          College / University Name
                        </label>
                        <input
                          type="text"
                          required
                          value={profileForm.collegeName}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, collegeName: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Department
                          </label>
                          <select
                            value={profileForm.department}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, department: e.target.value })
                            }
                            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {DEPARTMENTS.map((dept) => (
                              <option key={dept} value={dept}>
                                {dept}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Year of Study
                          </label>
                          <select
                            value={profileForm.yearOfStudy}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, yearOfStudy: e.target.value })
                            }
                            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {YEARS_OF_STUDY.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                            {!YEARS_OF_STUDY.includes(profileForm.yearOfStudy) && (
                              <option value={profileForm.yearOfStudy}>
                                {profileForm.yearOfStudy}
                              </option>
                            )}
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                      >
                        {savingProfile ? 'Saving Changes...' : 'Save Profile'}
                      </button>
                    </form>
                  </div>
                )}

                {activeTab === 'password' && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                      Change Password
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Update your account password securely.
                    </p>
                    <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Current Password
                        </label>
                        <input
                          type="password"
                          required
                          value={pwForm.currentPassword}
                          onChange={(e) =>
                            setPwForm({ ...pwForm, currentPassword: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={pwForm.newPassword}
                          onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <p className="mt-1 text-xs text-slate-500">
                          Strength: {pwStrength.score}/5 (8+ chars, upper, lower, number, symbol)
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={pwForm.confirmPassword}
                          onChange={(e) =>
                            setPwForm({ ...pwForm, confirmPassword: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                      >
                        {savingPassword ? 'Updating Password...' : 'Update Password'}
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Edit Note Metadata Modal */}
      {editingNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5 dark:border-slate-800">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Edit Note Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingNote(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.subject}
                    onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Department
                  </label>
                  <select
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Semester
                  </label>
                  <select
                    value={editForm.semester}
                    onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Academic Year
                  </label>
                  <select
                    value={editForm.academicYear}
                    onChange={(e) => setEditForm({ ...editForm, academicYear: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  College Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.collegeName}
                  onChange={(e) => setEditForm({ ...editForm, collegeName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={15}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={editForm.tags}
                  onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingNote(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
