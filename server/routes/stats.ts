import { Router, Response } from 'express';
import { NoteStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import { formatNoteCard, noteSummarySelect } from '../utils/noteFormatter';

const router = Router();

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const [
      totalStudents,
      totalNotes,
      downloadsAgg,
      subjectGroups,
      departmentGroups,
      semesterGroups,
      recentRaw,
      popularRaw,
    ] = await Promise.all([
      prisma.user.count({ where: { role: UserRole.STUDENT } }),
      prisma.note.count({ where: { status: NoteStatus.APPROVED } }),
      prisma.note.aggregate({
        where: { status: NoteStatus.APPROVED },
        _sum: { downloadCount: true },
      }),
      prisma.note.groupBy({
        by: ['subject'],
        where: { status: NoteStatus.APPROVED },
      }),
      prisma.note.groupBy({
        by: ['department'],
        where: { status: NoteStatus.APPROVED },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      prisma.note.groupBy({
        by: ['semester'],
        where: { status: NoteStatus.APPROVED },
        _count: { id: true },
        orderBy: { semester: 'asc' },
      }),
      prisma.note.findMany({
        where: { status: NoteStatus.APPROVED },
        select: noteSummarySelect,
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      prisma.note.findMany({
        where: { status: NoteStatus.APPROVED },
        select: noteSummarySelect,
        orderBy: [{ downloadCount: 'desc' }, { createdAt: 'desc' }],
        take: 6,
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

    res.json({
      stats: {
        totalStudents,
        totalNotes,
        totalDownloads: downloadsAgg._sum.downloadCount || 0,
        totalSubjects: subjectGroups.length,
      },
      departments: departmentGroups.map((d) => ({
        name: d.department,
        count: d._count.id,
      })),
      semesters: semesterGroups.map((s) => ({
        name: s.semester,
        count: s._count.id,
      })),
      recentNotes: recentRaw.map((n) => formatNoteCard(n, savedIds.has(n.id))),
      popularNotes: popularRaw.map((n) => formatNoteCard(n, savedIds.has(n.id))),
    });
  } catch (err) {
    console.error('Stats fetch error:', err);
    res.status(500).json({ error: 'Failed to load platform statistics.' });
  }
});

export default router;
