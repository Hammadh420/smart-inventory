# Smart Inventory & Order Management System

A full-stack **MERN** web application where administrators manage products, categories, inventory, orders and users, and customers register, verify their email, browse products, use a shopping cart, place orders and track them. Every key event sends an email through **Nodemailer (SMTP)**.

- **Live app:** `https://<your-frontend>.vercel.app`  ← replace after deploying
- **API:** `https://<your-backend>.vercel.app/api/health`  ← replace after deploying

---

## Features

### Admin Panel (`/admin`)
| Module | What it does |
|---|---|
| **Dashboard** | Total users, products, categories and orders; pending / completed / cancelled counts; total revenue, items sold, average order value; 7-day sales chart; orders-by-status chart; top-selling products; low-stock alerts; recent orders |
| **Products (CRUD)** | Add, view, edit and delete products (name, description, price, quantity, category, image). Search by name; filter by category and stock level (in / low / out); sort; pagination |
| **Categories (CRUD)** | Create, view, edit and delete categories, with product counts. Categories still used by products can't be deleted |
| **Orders** | View all orders with customer info; filter by status; search by order code, customer name or email; order detail page; update status (Pending → Processing → Shipped → Delivered / Cancelled) with an optional note; full status history |
| **Users** | View all users with order counts; search and filter; user detail page with order history and total spent; activate / deactivate; delete |

### User Panel
| Module | What it does |
|---|---|
| **Registration** | Sign up with name, email and password → verification email → click link to verify |
| **Login** | Email + password login (JWT); unverified users can resend the verification email; secure logout |
| **Forgot / reset password** | Reset link by email (expires in 1 hour) + "password changed" notification |
| **Product browsing** | Product grid, search by name, filter by category, sort, product detail page |
| **Cart & orders** | Add to cart, increase/decrease quantity, remove items, checkout with shipping address, order confirmation email |
| **Order history** | List of past orders with status filter, order detail page with progress tracker and history; cancel while still *Pending* |
| **Profile** | View info; update name, phone and address; change password |
| **Dashboard** | Order counts, total spent and recent orders |

### Emails (Nodemailer / SMTP)
| Event | Email sent |
|---|---|
| User signup | Account verification link |
| Email verification | Verification successful confirmation |
| Forgot password | Password reset link |
| Password reset / change | Password changed notification |
| Order placement | Order confirmation with items, total and address |
| Order status update | Status update (Processing, Shipped, Delivered, Cancelled) with the admin's note |

### Other details
- Passwords hashed with **bcrypt.js**; verification and reset tokens are random and stored only as SHA-256 hashes
- **Role-based access**: admin-only API routes and pages
- Stock is checked and reserved **atomically** when an order is placed, so stock can't go negative; cancelled orders return stock to inventory
- Order totals are calculated on the server from database prices, not trusted from the browser
- Product images uploaded with **Multer** (in memory) to **Cloudinary**
- Responsive UI (mobile menu, responsive tables and layouts)

---

## Tech Stack

| Technology | Purpose |
|---|---|
| MongoDB (Atlas) + Mongoose | Database for users, products, categories and orders |
| Express.js + Node.js | REST API |
| React 18 + Vite + React Router | Frontend |
| Axios | API calls from the frontend |
| JWT (jsonwebtoken) | Authentication |
| bcrypt.js | Password hashing |
| Nodemailer | SMTP emails |
| Multer + Cloudinary | Product image uploads |
| react-hot-toast | Notifications |
| Vercel | Hosting for both frontend and backend |

---

## Project Structure

```
smart-inventory/
├── backend/
│   ├── api/index.js            # Vercel serverless entry
│   ├── server.js               # Local dev entry (app.listen)
│   ├── vercel.json
│   ├── .env.example
│   └── src/
│       ├── app.js              # Express app, CORS, routes
│       ├── seed.js             # Creates admin, demo user, sample data
│       ├── config/             # db.js, cloudinary.js
│       ├── models/             # User, Product, Category, Order
│       ├── controllers/        # auth, user, product, category, order, dashboard
│       ├── routes/             # auth, users, products, categories, orders, admin
│       ├── middleware/         # auth (protect/adminOnly), upload (multer), error
│       └── utils/              # sendEmail, emailTemplates, helpers
└── frontend/
    ├── vercel.json             # SPA rewrites
    ├── .env.example
    └── src/
        ├── api/client.js       # Axios instance + JWT interceptor
        ├── context/            # AuthContext, CartContext
        ├── components/         # Navbar, route guards, AdminLayout, cards…
        └── pages/
            ├── auth/           # Login, Register, VerifyEmail, Forgot/Reset password
            ├── user/           # Dashboard, Cart, Checkout, Orders, Profile
            └── admin/          # Dashboard, Products, Categories, Orders, Users
```

---

## Running Locally

