import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import {
  AuthenticatedRequest,
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth';
import {
  cleanText,
  isValidEmail,
  normalizeEmail,
  validatePasswordStrength,
} from '../utils/validation';

const router = Router();

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  collegeName: true,
  department: true,
  yearOfStudy: true,
  role: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

router.post('/register', async (req, res: Response): Promise<void> => {
  try {
    const fullName = cleanText(req.body?.fullName, 100);
    const rawEmail = String(req.body?.email || '');
    const email = normalizeEmail(rawEmail);
    const collegeName = cleanText(req.body?.collegeName, 150);
    const department = cleanText(req.body?.department, 100);
    const yearOfStudy = cleanText(req.body?.yearOfStudy, 50);
    const password = String(req.body?.password || '');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!collegeName || collegeName.length < 2) {
      res.status(400).json({ error: 'Please enter your college or university name.' });
      return;
    }
    if (!department) {
      res.status(400).json({ error: 'Please select or enter your department.' });
      return;
    }
    if (!yearOfStudy) {
      res.status(400).json({ error: 'Please select your year of study.' });
      return;
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      res.status(400).json({ error: passwordCheck.message });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        collegeName,
        department,
        yearOfStudy,
        role: UserRole.STUDENT,
      },
      select: userSelect,
    });

    const token = signAuthToken(user.id, user.role);
    setAuthCookie(res, token);

    res.status(201).json({ user, message: 'Registration successful.' });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
  }
});

router.post('/login', async (req, res: Response): Promise<void> => {
  try {
    const email = normalizeEmail(String(req.body?.email || ''));
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter both a valid email and password.' });
      return;
    }

    const userRecord = await prisma.user.findUnique({ where: { email } });
    if (!userRecord) {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const passwordValid = await bcrypt.compare(password, userRecord.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const token = signAuthToken(userRecord.id, userRecord.role);
    setAuthCookie(res, token);

    const { passwordHash: _ignored, ...safeUser } = userRecord;
    res.json({ user: safeUser, message: 'Logged in successfully.' });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to log in right now. Please try again.' });
  }
});

router.post('/logout', (_req, res: Response): void => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  res.json({ user: req.user });
});

router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const fullName = cleanText(req.body?.fullName, 100);
    const collegeName = cleanText(req.body?.collegeName, 150);
    const department = cleanText(req.body?.department, 100);
    const yearOfStudy = cleanText(req.body?.yearOfStudy, 50);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!collegeName || !department || !yearOfStudy) {
      res.status(400).json({ error: 'College name, department, and year of study are required.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: { fullName, collegeName, department, yearOfStudy },
      select: userSelect,
    });

    res.json({ user: updated, message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.patch('/password', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (!currentPassword) {
      res.status(400).json({ error: 'Current password is required.' });
      return;
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      res.status(400).json({ error: strength.message });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New passwords do not match.' });
      return;
    }

    const userRecord = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!userRecord) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, userRecord.passwordHash);
    if (!matches) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { passwordHash: newHash },
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

export default router;
