import multer from 'multer';
import path from 'path';
import { env } from '../config/env';

const storage = multer.memoryStorage();

export const pdfUpload = multer({
  storage,
  limits: {
    fileSize: env.MAX_PDF_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';

    if (ext !== '.pdf' || !isPdfMime) {
      cb(new Error('Only valid PDF files (.pdf) are allowed.'));
      return;
    }
    cb(null, true);
  },
});
