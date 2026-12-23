import { Router } from 'express';
import { updateProfile, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);

export default router;
