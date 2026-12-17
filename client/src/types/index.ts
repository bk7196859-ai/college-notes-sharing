export type UserRole = 'STUDENT' | 'ADMIN';
export type NoteStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  role: UserRole;
  createdAt: string;
}

export interface NoteAuthor {
  id: string;
  fullName: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
}

export interface NoteCardData {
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
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: NoteAuthor;
  averageRating: number;
  reviewCount: number;
  savedCount: number;
  isSaved: boolean;
}

export interface NoteReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    collegeName: string;
    department: string;
  };
}

export interface NoteDetailData extends NoteCardData {
  reviews: NoteReview[];
}

export interface HomeStatsResponse {
  stats: {
    totalStudents: number;
    totalNotes: number;
    totalDownloads: number;
    totalSubjects: number;
  };
  departments: { name: string; count: number }[];
  semesters: { name: string; count: number }[];
  recentNotes: NoteCardData[];
  popularNotes: NoteCardData[];
}

export interface ExploreNotesResponse {
  notes: NoteCardData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    departments: string[];
    semesters: string[];
    academicYears: string[];
    subjects: string[];
  };
}

export interface DashboardResponse {
  summary: {
    totalUploads: number;
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
    totalDownloadsReceived: number;
    totalSavedNotes: number;
    totalDownloadsMade: number;
  };
  myUploads: NoteCardData[];
  savedNotes: { savedAt: string; note: NoteCardData }[];
  downloadHistory: { id: string; downloadedAt: string; note: NoteCardData }[];
}

export interface AdminStatsResponse {
  totalUsers: number;
  pendingNotes: number;
  approvedNotes: number;
  rejectedNotes: number;
  totalDownloads: number;
  unresolvedMessages: number;
}

export interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  role: UserRole;
  createdAt: string;
  _count: {
    notes: number;
    savedNotes: number;
  };
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isResolved: boolean;
  createdAt: string;
}
