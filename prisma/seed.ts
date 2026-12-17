import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, NoteStatus, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Generates a valid, self-contained minimal PDF 1.4 binary buffer
 * with properly computed byte offsets in the xref table.
 */
function buildSamplePdf(heading: string, lines: string[]): Buffer {
  const escapePdfText = (text: string) =>
    text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  const textOps: string[] = [
    'BT',
    '/F1 18 Tf',
    '50 750 Td',
    `(${escapePdfText(heading)}) Tj`,
    '/F1 11 Tf',
    '0 -28 Td',
  ];

  for (const line of lines) {
    textOps.push(`(${escapePdfText(line)}) Tj`);
    textOps.push('0 -18 Td');
  }
  textOps.push('ET');

  const streamContent = textOps.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@collegenotes.edu').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@Notes2026';

  const adminHash = await bcrypt.hash(adminPassword, 12);
  const studentHash = await bcrypt.hash('Student@Notes2026', 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      fullName: 'Academic Review Admin',
      email: adminEmail,
      passwordHash: adminHash,
      collegeName: 'National Institute of Technology',
      department: 'Computer Science & Engineering',
      yearOfStudy: 'Faculty / Moderator',
      role: UserRole.ADMIN,
    },
  });

  const studentA = await prisma.user.upsert({
    where: { email: 'aarav.sharma@campus.edu' },
    update: {},
    create: {
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@campus.edu',
      passwordHash: studentHash,
      collegeName: 'National Institute of Technology',
      department: 'Computer Science & Engineering',
      yearOfStudy: '3rd Year',
      role: UserRole.STUDENT,
    },
  });

  const studentB = await prisma.user.upsert({
    where: { email: 'priya.nair@campus.edu' },
    update: {},
    create: {
      fullName: 'Priya Nair',
      email: 'priya.nair@campus.edu',
      passwordHash: studentHash,
      collegeName: 'State Engineering University',
      department: 'Electronics & Communication',
      yearOfStudy: '2nd Year',
      role: UserRole.STUDENT,
    },
  });

  const existingCount = await prisma.note.count();
  if (existingCount === 0) {
    const sampleNotes = [
      {
        title: 'Data Structures & Algorithms Complete Revision Guide',
        subject: 'Data Structures and Algorithms',
        department: 'Computer Science & Engineering',
        semester: 'Semester 3',
        academicYear: '2025-2026',
        collegeName: 'National Institute of Technology',
        description:
          'Comprehensive lecture notes covering asymptotic complexity, balanced trees (AVL, Red-Black), heaps, graph traversals, shortest paths, and dynamic programming patterns with worked examples.',
        tags: ['DSA', 'Trees', 'Graphs', 'Dynamic Programming', 'Exam Prep'],
        fileName: 'dsa-complete-revision-guide.pdf',
        status: NoteStatus.APPROVED,
        downloadCount: 142,
        authorId: studentA.id,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        pdfData: buildSamplePdf('Data Structures & Algorithms Complete Revision Guide', [
          'Subject: Data Structures and Algorithms (Semester 3)',
          'Author: Aarav Sharma - National Institute of Technology',
          '1. Asymptotic Analysis: Big-O, Theta, Omega, Master Theorem',
          '2. Linear Structures: Stacks, Queues, Linked Lists, Amortized Analysis',
          '3. Trees: BST, AVL Rotations, Red-Black Properties, Segment Trees',
          '4. Graphs: BFS, DFS, Topological Sort, Dijkstra, Bellman-Ford, Kruskal',
          '5. Dynamic Programming: Knapsack, LCS, Matrix Chain, DAG Longest Path',
        ]),
      },
      {
        title: 'Operating Systems: Process Scheduling & Deadlocks',
        subject: 'Operating Systems',
        department: 'Computer Science & Engineering',
        semester: 'Semester 5',
        academicYear: '2025-2026',
        collegeName: 'National Institute of Technology',
        description:
          'Detailed unit notes on CPU scheduling algorithms, synchronization primitives (mutexes, semaphores, monitors), Banker algorithm for deadlock avoidance, and virtual memory paging.',
        tags: ['OS', 'Scheduling', 'Synchronization', 'Virtual Memory'],
        fileName: 'operating-systems-unit-2-3.pdf',
        status: NoteStatus.APPROVED,
        downloadCount: 98,
        authorId: studentA.id,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        pdfData: buildSamplePdf('Operating Systems: Process Scheduling & Deadlocks', [
          'Subject: Operating Systems (Semester 5)',
          'Author: Aarav Sharma - National Institute of Technology',
          '1. Process States, PCB, Context Switching Overhead',
          '2. CPU Scheduling: FCFS, SJF, SRTF, Round Robin, Multilevel Feedback',
          '3. Critical Section Problem, Semaphores, Producer-Consumer',
          '4. Deadlock Conditions, Resource Allocation Graph, Banker Algorithm',
          '5. Paging, TLB Hit Ratio, Page Replacement (LRU, Optimal, Clock)',
        ]),
      },
      {
        title: 'Digital Signal Processing: FFT & Filter Design Notes',
        subject: 'Digital Signal Processing',
        department: 'Electronics & Communication',
        semester: 'Semester 5',
        academicYear: '2025-2026',
        collegeName: 'State Engineering University',
        description:
          'Step-by-step derivations for DFT, Radix-2 DIT/DIF FFT butterfly diagrams, Z-transform region of convergence, and IIR/FIR digital filter design techniques.',
        tags: ['DSP', 'FFT', 'Z-Transform', 'FIR', 'IIR'],
        fileName: 'dsp-fft-filter-design.pdf',
        status: NoteStatus.APPROVED,
        downloadCount: 76,
        authorId: studentB.id,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        pdfData: buildSamplePdf('Digital Signal Processing: FFT & Filter Design Notes', [
          'Subject: Digital Signal Processing (Semester 5)',
          'Author: Priya Nair - State Engineering University',
          '1. Discrete-Time Signals, LTI Systems & Convolution Sum',
          '2. Z-Transform Properties & Region of Convergence (ROC)',
          '3. DFT & Radix-2 Decimation-in-Time FFT Butterfly Structure',
          '4. FIR Filter Design using Hamming, Hanning & Kaiser Windows',
          '5. Bilinear Transformation & Butterworth IIR Filter Synthesis',
        ]),
      },
      {
        title: 'Engineering Mathematics III: Laplace & Fourier Transforms',
        subject: 'Engineering Mathematics',
        department: 'Mathematics & Computing',
        semester: 'Semester 3',
        academicYear: '2025-2026',
        collegeName: 'State Engineering University',
        description:
          'Solved problem bank and formula sheets for Laplace transforms, inverse transforms, convolution theorem, Fourier series expansions, and partial differential equations.',
        tags: ['Mathematics', 'Laplace', 'Fourier', 'PDE'],
        fileName: 'eng-math-3-laplace-fourier.pdf',
        status: NoteStatus.APPROVED,
        downloadCount: 115,
        authorId: studentB.id,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        pdfData: buildSamplePdf('Engineering Mathematics III: Laplace & Fourier Transforms', [
          'Subject: Engineering Mathematics (Semester 3)',
          'Author: Priya Nair - State Engineering University',
          '1. Laplace Transform Standard Pairs & Shifting Theorems',
          '2. Convolution Theorem & Solving Second-Order ODEs',
          '3. Fourier Series: Dirichlet Conditions & Half-Range Expansions',
          '4. Fourier Transform & Parseval Identity',
          '5. 1D Heat and Wave Equations via Separation of Variables',
        ]),
      },
      {
        title: 'Database Management Systems: Normalization & B+ Trees',
        subject: 'Database Management Systems',
        department: 'Information Technology',
        semester: 'Semester 4',
        academicYear: '2025-2026',
        collegeName: 'National Institute of Technology',
        description:
          'Concise DBMS study packet covering ER-to-Relational mapping, functional dependencies, 1NF through BCNF decomposition, ACID transactions, and B+ tree indexing.',
        tags: ['DBMS', 'SQL', 'Normalization', 'BCNF', 'Indexing'],
        fileName: 'dbms-normalization-indexing.pdf',
        status: NoteStatus.PENDING,
        downloadCount: 0,
        authorId: studentA.id,
        pdfData: buildSamplePdf('Database Management Systems: Normalization & B+ Trees', [
          'Subject: Database Management Systems (Semester 4)',
          'Status: Pending Admin Moderation Review',
          '1. Functional Dependencies & Armstrong Axioms',
          '2. Lossless Join & Dependency Preserving BCNF Decomposition',
          '3. Two-Phase Locking (2PL) & Conflict Serializability',
          '4. B+ Tree Insertion and Deletion Splits',
        ]),
      },
    ];

    for (const note of sampleNotes) {
      await prisma.note.create({
        data: {
          ...note,
          fileSize: note.pdfData.length,
          mimeType: 'application/pdf',
        },
      });
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
