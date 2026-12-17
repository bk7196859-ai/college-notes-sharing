import { Router, Response } from 'express';
import { NoteStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { formatNoteCard, noteSummarySelect } from '../utils/noteFormatter';
import { cleanMultilineText, cleanText } from '../utils/validation';

const router = Router();

router.use(requireAuth, requireRole(UserRole.ADMIN));

router.get('/stats', async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const [
      totalUsers,
      pendingNotes,
      approvedNotes,
      rejectedNotes,
      downloadsAgg,
      unresolvedMessages,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.note.count({ where: { status: NoteStatus.PENDING } }),
      prisma.note.count({ where: { status: NoteStatus.APPROVED } }),
      prisma.note.count({ where: { status: NoteStatus.REJECTED } }),
      prisma.note.aggregate({ _sum: { downloadCount: true } }),
      prisma.contactMessage.count({ where: { isResolved: false } }),
    ]);

    res.json({
      totalUsers,
      pendingNotes,
      approvedNotes,
      rejectedNotes,
      totalDownloads: downloadsAgg._sum.downloadCount || 0,
      unresolvedMessages,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to load admin statistics.' });
  }
});

router.get('/notes', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const statusParam = cleanText(req.query.status, 20).toUpperCase();
    const q = cleanText(req.query.q, 100);

    const where: Prisma.NoteWhereInput = {};
    if (statusParam === 'PENDING' || statusParam === 'APPROVED' || statusParam === 'REJECTED') {
      where.status = statusParam as NoteStatus;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { subject: { contains: q, mode: 'insensitive' } },
        { department: { contains: q, mode: 'insensitive' } },
        { author: { fullName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const notes = await prisma.note.findMany({
      where,
      select: noteSummarySelect,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({
      notes: notes.map((n) => formatNoteCard(n, false)),
    });
  } catch (err) {
    console.error('Admin notes list error:', err);
    res.status(500).json({ error: 'Failed to load notes for moderation.' });
  }
});

router.patch('/notes/:id/review', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const status = String(req.body?.status || '').toUpperCase();
    const rejectionReason = cleanMultilineText(req.body?.rejectionReason, 500);

    if (status !== NoteStatus.APPROVED && status !== NoteStatus.REJECTED) {
      res.status(400).json({ error: 'Status must be APPROVED or REJECTED.' });
      return;
    }

    if (status === NoteStatus.REJECTED && (!rejectionReason || rejectionReason.length < 5)) {
      res.status(400).json({
        error: 'Please provide a clear rejection reason (at least 5 characters) for the student.',
      });
      return;
    }

    const existing = await prisma.note.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    const updated = await prisma.note.update({
      where: { id: existing.id },
      data: {
        status: status as NoteStatus,
        rejectionReason: status === NoteStatus.REJECTED ? rejectionReason : null,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
      select: noteSummarySelect,
    });

    res.json({
      note: formatNoteCard(updated, false),
      message:
        status === NoteStatus.APPROVED
          ? 'Note approved and published.'
          : 'Note rejected with feedback.',
    });
  } catch (err) {
    console.error('Admin review error:', err);
    res.status(500).json({ error: 'Failed to update note status.' });
  }
});

router.get('/users', async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        collegeName: true,
        department: true,
        yearOfStudy: true,
        role: true,
        createdAt: true,
        _count: {
          select: { notes: true, savedNotes: true },
        },
      },
    });
    res.json({ users });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

router.get('/messages', async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ messages });
  } catch (err) {
    console.error('Admin messages error:', err);
    res.status(500).json({ error: 'Failed to load contact messages.' });
  }
});

router.patch('/messages/:id/resolve', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const isResolved = Boolean(req.body?.isResolved);
    const updated = await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isResolved },
    });
    res.json({ message: updated });
  } catch (err) {
    console.error('Resolve message error:', err);
    res.status(500).json({ error: 'Failed to update contact message.' });
  }
});

export default router;
