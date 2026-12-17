import { Router, Response } from 'express';
import multer from 'multer';
import { NoteStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { pdfUpload } from '../middleware/upload';
import { sanitizePdfFilename, validatePdfBuffer } from '../utils/pdfValidator';
import { cleanMultilineText, cleanText, parseTags } from '../utils/validation';
import { formatNoteCard, noteSummarySelect } from '../utils/noteFormatter';

const router = Router();

// Public Explore Notes: returns only APPROVED notes with filtering, search, sorting & pagination
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const q = cleanText(req.query.q, 120);
    const department = cleanText(req.query.department, 100);
    const semester = cleanText(req.query.semester, 50);
    const academicYear = cleanText(req.query.academicYear, 50);
    const subject = cleanText(req.query.subject, 120);
    const sort = cleanText(req.query.sort, 30) || 'recent';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(40, Math.max(1, Number(req.query.limit) || 12));

    const where: Prisma.NoteWhereInput = {
      status: NoteStatus.APPROVED,
    };

    if (department && department !== 'ALL') {
      where.department = { equals: department, mode: 'insensitive' };
    }
    if (semester && semester !== 'ALL') {
      where.semester = { equals: semester, mode: 'insensitive' };
    }
    if (academicYear && academicYear !== 'ALL') {
      where.academicYear = { equals: academicYear, mode: 'insensitive' };
    }
    if (subject && subject !== 'ALL') {
      where.subject = { contains: subject, mode: 'insensitive' };
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { subject: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { collegeName: { contains: q, mode: 'insensitive' } },
        { department: { contains: q, mode: 'insensitive' } },
        { tags: { has: q } },
      ];
    }

    let orderBy: Prisma.NoteOrderByWithRelationInput[] = [{ createdAt: 'desc' }];
    if (sort === 'popular') {
      orderBy = [{ downloadCount: 'desc' }, { createdAt: 'desc' }];
    } else if (sort === 'title') {
      orderBy = [{ title: 'asc' }];
    }

    const [total, rawNotes, filterOptionsRaw] = await Promise.all([
      prisma.note.count({ where }),
      prisma.note.findMany({
        where,
        select: noteSummarySelect,
        orderBy,
        skip: sort === 'rating' ? 0 : (page - 1) * limit,
        take: sort === 'rating' ? undefined : limit,
      }),
      prisma.note.findMany({
        where: { status: NoteStatus.APPROVED },
        select: {
          department: true,
          semester: true,
          academicYear: true,
          subject: true,
        },
      }),
    ]);

    let savedIds = new Set<string>();
    if (req.user) {
      const saved = await prisma.savedNote.findMany({
        where: { userId: req.user.id },
        select: { noteId: true },
      });
      savedIds = new Set(saved.map((item) => item.noteId));
    }

    let formatted = rawNotes.map((n) => formatNoteCard(n, savedIds.has(n.id)));

    if (sort === 'rating') {
      formatted.sort((a, b) => b.averageRating - a.averageRating || b.downloadCount - a.downloadCount);
      formatted = formatted.slice((page - 1) * limit, page * limit);
    }

    const departments = Array.from(new Set(filterOptionsRaw.map((f) => f.department))).sort();
    const semesters = Array.from(new Set(filterOptionsRaw.map((f) => f.semester))).sort();
    const academicYears = Array.from(new Set(filterOptionsRaw.map((f) => f.academicYear))).sort().reverse();
    const subjects = Array.from(new Set(filterOptionsRaw.map((f) => f.subject))).sort();

    res.json({
      notes: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      filters: {
        departments,
        semesters,
        academicYears,
        subjects,
      },
    });
  } catch (err) {
    console.error('Explore notes error:', err);
    res.status(500).json({ error: 'Failed to load notes.' });
  }
});

// Get authenticated student's own uploaded notes
router.get('/my', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const notes = await prisma.note.findMany({
      where: { authorId: req.user!.id },
      select: noteSummarySelect,
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      notes: notes.map((n) => formatNoteCard(n, false)),
    });
  } catch (err) {
    console.error('Fetch my notes error:', err);
    res.status(500).json({ error: 'Failed to load your uploaded notes.' });
  }
});

