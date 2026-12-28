# DBS E-commerce

DBS is a static HTML, CSS, and JavaScript storefront backed by an Express API and MongoDB. The backend serves the storefront and provides product, account, order, and customer-enquiry endpoints.

## Features

- Product catalog loaded from MongoDB through the product API.
- Home page featured products, product search and filters, product detail pages, and add-to-cart actions.
- Browser-persisted cart with quantity controls and checkout.
- Account registration and login with bcrypt password hashing and JWT access tokens.
- Cash-on-delivery, UPI and Bank Account order creation through a secure payment gateway. The backend looks up current product prices, creates gateway orders, and verifies payment signatures.
- Protected administrator dashboard for managing products and photos, reviewing orders, and updating their fulfillment status.
- Product enquiry form saved to MongoDB.
- Express serves the frontend and API on the same origin when run locally.

The cart is stored in browser local storage. Accounts, products, orders, and enquiries are stored in MongoDB.

## Requirements

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas cluster and connection string

## Local setup

### 1. Configure environment variables

In PowerShell, from the project root:

```powershell
Set-Location backend
Copy-Item .env.example .env
```

Only copy the example on first setup; keep your actual `.env` private. Edit `backend/.env` and set:

| Variable                  | Purpose                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `PORT`                    | Backend port. Defaults to `5000`.                                                      |
| `MONGODB_URI`             | MongoDB connection string. The example uses `mongodb://127.0.0.1:27017/dbs_ecommerce`. |
| `JWT_SECRET`              | Random secret of at least 32 characters used to sign access tokens.                    |
| `CORS_ORIGINS`            | Optional comma-separated frontend origins when the frontend is served separately.      |
| `RAZORPAY_KEY_ID`         | Razorpay API key ID. Use a test key for local testing.                                 |
| `RAZORPAY_KEY_SECRET`     | Razorpay API secret; keep it only in the backend environment.                          |
| `RAZORPAY_WEBHOOK_SECRET` | Secret configured for the Razorpay webhook endpoint.                                   |
| `ADMIN_EMAILS`            | Comma-separated addresses of existing accounts allowed to use the admin dashboard.     |

Generate a secret with Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value into `JWT_SECRET`. Do not commit `.env` or share its contents. The root `.gitignore` excludes `backend/.env`.

For MongoDB Atlas, use the connection string provided by Atlas and ensure your IP address and database user are configured there.

### 2. Install, seed, and run

From `backend/`:

```powershell
npm install
npm run seed:products
npm start
```

