import multer from 'multer';
import { ApiError } from '../utils/helpers.js';

// Memory storage: files go straight to Cloudinary (Vercel has no persistent disk).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, 'Only JPG, PNG, WEBP or GIF images are allowed'));
  },
});

export default upload;
