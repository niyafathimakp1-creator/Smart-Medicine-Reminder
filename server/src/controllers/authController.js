import { User } from '../models/User.js';
import { Dose } from '../models/Dose.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayInTimeZone } from '../utils/date.js';
import {
  AUTH_COOKIE,
  authCookieOptions,
  clearAuthCookieOptions,
  signToken,
} from '../middleware/auth.js';
import { syncUserSchedule } from '../services/scheduleService.js';

function startSession(res, user) {
  res.cookie(AUTH_COOKIE, signToken(user._id), authCookieOptions());
}

const publicUser = (user) => user.toJSON();

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, timezone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists.', {
      email: 'This email is already registered',
    });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    timezone: timezone || 'UTC',
    lastLoginAt: new Date(),
  });

  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    // Same message for unknown email and wrong password (no account probing).
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const valid = await user.comparePassword(password);
  if (!valid) throw ApiError.unauthorized('Invalid email or password.');

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  startSession(res, user);
  res.json({ user: publicUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE, clearAuthCookieOptions());
  res.json({ message: 'Signed out successfully.' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const timezoneChanged = req.body.timezone && req.body.timezone !== user.timezone;

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.timezone !== undefined) user.timezone = req.body.timezone;
  if (req.body.notificationsEnabled !== undefined) {
    user.notificationsEnabled = req.body.notificationsEnabled;
  }

  await user.save();
  if (timezoneChanged) {
    // Existing pending doses were calculated in the old timezone. Remove the
    // not-yet-actioned ones and rebuild them at the same wall-clock times.
    await Dose.deleteMany({
      user: user._id,
      status: 'pending',
      localDate: { $gte: todayInTimeZone(user.timezone) },
    });
    await syncUserSchedule(user);
  }

  res.json({ user: publicUser(user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const valid = await user.comparePassword(currentPassword);
  if (!valid) {
    throw ApiError.badRequest('Current password is incorrect.', { currentPassword: 'Incorrect password' });
  }
  if (currentPassword === newPassword) {
    throw ApiError.badRequest('New password must be different from the current one.', {
      newPassword: 'Choose a different password',
    });
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save({ validateBeforeSave: false });

  res.json({ message: 'Password updated successfully.' });
});
