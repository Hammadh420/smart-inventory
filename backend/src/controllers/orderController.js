import mongoose from 'mongoose';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { ApiError, asyncHandler, escapeRegex } from '../utils/helpers.js';
import { safeSendEmail } from '../utils/sendEmail.js';
import { orderConfirmationEmail, orderStatusEmail } from '../utils/emailTemplates.js';

const FINAL_STATUSES = ['Delivered', 'Cancelled'];

const restock = async (items) => {
  await Promise.all(
    items
      .filter((i) => i.product)
      .map((i) => Product.updateOne({ _id: i.product }, { $inc: { quantity: i.quantity } }))
  );
};

// POST /api/orders  { items: [{ product, quantity }], shippingAddress: {...} }
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress = {} } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Your cart is empty');

  const required = ['fullName', 'phone', 'street', 'city', 'country'];
  const missing = required.filter((f) => !String(shippingAddress[f] || '').trim());
  if (missing.length) throw new ApiError(400, `Shipping address is missing: ${missing.join(', ')}`);

  // Merge duplicate lines and validate quantities.
  const merged = new Map();
  for (const line of items) {
    const qty = parseInt(line.quantity, 10);
    if (!mongoose.isValidObjectId(line.product)) throw new ApiError(400, 'Invalid product in cart');
    if (!qty || qty < 1) throw new ApiError(400, 'Quantities must be at least 1');
    merged.set(String(line.product), (merged.get(String(line.product)) || 0) + qty);
  }

  // Reserve stock atomically; roll back if any line fails.
  const reserved = [];
  const orderItems = [];
  try {
    for (const [productId, qty] of merged) {
      const product = await Product.findOneAndUpdate(
        { _id: productId, quantity: { $gte: qty } },
        { $inc: { quantity: -qty } },
        { new: true }
      );
      if (!product) {
        const existing = await Product.findById(productId).select('name quantity');
        throw new ApiError(
          400,
          existing
            ? `Only ${existing.quantity} of "${existing.name}" left in stock`
            : 'A product in your cart is no longer available'
        );
      }
      reserved.push({ product: product._id, quantity: qty });
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: qty,
        image: product.image?.url?.startsWith('data:') ? '' : product.image?.url || '',
      });
    }
  } catch (err) {
    await restock(reserved);
    throw err;
  }

  const totalAmount = Math.round(orderItems.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;

  let order;
  try {
    order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        street: shippingAddress.street.trim(),
        city: shippingAddress.city.trim(),
        postalCode: String(shippingAddress.postalCode || '').trim(),
        country: shippingAddress.country.trim(),
      },
      totalAmount,
      status: 'Pending',
      statusHistory: [{ status: 'Pending', note: 'Order placed' }],
    });
  } catch (err) {
    await restock(reserved);
    throw err;
  }

  const emailSent = await safeSendEmail({ to: req.user.email, ...orderConfirmationEmail(req.user.name, order) });

  res.status(201).json({ message: 'Order placed successfully', order, emailSent });
});

// GET /api/orders/my
export const getMyOrders = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.json({ orders });
});

// GET /api/orders/:id  (owner or admin)
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone isActive');
  if (!order) throw new ApiError(404, 'Order not found');

  const ownerId = order.user?._id ? String(order.user._id) : String(order.user);
  if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) {
    throw new ApiError(404, 'Order not found');
  }
  res.json({ order });
});

// PATCH /api/orders/:id/cancel  (customer can cancel while Pending)
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'Pending') throw new ApiError(400, 'Only pending orders can be cancelled');

  order.status = 'Cancelled';
  order.statusHistory.push({ status: 'Cancelled', note: 'Cancelled by customer' });
  await order.save();
  await restock(order.items);

  await safeSendEmail({ to: req.user.email, ...orderStatusEmail(req.user.name, order, 'Cancelled by you') });
  res.json({ message: 'Order cancelled', order });
});

/* ---------------- Admin ---------------- */

// GET /api/orders?status=&search=&page=&limit=
export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = {};
  if (ORDER_STATUSES.includes(status)) filter.status = status;

  if (search && search.trim()) {
    const term = search.trim().replace(/^#/, '');
    const rx = new RegExp(escapeRegex(term), 'i');
    const users = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id');
    const or = [{ user: { $in: users.map((u) => u._id) } }, { 'shippingAddress.fullName': rx }];
    if (mongoose.isValidObjectId(term)) or.push({ _id: term });
    else if (/^[0-9a-f]{1,24}$/i.test(term)) {
      // Allow searching by the short order code shown in the UI (last 8 hex chars of the id).
      or.push({ $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: `${term}$`, options: 'i' } } });
    }
    filter.$or = or;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ orders, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

// PATCH /api/orders/:id/status  { status, note }
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${ORDER_STATUSES.join(', ')}`);
  }

  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status === status) throw new ApiError(400, `Order is already ${status}`);
  if (FINAL_STATUSES.includes(order.status)) {
    throw new ApiError(400, `Order is ${order.status} and can no longer be changed`);
  }

  order.status = status;
  order.statusHistory.push({ status, note: String(note).trim() });
  await order.save();

  if (status === 'Cancelled') await restock(order.items);

  let emailSent = false;
  if (order.user?.email) {
    emailSent = await safeSendEmail({ to: order.user.email, ...orderStatusEmail(order.user.name, order, note) });
  }

  res.json({ message: `Order marked as ${status}`, order, emailSent });
});
