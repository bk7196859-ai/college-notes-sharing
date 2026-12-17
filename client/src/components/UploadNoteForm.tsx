import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uploadNoteWithProgress } from '../lib/api';
import {
  ACADEMIC_YEARS,
  DEPARTMENTS,
  MAX_PDF_SIZE_BYTES,
  SEMESTERS,
  formatFileSize,
} from '../lib/constants';

interface UploadNoteFormProps {
  onSuccess?: () => void;
}

export function UploadNoteForm({ onSuccess }: UploadNoteFormProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    title: '',
    subject: '',
    department: user?.department || DEPARTMENTS[0],
    semester: SEMESTERS[0],
    academicYear: ACADEMIC_YEARS[0],
    collegeName: user?.collegeName || '',
    description: '',
    tags: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const validateAndSelectFile = async (selected: File | null) => {
    setError('');
    setSuccessMsg('');
    if (!selected) {
      setFile(null);
      return;
    }

    const isPdfExt = selected.name.toLowerCase().endsWith('.pdf');
    const isPdfMime =
      selected.type === 'application/pdf' || selected.type === 'application/x-pdf' || selected.type === '';

    if (!isPdfExt || !isPdfMime) {
      setError('Only PDF documents (.pdf) are accepted.');
      setFile(null);
      return;
    }

    if (selected.size > MAX_PDF_SIZE_BYTES) {
      setError(`File is too large (${formatFileSize(selected.size)}). Maximum allowed size is 15 MB.`);
      setFile(null);
      return;
    }

    if (selected.size < 64) {
      setError('Selected PDF file appears empty or corrupted.');
      setFile(null);
      return;
    }

    // Client-side magic-byte check (%PDF-) before upload
    try {
      const headerBuffer = await selected.slice(0, 1024).arrayBuffer();
      const headerText = new TextDecoder('latin1').decode(headerBuffer);
      if (!/%PDF-(1\.[0-7]|2\.0)/.test(headerText)) {
        setError('This file does not appear to be a valid PDF document (%PDF- header missing).');
        setFile(null);
        return;
      }
    } catch {
      // Fallback to server-side validation if File.slice fails
    }

    setFile(selected);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0] || null;
    await validateAndSelectFile(droppedFile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!file) {
      setError('Please select a PDF document to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('subject', form.subject.trim());
    formData.append('department', form.department);
    formData.append('semester', form.semester);
    formData.append('academicYear', form.academicYear);
    formData.append('collegeName', form.collegeName.trim());
    formData.append('description', form.description.trim());
    formData.append('tags', form.tags);
    formData.append('file', file);

    setUploading(true);
    setProgress(0);

    try {
      const res = await uploadNoteWithProgress(formData, setProgress);
      const msg = res.message || 'Notes uploaded and submitted for review.';
      setSuccessMsg(msg);
      showToast(msg, 'success');
      setForm({
        title: '',
        subject: '',
        department: user?.department || DEPARTMENTS[0],
        semester: SEMESTERS[0],
        academicYear: ACADEMIC_YEARS[0],
        collegeName: user?.collegeName || '',
        description: '',
        tags: '',
      });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onSuccess) onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const previewTags = form.tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .slice(0, 10);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p>{successMsg}</p>
            <p className="text-xs opacity-85 mt-0.5">
              Status: Pending moderation review. Once approved, it will appear in Explore Notes.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Notes Title *
          </label>
          <input
            type="text"
            required
            minLength={3}
            maxLength={140}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Operating Systems Unit 1-4 Revision"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Subject Name *
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="e.g., Operating Systems"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Department *
          </label>
          <select
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
            Semester *
          </label>
          <select
            value={form.semester}
            onChange={(e) => setForm({ ...form, semester: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {SEMESTERS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Academic Year *
          </label>
          <select
            value={form.academicYear}
            onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {ACADEMIC_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          University or College Name *
        </label>
        <input
          type="text"
          required
          maxLength={150}
          value={form.collegeName}
          onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
          placeholder="e.g., National Institute of Technology"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          Description *
        </label>
        <textarea
          required
          minLength={15}
          maxLength={2000}
          rows={4}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Summarize covered topics, chapters, solved problems, or exam relevance..."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          Tags (comma-separated)
        </label>
        <input
          type="text"
          value={form.tags}
          onChange={(e) => setForm({ ...form, tags: e.target.value })}
          placeholder="e.g., OS, Scheduling, Deadlocks, Exam Prep"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        {previewTags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {previewTags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
          PDF Document (Max 15 MB) *
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
            dragActive
              ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-900/20'
              : 'border-slate-300 bg-slate-50/70 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => validateAndSelectFile(e.target.files?.[0] || null)}
          />

          {file ? (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-brand-200 bg-white p-3.5 text-left dark:border-brand-800 dark:bg-slate-900">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatFileSize(file.size)} • Verified PDF signature
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <UploadCloud className="mx-auto h-10 w-10 text-brand-500" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Click to browse or drag and drop your PDF here
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PDF files only • Up to 15 MB • Stored securely in PostgreSQL
              </p>
            </div>
          )}
        </div>
      </div>

      {uploading && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-800 dark:bg-brand-950/30">
          <div className="flex items-center justify-between text-xs font-bold text-brand-700 dark:text-brand-300 mb-2">
            <span>Uploading PDF to PostgreSQL...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-600 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={uploading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition hover:opacity-95 disabled:opacity-60"
      >
        {uploading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Uploading PDF ({progress}%)...
          </>
        ) : (
          <>
            <UploadCloud className="h-4 w-4" />
            Submit Notes for Review
          </>
        )}
      </button>
    </form>
  );
}
