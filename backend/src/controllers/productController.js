import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError, asyncHandler, escapeRegex } from '../utils/helpers.js';
import { uploadImage, deleteImage } from '../config/cloudinary.js';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
  stock_asc: { quantity: 1 },
};

// GET /api/products?search=&category=&stock=in|low|out&minPrice=&maxPrice=&sort=&page=&limit=
export const getProducts = asyncHandler(async (req, res) => {
  const { search, category, stock, minPrice, maxPrice, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);

  const filter = {};
  if (search) filter.name = new RegExp(escapeRegex(search.trim()), 'i');
  if (category) {
    if (!mongoose.isValidObjectId(category)) throw new ApiError(400, 'Invalid category');
    filter.category = category;
  }
  if (stock === 'in') filter.quantity = { $gt: 0 };
  if (stock === 'out') filter.quantity = 0;
  if (stock === 'low') filter.quantity = { $gt: 0, $lte: 5 };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ products, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

// GET /api/products/:id
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name description');
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
});

const parseFields = (body) => {
  const data = {};
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.description !== undefined) data.description = String(body.description).trim();
  if (body.price !== undefined && body.price !== '') data.price = Number(body.price);
  if (body.quantity !== undefined && body.quantity !== '') data.quantity = parseInt(body.quantity, 10);
  if (body.category !== undefined) data.category = body.category;

  if (data.price !== undefined && (Number.isNaN(data.price) || data.price < 0)) {
    throw new ApiError(400, 'Price must be a positive number');
  }
  if (data.quantity !== undefined && (Number.isNaN(data.quantity) || data.quantity < 0)) {
    throw new ApiError(400, 'Quantity must be a whole number of 0 or more');
  }
  return data;
};

const ensureCategory = async (id) => {
  if (!mongoose.isValidObjectId(id) || !(await Category.exists({ _id: id }))) {
    throw new ApiError(400, 'Please choose a valid category');
  }
};

// POST /api/products (admin, multipart/form-data with optional "image")
export const createProduct = asyncHandler(async (req, res) => {
  const data = parseFields(req.body);
  const missing = ['name', 'description', 'price', 'quantity', 'category'].filter(
    (f) => data[f] === undefined || data[f] === ''
  );
  if (missing.length) throw new ApiError(400, `Missing required fields: ${missing.join(', ')}`);
  await ensureCategory(data.category);

  if (req.file) data.image = await uploadImage(req.file);

  const product = await Product.create(data);
  await product.populate('category', 'name');
  res.status(201).json({ message: 'Product created', product });
});

// PUT /api/products/:id (admin)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const data = parseFields(req.body);
  if (data.category) await ensureCategory(data.category);

  if (req.file) {
    const oldPublicId = product.image?.publicId;
    data.image = await uploadImage(req.file);
    await deleteImage(oldPublicId);
  } else if (req.body.removeImage === 'true') {
    await deleteImage(product.image?.publicId);
    data.image = { url: '', publicId: '' };
  }

  Object.assign(product, data);
  await product.save();
  await product.populate('category', 'name');
  res.json({ message: 'Product updated', product });
});

// DELETE /api/products/:id (admin)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  await deleteImage(product.image?.publicId);
  await product.deleteOne();
  res.json({ message: 'Product deleted' });
});
