import User, { hashToken } from '../models/User.js';
import { ApiError, asyncHandler, generateToken } from '../utils/helpers.js';
import { safeSendEmail } from '../utils/sendEmail.js';
import {
  verificationEmail,
  verifiedEmail,
  resetPasswordEmail,
  passwordChangedEmail,
} from '../utils/emailTemplates.js';

const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email || '');

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const { password } = req.body;

  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (!isValidEmail(email)) throw new ApiError(400, 'Please provide a valid email');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, 'An account with this email already exists');

  const user = new User({ name, email, password });
  const rawToken = user.createVerificationToken();
  await user.save();

  const emailSent = await safeSendEmail({ to: user.email, ...verificationEmail(user.name, rawToken) });

  res.status(201).json({
    message: emailSent
      ? 'Registration successful! Please check your email to verify your account.'
      : 'Registration successful, but we could not send the verification email. Use "Resend verification email" to try again.',
    emailSent,
  });
});

// GET /api/auth/verify-email/:token
export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    verificationToken: hashToken(req.params.token),
    verificationTokenExpires: { $gt: Date.now() },
  });
  if (!user) throw new ApiError(400, 'Verification link is invalid or has expired');

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;
  await user.save();

  await safeSendEmail({ to: user.email, ...verifiedEmail(user.name) });

  res.json({ message: 'Email verified successfully. You can now log in.' });
});

// POST /api/auth/resend-verification
export const resendVerification = asyncHandler(async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!email) throw new ApiError(400, 'Email is required');

  const user = await User.findOne({ email });
  if (user && !user.isVerified) {
    const rawToken = user.createVerificationToken();
    await user.save();
    await safeSendEmail({ to: user.email, ...verificationEmail(user.name, rawToken) });
  }
  // Same response either way so attackers can't discover registered emails.
  res.json({ message: 'If that account exists and is not verified, a new verification email has been sent.' });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const { password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isVerified) {
    throw new ApiError(403, 'Please verify your email before logging in', 'EMAIL_NOT_VERIFIED');
  }
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Please contact support.');

  res.json({ token: generateToken(user._id), user: user.toSafeJSON() });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!email) throw new ApiError(400, 'Email is required');

  const user = await User.findOne({ email });
  if (user) {
    const rawToken = user.createResetToken();
    await user.save();
    await safeSendEmail({ to: user.email, ...resetPasswordEmail(user.name, rawToken) });
  }
  res.json({ message: 'If an account exists for that email, a password reset link has been sent.' });
});

// POST /api/auth/reset-password/:token
export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');

  const user = await User.findOne({
    resetPasswordToken: hashToken(req.params.token),
    resetPasswordExpires: { $gt: Date.now() },
  });
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  // Following the emailed link proves ownership of the address.
  user.isVerified = true;
  await user.save();

  await safeSendEmail({ to: user.email, ...passwordChangedEmail(user.name) });

  res.json({ message: 'Password has been reset. You can now log in with your new password.' });
});

// POST /api/auth/logout  (JWT is stateless; the client discards the token)
export const logout = (req, res) => res.json({ message: 'Logged out successfully' });
