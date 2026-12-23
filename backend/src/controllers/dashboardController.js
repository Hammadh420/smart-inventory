import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import { asyncHandler } from '../utils/helpers.js';

// GET /api/admin/dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6); // last 7 days including today

  const [
    totalUsers,
    activeUsers,
    totalProducts,
    totalCategories,
    outOfStock,
    statusAgg,
    revenueAgg,
    dailyAgg,
    topProducts,
    recentOrders,
    lowStock,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', isActive: true }),
    Product.countDocuments(),
    Category.countDocuments(),
    Product.countDocuments({ quantity: 0 }),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 }, items: { $sum: { $sum: '$items.quantity' } } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { unitsSold: -1 } },
      { $limit: 5 },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
    Product.find({ quantity: { $lte: 5 } }).sort({ quantity: 1 }).limit(5).select('name quantity price'),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  statusAgg.forEach((s) => {
    byStatus[s._id] = s.count;
  });
  const totalOrders = Object.values(byStatus).reduce((a, b) => a + b, 0);

  // Fill every day of the last week, even days with no sales.
  const dailyMap = Object.fromEntries(dailyAgg.map((d) => [d._id, d]));
  const salesLast7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, revenue: dailyMap[key]?.revenue || 0, orders: dailyMap[key]?.orders || 0 };
  });

  const revenue = revenueAgg[0] || { revenue: 0, orders: 0, items: 0 };

  res.json({
    counts: {
      totalUsers,
      activeUsers,
      totalProducts,
      totalCategories,
      outOfStock,
      totalOrders,
      pendingOrders: byStatus.Pending,
      completedOrders: byStatus.Delivered,
      cancelledOrders: byStatus.Cancelled,
    },
    ordersByStatus: byStatus,
    sales: {
      totalRevenue: revenue.revenue,
      itemsSold: revenue.items,
      averageOrderValue: revenue.orders ? revenue.revenue / revenue.orders : 0,
      last7Days: salesLast7Days,
    },
    topProducts,
    recentOrders,
    lowStock,
  });
});
