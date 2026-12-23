import User from '../models/User.js';
import Order from '../models/Order.js';
import { ApiError, asyncHandler, escapeRegex } from '../utils/helpers.js';
import { safeSendEmail } from '../utils/sendEmail.js';
import { passwordChangedEmail } from '../utils/emailTemplates.js';

/* ---------------- Logged-in user (profile) ---------------- */

// PUT /api/users/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  const user = req.user;

  if (name !== undefined) {
    if (!String(name).trim()) throw new ApiError(400, 'Name cannot be empty');
    user.name = String(name).trim();
  }
  if (phone !== undefined) user.phone = String(phone).trim();
  if (address && typeof address === 'object') {
    user.address = {
      street: address.street ?? user.address?.street ?? '',
      city: address.city ?? user.address?.city ?? '',
      postalCode: address.postalCode ?? user.address?.postalCode ?? '',
      country: address.country ?? user.address?.country ?? '',
    };
  }

  await user.save();
  res.json({ message: 'Profile updated', user: user.toSafeJSON() });
});

// PUT /api/users/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw new ApiError(400, 'Current and new password are required');
  if (newPassword.length < 6) throw new ApiError(400, 'New password must be at least 6 characters');

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  if (currentPassword === newPassword) throw new ApiError(400, 'New password must be different from the current one');

  user.password = newPassword;
  await user.save();
  await safeSendEmail({ to: user.email, ...passwordChangedEmail(user.name) });

  res.json({ message: 'Password changed successfully' });
});

/* ---------------- Admin: user management ---------------- */

// GET /api/admin/users?search=&status=active|inactive&role=user|admin
export const getUsers = asyncHandler(async (req, res) => {
  const { search, status, role } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (role === 'user' || role === 'admin') filter.role = role;

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();

  // Attach order counts in one query.
  const counts = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$user', orders: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.orders]));

  res.json({
    users: users.map(({ __v, ...u }) => ({ ...u, orderCount: countMap[String(u._id)] || 0 })),
  });
});

// GET /api/admin/users/:id
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).lean();
  const totalSpent = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  res.json({ user: user.toSafeJSON(), orders, stats: { orderCount: orders.length, totalSpent } });
});

// PATCH /api/admin/users/:id/status  { isActive: boolean }
export const setUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be true or false');

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot change your own status');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deactivated here');

  user.isActive = isActive;
  await user.save();
  res.json({ message: `User ${isActive ? 'activated' : 'deactivated'}`, user: user.toSafeJSON() });
});

// DELETE /api/admin/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deleted');

  await user.deleteOne();
  // Orders are kept for sales history; they will show as "Deleted user".
  res.json({ message: 'User deleted' });
});
