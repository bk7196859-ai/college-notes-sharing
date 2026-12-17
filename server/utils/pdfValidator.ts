import path from 'path';

/**
 * Sanitizes an uploaded filename to prevent path traversal, null-byte injection,
 * and unsafe characters, while preserving a readable `.pdf` filename.
 */
export function sanitizePdfFilename(rawName: string): string {
  const baseName = path.basename(rawName || 'document.pdf').replace(/\0/g, '');
  const withoutExt = baseName.replace(/\.pdf$/i, '');
  const cleaned = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, 90);

  return `${cleaned || 'lecture-notes'}.pdf`;
}

/**
 * Validates that an uploaded binary buffer is genuinely a PDF document
 * by checking its magic header (`%PDF-1.` / `%PDF-2.`), indirect object markers,
 * and trailing `%%EOF` marker.
 */
export function validatePdfBuffer(buffer: Buffer): { valid: boolean; reason?: string } {
  if (!buffer || buffer.length < 64) {
    return { valid: false, reason: 'Uploaded file is empty or too small to be a valid PDF.' };
  }

  // PDF spec allows up to 1024 leading bytes before %PDF- header
  const headerSlice = buffer.subarray(0, Math.min(1024, buffer.length)).toString('latin1');
  const pdfHeaderMatch = headerSlice.match(/%PDF-(1\.[0-7]|2\.0)/);
  if (!pdfHeaderMatch) {
    return {
      valid: false,
      reason: 'File content failed PDF signature verification (%PDF- header missing).',
    };
  }

  // Check for PDF indirect object structure
  const sampleText = buffer.subarray(0, Math.min(65536, buffer.length)).toString('latin1');
  if (!/\d+\s+\d+\s+obj\b/.test(sampleText)) {
    return {
      valid: false,
      reason: 'File does not contain valid PDF object structures.',
    };
  }

  // Check for %%EOF marker near the end of the document
  const tailSlice = buffer.subarray(Math.max(0, buffer.length - 2048)).toString('latin1');
  if (!tailSlice.includes('%%EOF')) {
    return {
      valid: false,
      reason: 'PDF appears truncated or corrupted (missing %%EOF marker).',
    };
  }

  return { valid: true };
}
