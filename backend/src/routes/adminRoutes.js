import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { getUsers, getUserById, setUserStatus, deleteUser } from '../controllers/userController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect, adminOnly);

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.patch('/users/:id/status', setUserStatus);
router.delete('/users/:id', deleteUser);

export default router;