### Prerequisites
- Node.js 18 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- An SMTP account (see **SMTP setup** below)
- A free [Cloudinary](https://cloudinary.com) account (optional locally; without it, images are stored inline for testing only)

### 1. Clone
```bash
git clone https://github.com/<your-username>/smart-inventory.git
cd smart-inventory
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run seed              # creates the admin, demo user, categories and sample products
npm run dev               # http://localhost:5000
```

### 3. Frontend (new terminal)
```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

### Environment variables

**backend/.env**
| Variable | Example | Notes |
|---|---|---|
| `MONGO_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/smart-inventory` | From Atlas → Connect → Drivers |
| `JWT_SECRET` | long random string | e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` | |
| `CLIENT_URL` | `http://localhost:5173` | Frontend URL: used in email links and for CORS. Comma-separate several |
| `SMTP_HOST` / `SMTP_PORT` | `smtp.gmail.com` / `465` | |
| `SMTP_USER` / `SMTP_PASS` | your email / app password | |
| `EMAIL_FROM` | `"Smart Inventory <you@gmail.com>"` | |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | | From the Cloudinary dashboard |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@123` | Used by `npm run seed` |
| `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` | `user@example.com` / `User@123` | Used by `npm run seed` |

**frontend/.env**
| Variable | Example |
|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` |
| `VITE_CURRENCY` | `PKR` (or `USD`, …) |

### SMTP setup (Gmail)
1. Turn on **2-Step Verification** for your Google account.
2. Go to **Google Account → Security → App passwords** and create one (name it "Smart Inventory").
3. Use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<your gmail>`, `SMTP_PASS=<16-character app password without spaces>`.

Other providers (Brevo, Mailtrap, Outlook) work the same way: just change host, port, user and password.

---

## Deploying to Vercel

The backend and frontend are deployed as **two separate Vercel projects** from the same GitHub repository.

### 1. MongoDB Atlas
- **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)**. Vercel has no fixed IP, so this is required.
- Run `npm run seed` locally once (with the Atlas `MONGO_URI`) to create the admin and sample data.

### 2. Backend project
1. Vercel → **Add New → Project** → import the repo.
2. **Root Directory:** `backend`. Framework preset: **Other**.
3. Add all variables from `backend/.env` under **Environment Variables**. Set `NODE_ENV=production` and `CLIENT_URL` to your frontend URL (you can update it after step 3).
4. Deploy, then open `https://<backend>.vercel.app/api/health`. It should return `{"status":"ok"}`.

### 3. Frontend project
1. Vercel → **Add New → Project** → import the same repo again.
2. **Root Directory:** `frontend`. Framework preset: **Vite**.
3. Environment variable: `VITE_API_URL=https://<backend>.vercel.app/api`.
4. Deploy.

### 4. Connect them
- In the **backend** project, set `CLIENT_URL=https://<frontend>.vercel.app` (no trailing slash), then **Redeploy**. Email links and CORS depend on it.

### Post-deployment test checklist
- [ ] Sign up with a real email → verification email arrives → link opens the frontend and verifies
- [ ] "Verification successful" email arrives
- [ ] Login / logout works; unverified login shows the resend option
- [ ] Forgot password → reset email → reset works → "password changed" email arrives
- [ ] Browse, search, filter by category, product detail
- [ ] Add to cart, change quantities, checkout → order confirmation email
- [ ] Admin login → dashboard numbers update
- [ ] Admin: create/edit/delete category and product (with image upload)
- [ ] Admin: change an order's status → customer receives the status email
- [ ] Admin: deactivate a user → that user can no longer log in; reactivate; delete

---

## Test Credentials

| Panel | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123` |
| User | `user@example.com` | `User@123` |

*(Change these to the values you set in `.env` before running the seed.)*

---

## API Reference

Base URL: `/api`. 🔒 = requires `Authorization: Bearer <token>`. 👑 = admin only.

**Auth**
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register and send the verification email |
| GET | `/auth/verify-email/:token` | Verify email |
| POST | `/auth/resend-verification` | Resend the verification email |
| POST | `/auth/login` | Log in, returns JWT |
| POST | `/auth/logout` | Log out |
| POST | `/auth/forgot-password` | Send the reset link |
| POST | `/auth/reset-password/:token` | Set a new password |
| GET | `/auth/me` 🔒 | Current user |

**Users**
| Method | Endpoint | Description |
|---|---|---|
| PUT | `/users/profile` 🔒 | Update name, phone, address |
| PUT | `/users/change-password` 🔒 | Change password |

**Products / Categories**
| Method | Endpoint | Description |
|---|---|---|
| GET | `/products?search=&category=&stock=&sort=&page=&limit=` | List / search / filter |
| GET | `/products/:id` | Product details |
| POST / PUT / DELETE | `/products`, `/products/:id` 🔒👑 | Create (multipart with `image`), update, delete |
| GET | `/categories` | List with product counts |
| POST / PUT / DELETE | `/categories`, `/categories/:id` 🔒👑 | Create, update, delete |

**Orders**
| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` 🔒 | Place an order `{ items:[{product, quantity}], shippingAddress }` |
| GET | `/orders/my` 🔒 | My orders |
| GET | `/orders/:id` 🔒 | Order detail (owner or admin) |
| PATCH | `/orders/:id/cancel` 🔒 | Cancel own pending order |
| GET | `/orders?status=&search=&page=` 🔒👑 | All orders |
| PATCH | `/orders/:id/status` 🔒👑 | Update status `{ status, note }` |

**Admin**
| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/dashboard` 🔒👑 | Dashboard statistics |
| GET | `/admin/users` 🔒👑 | All users |
| GET | `/admin/users/:id` 🔒👑 | User details + orders |
| PATCH | `/admin/users/:id/status` 🔒👑 | Activate / deactivate `{ isActive }` |
| DELETE | `/admin/users/:id` 🔒👑 | Delete user |

---

## Troubleshooting
| Problem | Fix |
|---|---|
| `Database connection failed` (503) | Check `MONGO_URI`; in Atlas allow `0.0.0.0/0` under Network Access |
| CORS error in the browser | Set backend `CLIENT_URL` to the exact frontend URL (no trailing slash) and redeploy |
| Emails not arriving | Check spam; for Gmail use an **App Password**, not your normal password; check Vercel function logs |
| Email links point to localhost | Backend `CLIENT_URL` still has the local value; update it and redeploy |
| Refreshing a page gives 404 on Vercel | Make sure `frontend/vercel.json` is committed |
| Image upload fails in production | Add the three `CLOUDINARY_*` variables to the backend project |

---

## Author
**Your Name**: [GitHub](https://github.com/<your-username>)
