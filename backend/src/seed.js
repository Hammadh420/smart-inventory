/**
 * Seeds an admin account, a verified demo customer, categories and sample products.
 * Safe to run more than once: existing records are left alone.
 *   npm run seed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Product from './models/Product.js';

// Product photos live in frontend/public/images/products
const img = (file) => `/images/products/${file}.jpg`;

const CATALOG = {
  Electronics: {
    description: 'Gadgets, devices and accessories',
    products: [
      ['Wireless Mouse', 'Ergonomic 2.4 GHz wireless mouse with silent clicks and 12-month battery life.', 1499, 40, 'wireless-mouse'],
      ['Mechanical Keyboard', 'Compact 87-key mechanical keyboard with blue switches and white backlight.', 6999, 15, 'mechanical-keyboard'],
      ['USB-C Charger 65W', 'Fast GaN charger for laptops and phones with two USB-C ports.', 4499, 4, 'usb-c-charger'],
      ['Bluetooth Earbuds', 'True wireless earbuds with noise isolation and 24-hour charging case.', 3999, 25, 'bluetooth-earbuds'],
    ],
  },
  Stationery: {
    description: 'Office and school supplies',
    products: [
      ['A5 Notebook (Pack of 3)', 'Ruled 120-page notebooks with durable covers.', 699, 100, 'a5-notebook'],
      ['Gel Pens (Pack of 10)', 'Smooth 0.5 mm gel pens in assorted colours.', 450, 0, 'gel-pens'],
      ['Desk Organizer', 'Wooden desk organizer with 5 compartments.', 1899, 12, 'desk-organizer'],
    ],
  },
  'Home & Kitchen': {
    description: 'Everyday essentials for the home',
    products: [
      ['Stainless Steel Water Bottle', 'Insulated 750 ml bottle, keeps drinks cold for 24 hours.', 1599, 30, 'water-bottle'],
      ['Non-stick Frying Pan', '26 cm non-stick pan with heat-resistant handle.', 2999, 8, 'frying-pan'],
      ['LED Desk Lamp', 'Dimmable LED lamp with 3 colour temperatures and USB charging port.', 2499, 3, 'led-desk-lamp'],
    ],
  },
};

async function upsertUser({ name, email, password, role }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`- ${role} ${email} already exists (skipped)`);
    return existing;
  }
  const user = await User.create({ name, email, password, role, isVerified: true, isActive: true });
  console.log(`+ created ${role}: ${email} (password: see .env)`);
  return user;
}

async function run() {
  await connectDB();
  console.log('Connected. Seeding...');

  await upsertUser({
    name: process.env.ADMIN_NAME || 'Store Admin',
    email: process.env.ADMIN_EMAIL || 'admin@example.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'admin',
  });
  await upsertUser({
    name: 'Demo Customer',
    email: process.env.DEMO_USER_EMAIL || 'user@example.com',
    password: process.env.DEMO_USER_PASSWORD || 'User@123',
    role: 'user',
  });

  for (const [catName, { description, products }] of Object.entries(CATALOG)) {
    let category = await Category.findOne({ name: catName });
    if (!category) {
      category = await Category.create({ name: catName, description });
      console.log(`+ category: ${catName}`);
    }
    for (const [name, desc, price, quantity, file] of products) {
      const existing = await Product.findOne({ name });
      if (existing) {
        // Replace an old placeholder or drawing, but never an image the admin uploaded.
        const url = existing.image?.url || '';
        if (!url || url.startsWith('https://placehold.co/') || /^\/images\/products\/.*\.svg$/.test(url)) {
          existing.image = { url: img(file), publicId: '' };
          await existing.save();
          console.log(`  ~ image added: ${name}`);
        }
        continue;
      }
      await Product.create({
        name,
        description: desc,
        price,
        quantity,
        category: category._id,
        image: { url: img(file), publicId: '' },
      });
      console.log(`  + product: ${name}`);
    }
  }

  console.log('Done.');
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
