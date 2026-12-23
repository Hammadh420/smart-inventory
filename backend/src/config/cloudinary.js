import { v2 as cloudinary } from 'cloudinary';

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

let configured = false;
function ensureConfig() {
  if (!configured && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    configured = true;
  }
}

/**
 * Upload an in-memory file (from multer) and return { url, publicId }.
 * Without Cloudinary credentials (local testing only) the image is stored inline as a data URI.
 */
export async function uploadImage(file) {
  if (!file) return null;

  if (!isCloudinaryConfigured()) {
    console.warn('Cloudinary is not configured - storing image inline as a data URI (dev only).');
    return {
      url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      publicId: '',
    };
  }

  ensureConfig();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'smart-inventory/products', resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(file.buffer);
  });
}

export async function deleteImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  ensureConfig();
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary delete failed:', err.message);
  }
}