Open [http://localhost:5000](http://localhost:5000). The API health endpoint is [http://localhost:5000/api/health](http://localhost:5000/api/health).

The seed command inserts or updates the 13 sample products in `backend/data/products.js`. It is safe to run again. Product endpoints return an empty list until products have been seeded or otherwise added to MongoDB.

### Development and tests

```powershell
npm run dev
npm test
npm audit --omit=dev
```

The API tests use mocked model methods, so they do not need a running MongoDB instance. To verify actual persistence, configure a valid `MONGODB_URI`, start the backend, and test against your own database.

## Serving the frontend separately

The simplest local setup is to let Express serve the frontend at `http://localhost:5000`. The browser then uses the same origin for API requests.

If you use a separate frontend server, set `window.DBS_API_URL` **before** loading `js/app.js` and/or `js/login.js`:

```html
<script>
  window.DBS_API_URL = "http://localhost:5000/api";
</script>
<script src="js/app.js"></script>
```

Add the frontend origin to `CORS_ORIGINS` in `backend/.env`. The example allows `http://localhost:5500` and `http://127.0.0.1:5500`.

## API reference

All API responses are JSON. Error responses use this shape:

```json
{
  "success": false,
  "message": "Description of the error"
}
```

### Health

`GET /api/health`

Returns `200` when MongoDB is connected and `503` when it is disconnected.

```json
{
  "success": true,
  "database": "connected"
}
```

### Products

`GET /api/products`

Returns the catalog sorted by product ID. Optional query parameters:

| Parameter  | Accepted values                | Description                                                          |
| ---------- | ------------------------------ | -------------------------------------------------------------------- |
| `brand`    | `Livfast`, `Exide`             | Filter by brand.                                                     |
| `category` | `Battery`, `Inverter`, `Solar` | Filter by category.                                                  |
| `q`        | Any text                       | Case-insensitive search across brand, model, category, type, and tag. |

Example:

```text
GET /api/products?brand=Livfast&category=Battery&q=solar
```

Example response:

```json
{
  "success": true,
  "count": 1,
  "products": [
    {
      "id": 3,
      "brand": "Livfast",
      "model": "Livfast Solar Battery",
      "category": "Battery",
      "type": "Solar Battery",
      "price": 16800,
      "tag": "Solar ready",
      "visual": "battery",
      "ah": 180,
      "warranty": "48 Months",
      "containerType": "Tall Tubular"
    }
  ]
}
```

`GET /api/products/:id` returns one product in a `product` property. It returns `400` for an invalid ID and `404` when the product does not exist.

The storefront fetches the catalog for featured and listing pages, then applies the visible search and filter controls. Product detail pages request the selected product by ID. The public catalog API is read-only. Administrators can create, edit, and delete products through `/admin.html`.

### Authentication

`POST /api/auth/register`

Request:

```json
{
  "name": "Customer Name",
  "email": "customer@example.com",
  "phone": "9876543210",
  "password": "at-least-6-characters"
}
```

Creates an account and returns a JWT and safe public user details. The password is hashed before it is stored. Email and phone must be unique; phone is stored as digits only. Duplicate accounts return `409`.

`POST /api/auth/login`

Request:

```json
{
  "identifier": "customer@example.com",
  "password": "at-least-6-characters"
}
```

`identifier` may be an email address or phone number. On success, the response contains `token` and `user`.

`GET /api/auth/me`

Returns the current user. Requires an access token:

```text
Authorization: Bearer <token>
```

Tokens expire after seven days. The browser stores the token in local storage and the storefront's Log out action clears it.

### Orders

`POST /api/orders`

Places a cash-on-delivery, UPI or Bank Account order. The cart must contain between 1 and 50 line items; each item needs an integer `id` and `quantity` from 1 to 99. Customer name, phone, address, city, state, and PIN code are required. Email is optional but must be valid if supplied.

Request:

```json
{
  "customer": {
    "name": "Customer Name",
    "phone": "9876543210",
    "email": "customer@example.com",
    "address": "10 Main Street",
    "city": "Pune",
    "state": "Maharashtra",
    "pincode": "411001"
  },
  "products": [{ "id": 1, "quantity": 2 }],
  "paymentMethod": "UPI"
}
```

The backend looks up product models and prices in MongoDB; client-supplied prices are ignored. For UPI or Bank Account, the response includes the gateway order details and public key ID needed to open Checkout. The browser opens a UPI-only checkout for UPI payments, or a Net Banking-only checkout for Bank Account payments. The browser submits the payment response to `POST /api/orders/:orderId/verify-payment`; the backend verifies the HMAC signature and confirms captured amount/currency before marking the payment paid. The secret key is never sent to the browser. Unknown product IDs and unsupported payment methods are rejected. Set both payment gateway keys to enable online payment; Cash on Delivery remains available without them.

`POST /api/orders/:orderId/verify-payment` accepts Razorpay's `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. A valid signature plus a captured payment matching the server-side order updates payment to `Paid` and the order to `Processing`. Razorpay's signed `payment.captured` and `payment.failed` webhooks are accepted at `POST /api/payments/razorpay/webhook`.

`GET /api/orders`

Requires a Bearer token and returns orders whose customer email matches the signed-in user's email. Orders submitted without an email are not associated with an account.

### Admin dashboard

Sign in through the existing account page using an account whose email is listed in `ADMIN_EMAILS`. Open `/admin.html` to manage products and photos or review the latest 200 orders and update their status. For each product, enter the original price and discount percentage; the dashboard calculates the discounted selling price and displays the percentage.

- `GET /api/admin/orders` requires a Bearer token and an allowlisted email.
- `PATCH /api/admin/orders/:orderId` requires a JSON body such as `{ "status": "Shipped" }`. Allowed values are `Pending`, `Processing`, `Shipped`, `Delivered`, and `Cancelled`.
- `GET /api/admin/products` lists products for the admin dashboard.
- `POST /api/admin/products` accepts multipart product fields and an optional `photo` file.
- `PATCH /api/admin/products/:id` updates product fields and can replace its photo.
- `DELETE /api/admin/products/:id` deletes the product and its uploaded photo.

Photo uploads are limited to 5 MB and JPEG, PNG, WebP, or GIF files. Uploaded images are stored in `frontend/uploads` and displayed by the storefront.

The backend enforces the email allowlist on every admin API request; hiding the dashboard in the browser is not the security boundary. Do not list a public or customer-facing email as an administrator.

### Enquiries

`POST /api/inquiries`

Saves a product enquiry. `name` and `phone` are required; `interest` must be `Battery`, `Inverter`, or `Solar`; `message` is optional.

Request:

```json
{
  "name": "Customer Name",
  "phone": "9876543210",
  "interest": "Solar",
  "message": "Please contact me about solar panels."
}
```

## Project structure

```text
frontend/
  assets/
    login.css
    style.css
  js/
    admin.js
    app.js
    login.js
  admin.html
  index.html
  products.html
  product-details.html
  cart.html
  checkout.html
  login.html
  register.html
  about.html
  contact.html
backend/
  config/db.js
  controllers/
  data/products.js
  middleware/
  models/
  routes/
  services/razorpay.js
  scripts/seedProducts.js
  test/api.test.js
  app.js
  server.js
  .env.example
```

## Render deployment

The root `render.yaml` defines one Node web service that serves both the API and static storefront. Create a MongoDB Atlas database, connect the Render service to your repository using the Blueprint, and enter the secret environment values in Render's dashboard (`MONGODB_URI`, `JWT_SECRET`, Razorpay keys and webhook secret, and `ADMIN_EMAILS`). Do not commit production secrets. Enable Razorpay payment auto-capture. Use live Razorpay keys only after completing Razorpay's production account verification and configuring the production domain in Razorpay.

After deployment, seed products once using the Render Shell command `npm run seed:products` from the backend service root. Configure a Razorpay webhook targeting `https://<your-render-service>.onrender.com/api/payments/razorpay/webhook`, subscribe to `payment.captured` and `payment.failed`, then save its webhook secret as `RAZORPAY_WEBHOOK_SECRET` in Render. Verify `/api/health`, a test checkout using Razorpay test credentials, admin access with an allowlisted account, and a rejected admin request from a non-admin account before switching to live payments.

## Current scope

- Product catalog management is not included in the admin dashboard; product API remains read-only.
- Render deployment configuration is provided, but account provisioning, secrets, database creation, and the actual deployment must be completed in your hosting accounts.
- Cart contents are kept in the current browser and are not synchronized across devices.
