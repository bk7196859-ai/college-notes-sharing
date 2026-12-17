import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { cleanMultilineText, cleanText, isValidEmail, normalizeEmail } from '../utils/validation';

const router = Router();

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const name = cleanText(req.body?.name, 100);
    const email = normalizeEmail(String(req.body?.email || ''));
    const subject = cleanText(req.body?.subject, 150);
    const message = cleanMultilineText(req.body?.message, 2500);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please provide your name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!subject || subject.length < 3) {
      res.status(400).json({ error: 'Please enter a subject.' });
      return;
    }
    if (!message || message.length < 10) {
      res.status(400).json({ error: 'Please enter a message (at least 10 characters).' });
      return;
    }

    await prisma.contactMessage.create({
      data: { name, email, subject, message },
    });

    res.status(201).json({
      message: 'Thank you for reaching out! Your message has been received by our team.',
    });
  } catch (err) {
    console.error('Contact form error:', err);
    res.status(500).json({ error: 'Failed to send your message. Please try again.' });
  }
});

export default router;
