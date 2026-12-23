import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

// GET /api/categories  (public, includes product counts)
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({
    categories: categories.map(({ __v, ...c }) => ({ ...c, productCount: map[String(c._id)] || 0 })),
  });
});

// GET /api/categories/:id
export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ category });
});

// POST /api/categories (admin)
export const createCategory = asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) throw new ApiError(400, 'Category name is required');

  const exists = await Category.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
  if (exists) throw new ApiError(400, 'A category with this name already exists');

  const category = await Category.create({ name, description: req.body.description || '' });
  res.status(201).json({ message: 'Category created', category });
});

// PUT /api/categories/:id (admin)
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw new ApiError(400, 'Category name is required');
    category.name = name;
  }
  if (req.body.description !== undefined) category.description = req.body.description;

  await category.save();
  res.json({ message: 'Category updated', category });
});

// DELETE /api/categories/:id (admin)
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  const inUse = await Product.countDocuments({ category: category._id });
  if (inUse > 0) {
    throw new ApiError(400, `Cannot delete: ${inUse} product(s) still use this category. Move or delete them first.`);
  }

  await category.deleteOne();
  res.json({ message: 'Category deleted' });
});
