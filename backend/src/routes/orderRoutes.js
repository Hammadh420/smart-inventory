import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect);

// Customer
router.post('/', createOrder);
router.get('/my', getMyOrders);
router.patch('/:id/cancel', cancelMyOrder);

// Admin
router.get('/', adminOnly, getAllOrders);
router.patch('/:id/status', adminOnly, updateOrderStatus);

// Owner or admin
router.get('/:id', getOrderById);

export default router;
