import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  Download,
  Eye,
  FileText,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { NoteCardData } from '../types';
import { formatDate, formatFileSize } from '../lib/constants';

interface NoteCardProps {
  note: NoteCardData;
  onToggleSave?: (noteId: string) => void;
  saving?: boolean;
}

export function NoteCard({ note, onToggleSave, saving }: NoteCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
              {note.semester}
            </span>
            <span className="inline-flex items-center rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-700 dark:bg-accent-700/20 dark:text-accent-200">
              {note.department}
            </span>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(note.id)}
              disabled={saving}
              className={`rounded-lg p-1.5 transition-colors ${
                note.isSaved
                  ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
              title={note.isSaved ? 'Remove from saved notes' : 'Save note'}
              aria-label={note.isSaved ? 'Remove from saved notes' : 'Save note'}
            >
              <Bookmark className={`h-4 w-4 ${note.isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <Link to={`/notes/${note.id}`} className="mt-3 block">
          <h3 className="line-clamp-2 text-lg font-bold text-slate-900 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
            {note.title}
          </h3>
        </Link>

        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {note.subject} • {note.academicYear}
        </p>

        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {note.description}
        </p>

        {note.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {note.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 truncate max-w-[55%]">
            <UserIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{note.author.fullName}</span>
          </span>
          <span className="inline-flex items-center gap-1 truncate max-w-[42%]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{note.collegeName}</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" title="PDF size">
              <FileText className="h-3.5 w-3.5 text-brand-500" />
              {formatFileSize(note.fileSize)}
            </span>
            <span className="inline-flex items-center gap-1" title="Total downloads">
              <Download className="h-3.5 w-3.5 text-emerald-500" />
              {note.downloadCount}
            </span>
            <span className="inline-flex items-center gap-1" title="Average student rating">
              <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
              {note.reviewCount > 0 ? `${note.averageRating} (${note.reviewCount})` : 'New'}
            </span>
          </div>
          <span>{formatDate(note.createdAt)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            to={`/notes/${note.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </Link>
          <a
            href={`/api/notes/${note.id}/download`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </a>
        </div>
      </div>
    </article>
  );
}
