import { Router, Response } from 'express';
import { NoteStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { formatNoteCard, noteSummarySelect } from '../utils/noteFormatter';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const [myNotes, savedRecords, downloadRecords] = await Promise.all([
      prisma.note.findMany({
        where: { authorId: userId },
        select: noteSummarySelect,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.savedNote.findMany({
        where: { userId, note: { status: NoteStatus.APPROVED } },
        orderBy: { createdAt: 'desc' },
        select: {
          createdAt: true,
          note: { select: noteSummarySelect },
        },
      }),
      prisma.downloadHistory.findMany({
        where: { userId },
        orderBy: { downloadedAt: 'desc' },
        take: 30,
        select: {
          id: true,
          downloadedAt: true,
          note: { select: noteSummarySelect },
        },
      }),
    ]);

    const totalDownloadsReceived = myNotes.reduce((sum, n) => sum + n.downloadCount, 0);
    const approvedCount = myNotes.filter((n) => n.status === NoteStatus.APPROVED).length;
    const pendingCount = myNotes.filter((n) => n.status === NoteStatus.PENDING).length;
    const rejectedCount = myNotes.filter((n) => n.status === NoteStatus.REJECTED).length;

    const savedSet = new Set(savedRecords.map((s) => s.note.id));

    res.json({
      summary: {
        totalUploads: myNotes.length,
        approvedCount,
        pendingCount,
        rejectedCount,
        totalDownloadsReceived,
        totalSavedNotes: savedRecords.length,
        totalDownloadsMade: downloadRecords.length,
      },
      myUploads: myNotes.map((n) => formatNoteCard(n, savedSet.has(n.id))),
      savedNotes: savedRecords.map((s) => ({
        savedAt: s.createdAt,
        note: formatNoteCard(s.note, true),
      })),
      downloadHistory: downloadRecords.map((d) => ({
        id: d.id,
        downloadedAt: d.downloadedAt,
        note: formatNoteCard(d.note, savedSet.has(d.note.id)),
      })),
    });
  } catch (err) {
    console.error('Dashboard fetch error:', err);
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

export default router;