// Upload a new PDF note (stored in PostgreSQL BYTEA, starts as PENDING)
router.post(
  '/',
  requireAuth,
  (req, res, next) => {
    pdfUpload.single('file')(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'PDF file exceeds the maximum allowed size of 15 MB.' });
          return;
        }
        const message = err instanceof Error ? err.message : 'Invalid file upload.';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const title = cleanText(req.body?.title, 140);
      const subject = cleanText(req.body?.subject, 100);
      const department = cleanText(req.body?.department, 100);
      const semester = cleanText(req.body?.semester, 50);
      const academicYear = cleanText(req.body?.academicYear, 40);
      const collegeName = cleanText(req.body?.collegeName, 150);
      const description = cleanMultilineText(req.body?.description, 2000);
      const tags = parseTags(req.body?.tags);

      if (!title || title.length < 3) {
        res.status(400).json({ error: 'Please provide a descriptive note title (at least 3 characters).' });
        return;
      }
      if (!subject || !department || !semester || !academicYear || !collegeName) {
        res.status(400).json({
          error: 'Subject, department, semester, academic year, and college name are required.',
        });
        return;
      }
      if (!description || description.length < 15) {
        res.status(400).json({
          error: 'Please provide a short description (at least 15 characters) explaining these notes.',
        });
        return;
      }
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'Please attach a PDF document to upload.' });
        return;
      }

      const pdfValidation = validatePdfBuffer(req.file.buffer);
      if (!pdfValidation.valid) {
        res.status(400).json({ error: pdfValidation.reason || 'Invalid PDF document.' });
        return;
      }

      const safeFileName = sanitizePdfFilename(req.file.originalname);

      const created = await prisma.note.create({
        data: {
          title,
          subject,
          department,
          semester,
          academicYear,
          collegeName,
          description,
          tags,
          fileName: safeFileName,
          mimeType: 'application/pdf',
          fileSize: req.file.buffer.length,
          pdfData: req.file.buffer,
          status: NoteStatus.PENDING,
          authorId: req.user!.id,
        },
        select: noteSummarySelect,
      });

      res.status(201).json({
        note: formatNoteCard(created, false),
        message: 'Notes uploaded successfully and submitted for moderation review.',
      });
    } catch (err) {
      console.error('Upload note error:', err);
      res.status(500).json({ error: 'Failed to upload notes. Please try again.' });
    }
  }
);

// Get single note details + reviews
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id;
    const note = await prisma.note.findUnique({
      where: { id },
      select: {
        ...noteSummarySelect,
        reviews: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                collegeName: true,
                department: true,
              },
            },
          },
        },
      },
    });

    if (!note) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    const canAccess =
      note.status === NoteStatus.APPROVED ||
      (req.user && (req.user.id === note.authorId || req.user.role === UserRole.ADMIN));

    if (!canAccess) {
      res.status(404).json({ error: 'Note not found or awaiting approval.' });
      return;
    }

    let isSaved = false;
    if (req.user) {
      const saved = await prisma.savedNote.findUnique({
        where: { userId_noteId: { userId: req.user.id, noteId: note.id } },
      });
      isSaved = Boolean(saved);
    }

    const formatted = formatNoteCard(note, isSaved);
    res.json({
      note: {
        ...formatted,
        reviews: note.reviews,
      },
    });
  } catch (err) {
    console.error('Get note detail error:', err);
    res.status(500).json({ error: 'Failed to load note details.' });
  }
});

// Stream PDF inline from PostgreSQL BYTEA for in-browser PDF.js viewer
router.get('/:id/pdf', optionalAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const note = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        status: true,
        authorId: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        pdfData: true,
      },
    });

    if (!note) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }

    const canAccess =
      note.status === NoteStatus.APPROVED ||
      (req.user && (req.user.id === note.authorId || req.user.role === UserRole.ADMIN));

    if (!canAccess) {
      res.status(403).json({ error: 'You do not have permission to view this PDF.' });
      return;
    }

    const buffer = Buffer.from(note.pdfData);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `inline; filename="${note.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(buffer);
  } catch (err) {
    console.error('Stream PDF error:', err);
    res.status(500).json({ error: 'Failed to load PDF document.' });
  }
});

// Download PDF as attachment + increment download counter + record DownloadHistory
router.get('/:id/download', optionalAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const note = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        status: true,
        authorId: true,
        fileName: true,
        pdfData: true,
      },
    });

    if (!note) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }

    const canAccess =
      note.status === NoteStatus.APPROVED ||
      (req.user && (req.user.id === note.authorId || req.user.role === UserRole.ADMIN));

    if (!canAccess) {
      res.status(403).json({ error: 'You do not have permission to download this PDF.' });
      return;
    }

    if (note.status === NoteStatus.APPROVED) {
      await prisma.note.update({
        where: { id: note.id },
        data: { downloadCount: { increment: 1 } },
      });

      if (req.user) {
        await prisma.downloadHistory.create({
          data: {
            userId: req.user.id,
            noteId: note.id,
          },
        });
      }
    }

    const buffer = Buffer.from(note.pdfData);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `attachment; filename="${note.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch (err) {
    console.error('Download PDF error:', err);
    res.status(500).json({ error: 'Failed to download PDF document.' });
  }
});

