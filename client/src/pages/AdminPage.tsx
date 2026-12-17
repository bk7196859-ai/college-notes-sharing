import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileCheck2,
  Loader2,
  Mail,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDate, formatFileSize } from '../lib/constants';
import { useToast } from '../context/ToastContext';
import {
  AdminStatsResponse,
  AdminUserItem,
  ContactMessageItem,
  NoteCardData,
} from '../types';
import { PdfViewer } from '../components/PdfViewer';

type AdminTab = 'notes' | 'users' | 'messages';

export function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('notes');
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [notes, setNotes] = useState<NoteCardData[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Preview PDF modal
  const [previewNote, setPreviewNote] = useState<NoteCardData | null>(null);

  // Reject reason modal
  const [rejectTarget, setRejectTarget] = useState<NoteCardData | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, notesRes, usersRes, msgRes] = await Promise.all([
        apiFetch<AdminStatsResponse>('/api/admin/stats'),
        apiFetch<{ notes: NoteCardData[] }>(
          `/api/admin/notes?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(search)}`
        ),
        apiFetch<{ users: AdminUserItem[] }>('/api/admin/users'),
        apiFetch<{ messages: ContactMessageItem[] }>('/api/admin/messages'),
      ]);
      setStats(statsRes);
      setNotes(notesRes.notes);
      setUsers(usersRes.users);
      setMessages(msgRes.messages);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleApprove = async (noteId: string) => {
    setSubmittingReview(true);
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/notes/${noteId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      showToast(res.message, 'success');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to approve note.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmittingReview(true);
    try {
      const res = await apiFetch<{ message: string }>(
        `/api/admin/notes/${rejectTarget.id}/review`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: 'REJECTED', rejectionReason }),
        }
      );
      showToast(res.message, 'info');
      setRejectTarget(null);
      setRejectionReason('');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reject note.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleToggleResolveMessage = async (msg: ContactMessageItem) => {
    try {
      await apiFetch(`/api/admin/messages/${msg.id}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ isResolved: !msg.isResolved }),
      });
      showToast('Message status updated.', 'success');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update message.', 'error');
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-xs font-bold text-accent-700 dark:bg-accent-700/20 dark:text-accent-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrator Moderation
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
              Admin Control Center
            </h1>
          </div>
        </div>

        {/* Admin Summary Cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { label: 'Pending Review', val: stats.pendingNotes, color: 'text-amber-600' },
              { label: 'Approved Notes', val: stats.approvedNotes, color: 'text-emerald-600' },
              { label: 'Rejected Notes', val: stats.rejectedNotes, color: 'text-rose-600' },
              { label: 'Total Users', val: stats.totalUsers, color: 'text-brand-600' },
              { label: 'Open Inquiries', val: stats.unresolvedMessages, color: 'text-accent-600' },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {s.label}
                </p>
                <p className={`mt-2 text-2xl font-extrabold ${s.color}`}>{s.val}</p>
              </div>
            ))}
          </div>
        )}

        {/* Admin Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'notes'
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <FileCheck2 className="h-4 w-4" />
            Notes Moderation
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'users'
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Users className="h-4 w-4" />
            Users ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('messages')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'messages'
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Mail className="h-4 w-4" />
            Contact Messages ({messages.length})
          </button>
        </div>

        {tab === 'notes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap gap-2">
                {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      statusFilter === st
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, subject, author..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm text-slate-500">
                  No notes found in {statusFilter} status.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              note.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                : note.status === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                            }`}
                          >
                            {note.status}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {note.department} • {note.semester} • {formatFileSize(note.fileSize)}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {note.title}
                        </h3>
                        <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                          {note.subject} • Uploaded by {note.author.fullName} ({note.collegeName}) on{' '}
                          {formatDate(note.createdAt)}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          {note.description}
                        </p>
                        {note.rejectionReason && (
                          <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                            Rejection reason: {note.rejectionReason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewNote(note)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect PDF
                        </button>
                        <Link
                          to={`/notes/${note.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                        >
                          Open Page
                        </Link>
                        {note.status !== 'APPROVED' && (
                          <button
                            type="button"
                            disabled={submittingReview}
                            onClick={() => handleApprove(note.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        {note.status !== 'REJECTED' && (
                          <button
                            type="button"
                            disabled={submittingReview}
                            onClick={() => {
                              setRejectTarget(note);
                              setRejectionReason('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-3.5">Student / User</th>
                  <th className="px-5 py-3.5">College & Department</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Uploads</th>
                  <th className="px-5 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900 dark:text-white">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800 dark:text-slate-200">{u.collegeName}</p>
                      <p className="text-xs text-slate-500">
                        {u.department} • {u.yearOfStudy}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.role === 'ADMIN'
                            ? 'bg-accent-50 text-accent-700 dark:bg-accent-700/20 dark:text-accent-200'
                            : 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{u._count.notes}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm text-slate-500">No contact inquiries yet.</p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {m.subject}
                      </h3>
                      <p className="text-xs text-slate-500">
                        From {m.name} ({m.email}) • {formatDate(m.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleResolveMessage(m)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        m.isResolved
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                      }`}
                    >
                      {m.isResolved ? 'Resolved' : 'Mark Resolved'}
                    </button>
                  </div>
                  <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{m.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* PDF Inspection Modal */}
      {previewNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Inspecting: {previewNote.title}
                </h3>
                <p className="text-xs text-slate-500">{previewNote.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNote(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PdfViewer noteId={previewNote.id} title={previewNote.fileName} />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reject Note</h3>
            <p className="mt-1 text-xs text-slate-500">
              Provide a clear reason for rejecting &ldquo;{rejectTarget.title}&rdquo;. The student
              will see this feedback in their dashboard.
            </p>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <textarea
                required
                minLength={5}
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Pages 3-7 are blurry or missing subject syllabus details."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {submittingReview ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
