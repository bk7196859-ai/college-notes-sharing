import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  Clock,
  Download,
  FileText,
  Loader2,
  MessageSquare,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDate, formatFileSize } from '../lib/constants';
import { NoteDetailData } from '../types';
import { PdfViewer } from '../components/PdfViewer';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [note, setNote] = useState<NoteDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadNote = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ note: NoteDetailData }>(`/api/notes/${id}`);
      setNote(res.note);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load note.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadNote();
  }, [loadNote]);

  const handleToggleSave = async () => {
    if (!note) return;
    if (!user) {
      showToast('Please log in to bookmark notes.', 'info');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch<{ saved: boolean; message: string }>(`/api/notes/${note.id}/save`, {
        method: 'POST',
      });
      setNote((prev) => (prev ? { ...prev, isSaved: res.saved } : prev));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save note.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note) return;
    setSubmittingReview(true);
    try {
      await apiFetch(`/api/notes/${note.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComment('');
      showToast('Your review has been saved.', 'success');
      await loadNote();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Note Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {error || 'This note could not be found.'}
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Notes
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Notes
        </Link>

        {note.status !== 'APPROVED' && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Moderation Status: {note.status}</p>
              <p className="mt-0.5">
                {note.status === 'PENDING'
                  ? 'This note is currently awaiting admin approval and is not publicly listed yet.'
                  : `Rejection reason: ${note.rejectionReason || 'Not specified.'}`}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  {note.department}
                </span>
                <span className="rounded-full bg-accent-50 px-3 py-1 text-xs font-bold text-accent-700 dark:bg-accent-700/20 dark:text-accent-200">
                  {note.semester}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {note.academicYear}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                {note.title}
              </h1>
              <p className="mt-1 text-sm font-semibold text-brand-600 dark:text-brand-400">
                Subject: {note.subject}
              </p>

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {note.description}
              </p>

              {note.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <PdfViewer noteId={note.id} title={note.fileName} />

            {/* Student Reviews */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-brand-600" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Peer Reviews ({note.reviews.length})
                  </h2>
                </div>
                {note.reviewCount > 0 && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {note.averageRating} / 5.0
                  </div>
                )}
              </div>

              {user && note.status === 'APPROVED' ? (
                <form
                  onSubmit={handleSubmitReview}
                  className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Rate & Review These Notes
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how these notes helped with your coursework or exams..."
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {submittingReview ? 'Submitting...' : 'Post Review'}
                  </button>
                </form>
              ) : (
                !user && (
                  <p className="mb-6 rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Link to="/login" className="font-bold text-brand-600 hover:underline">
                      Log in
                    </Link>{' '}
                    to leave a rating and review for this resource.
                  </p>
                )
              )}

              {note.reviews.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No student reviews yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {note.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {rev.user.fullName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {rev.user.department} • {rev.user.collegeName}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar Metadata & Actions */}
          <div className="lg:col-span-4 space-y-6">
            <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-card space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-3">
                <a
                  href={`/api/notes/${note.id}/download`}
                  onClick={() => {
                    if (note.status === 'APPROVED') {
                      setNote((prev) =>
                        prev ? { ...prev, downloadCount: prev.downloadCount + 1 } : prev
                      );
                    }
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-accent-600 px-5 py-3.5 text-sm font-bold text-white shadow-soft transition hover:opacity-95"
                >
                  <Download className="h-4 w-4" />
                  Download PDF ({formatFileSize(note.fileSize)})
                </a>

                {note.status === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    disabled={saving}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border px-5 py-3 text-sm font-bold transition ${
                      note.isSaved
                        ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${note.isSaved ? 'fill-current' : ''}`} />
                    {note.isSaved ? 'Saved to Favorites' : 'Save Note'}
                  </button>
                )}
              </div>

              <div className="space-y-3.5 border-t border-slate-100 pt-5 text-sm dark:border-slate-800">
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <UserIcon className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Uploaded By</p>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {note.author.fullName} ({note.author.yearOfStudy})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">College / University</p>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {note.collegeName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">PDF Document</p>
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {note.fileName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <Download className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Total Downloads</p>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {note.downloadCount.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Uploaded On</p>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {formatDate(note.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Note ID</p>
                    <p className="font-mono text-xs text-slate-700 dark:text-slate-300">
                      {note.id}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