// Edit own note metadata (owner only)
router.patch('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: { id: true, authorId: true, status: true },
    });

    if (!existing) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    if (existing.authorId !== req.user!.id) {
      res.status(403).json({ error: 'You can only edit notes that you uploaded.' });
      return;
    }

    const title = cleanText(req.body?.title, 140);
    const subject = cleanText(req.body?.subject, 100);
    const department = cleanText(req.body?.department, 100);
    const semester = cleanText(req.body?.semester, 50);
    const academicYear = cleanText(req.body?.academicYear, 40);
    const collegeName = cleanText(req.body?.collegeName, 150);
    const description = cleanMultilineText(req.body?.description, 2000);
    const tags = parseTags(req.body?.tags);

    if (!title || title.length < 3 || !subject || !department || !semester || !academicYear || !collegeName) {
      res.status(400).json({ error: 'All note metadata fields are required.' });
      return;
    }
    if (!description || description.length < 15) {
      res.status(400).json({ error: 'Description must be at least 15 characters.' });
      return;
    }

    // If a rejected note is edited, move it back to PENDING for re-review
    const nextStatus =
      existing.status === NoteStatus.REJECTED ? NoteStatus.PENDING : existing.status;

    const updated = await prisma.note.update({
      where: { id: existing.id },
      data: {
        title,
        subject,
        department,
        semester,
        academicYear,
        collegeName,
        description,
        tags,
        status: nextStatus,
        rejectionReason: existing.status === NoteStatus.REJECTED ? null : undefined,
      },
      select: noteSummarySelect,
    });

    res.json({
      note: formatNoteCard(updated, false),
      message:
        existing.status === NoteStatus.REJECTED
          ? 'Note updated and resubmitted for approval.'
          : 'Note details updated successfully.',
    });
  } catch (err) {
    console.error('Update note error:', err);
    res.status(500).json({ error: 'Failed to update note.' });
  }
});

// Delete own note (owner or admin)
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: { id: true, authorId: true },
    });

    if (!existing) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    if (existing.authorId !== req.user!.id && req.user!.role !== UserRole.ADMIN) {
      res.status(403).json({ error: 'You do not have permission to delete this note.' });
      return;
    }

    await prisma.note.delete({ where: { id: existing.id } });
    res.json({ message: 'Note deleted successfully.' });
  } catch (err) {
    console.error('Delete note error:', err);
    res.status(500).json({ error: 'Failed to delete note.' });
  }
});

// Toggle Save / Favourite a note
router.post('/:id/save', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const note = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: { id: true, status: true },
    });
    if (!note || note.status !== NoteStatus.APPROVED) {
      res.status(404).json({ error: 'Approved note not found.' });
      return;
    }

    const existing = await prisma.savedNote.findUnique({
      where: { userId_noteId: { userId: req.user!.id, noteId: note.id } },
    });

    if (existing) {
      await prisma.savedNote.delete({ where: { id: existing.id } });
      res.json({ saved: false, message: 'Removed from saved notes.' });
      return;
    }

    await prisma.savedNote.create({
      data: { userId: req.user!.id, noteId: note.id },
    });
    res.json({ saved: true, message: 'Added to saved notes.' });
  } catch (err) {
    console.error('Save note error:', err);
    res.status(500).json({ error: 'Failed to update saved status.' });
  }
});

// Submit or update a rating & review on an approved note
router.post('/:id/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const rating = Number(req.body?.rating);
    const comment = cleanMultilineText(req.body?.comment, 800);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }
    if (!comment || comment.length < 3) {
      res.status(400).json({ error: 'Please write a short review comment.' });
      return;
    }

    const note = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: { id: true, status: true },
    });
    if (!note || note.status !== NoteStatus.APPROVED) {
      res.status(404).json({ error: 'Approved note not found.' });
      return;
    }

    const review = await prisma.noteReview.upsert({
      where: { userId_noteId: { userId: req.user!.id, noteId: note.id } },
      update: { rating, comment },
      create: { rating, comment, userId: req.user!.id, noteId: note.id },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            collegeName: true,
            department: true,
          },
        },
      },
    });

    res.status(201).json({ review, message: 'Review saved successfully.' });
  } catch (err) {
    console.error('Review error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

export default router;
