import { NoteStatus, Prisma } from '@prisma/client';

export const noteSummarySelect = {
  id: true,
  title: true,
  subject: true,
  department: true,
  semester: true,
  academicYear: true,
  collegeName: true,
  description: true,
  tags: true,
  fileName: true,
  mimeType: true,
  fileSize: true,
  status: true,
  rejectionReason: true,
  downloadCount: true,
  authorId: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      fullName: true,
      collegeName: true,
      department: true,
      yearOfStudy: true,
    },
  },
  reviews: {
    select: {
      rating: true,
    },
  },
  _count: {
    select: {
      savedBy: true,
      reviews: true,
    },
  },
} as const satisfies Prisma.NoteSelect;

export interface NoteSummaryRecord {
  id: string;
  title: string;
  subject: string;
  department: string;
  semester: string;
  academicYear: string;
  collegeName: string;
  description: string;
  tags: string[];
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: NoteStatus;
  rejectionReason: string | null;
  downloadCount: number;
  authorId: string;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    fullName: string;
    collegeName: string;
    department: string;
    yearOfStudy: string;
  };
  reviews: { rating: number }[];
  _count: {
    savedBy: number;
    reviews: number;
  };
}

export function formatNoteCard(note: NoteSummaryRecord, isSaved = false) {
  const reviewCount = note.reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number((note.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
      : 0;

  return {
    id: note.id,
    title: note.title,
    subject: note.subject,
    department: note.department,
    semester: note.semester,
    academicYear: note.academicYear,
    collegeName: note.collegeName,
    description: note.description,
    tags: note.tags,
    fileName: note.fileName,
    mimeType: note.mimeType,
    fileSize: note.fileSize,
    status: note.status,
    rejectionReason: note.rejectionReason,
    downloadCount: note.downloadCount,
    authorId: note.authorId,
    reviewedAt: note.reviewedAt,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    author: note.author,
    averageRating,
    reviewCount,
    savedCount: note._count.savedBy,
    isSaved,
  };
}
