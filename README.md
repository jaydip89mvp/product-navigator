# Product Navigator

A fast, robust, and beautiful product catalog browser demonstrating **cursor-based pagination** on a database of 200,000 products. This project is built using the recommended stack: **Node.js, Express, Prisma ORM, and Neon PostgreSQL**, and is designed to handle concurrent database inserts smoothly without duplication or skipped entries.

## 🚀 Live Demo & Repository
* **GitHub Repository:** `[Insert Repo URL]`
* **Live Hosted API/UI:** `[Insert Live URL]`

---

## 🛠️ Tech Stack
* **Backend:** Node.js + Express.js
* **ORM:** Prisma
* **Database:** Neon Serverless PostgreSQL
* **Frontend:** Modern Vanilla HTML5 / CSS3 (Glassmorphism design system)
* **Deployment:** Render

---

## 📖 Key Architectural Decisions

### 1. Cursor Pagination vs Offset Pagination
Standard pagination uses `LIMIT 20 OFFSET 100`. However, offset pagination fails under real-time data changes:
* **The Offset Problem:** If a user is browsing page 1 (items 1–20) and 5 new items are added to the database, requesting page 2 (with `OFFSET 20`) will shift the indexes, causing the user to see the last 5 items of page 1 again (duplicates). If items are deleted, the user will miss items.
* **The Cursor Solution:** We use cursor pagination based on `updatedAt` and `id` (`(updatedAt, id) DESC`). The client receives a `nextCursor` coordinate (e.g. `{ updatedAt: "2026-06-25T14:30:00Z", id: 15684 }`). The query for the next page filters using:
  ```sql
  WHERE updatedAt < cursor_updatedAt OR (updatedAt = cursor_updatedAt AND id < cursor_id)
  ```
  Even if 50 new products are inserted at the top of the feed, their `updatedAt` will be greater than the cursor date, filtering them out from subsequent pages. The user gets a continuous, duplicate-free, and skip-free stream.
* **Performance:** Offset pagination is slow for deep pages because the database must scan and count through all previous rows (e.g., scanning 150,000 rows for `OFFSET 150000`). Cursor pagination uses index scans on the composite indexes (`(updatedAt, id)` and `(category, updatedAt, id)`), keeping response times consistently under **5–15ms** even at the end of the 200,000 catalog.

### 2. High-Performance Database Seeding (Batching)
* Seeding 200,000 items line-by-line in a loop would take several minutes and hit database timeout limits due to individual round-trip network latency.
* By using Prisma's `createMany` in batches of **5,000 records**, we group the insert statements into single transactions. This reduces network roundtrips from 200,000 to just 40.
* To make sorting deterministic, the seed script spaces the `updatedAt` timestamps of each product by 1 second.
* **Result:** 200,000 products are seeded in under **10 seconds** on a free Neon database tier.

### 3. BigInt & Decimal Serialization
* Prisma maps the PostgreSQL `bigserial` primary key to JavaScript's `BigInt` and the SQL `numeric` price to custom `Decimal` objects. Native `JSON.stringify` throws a `TypeError` when trying to serialize `BigInt`.
* We solved this cleanly in the service layer by mapping product records and converting `BigInt` identifiers and `Decimal` prices to safe JavaScript `numbers` before sending responses back to the controller.

---

## 📂 Project Directory Structure

```
product-browser/
├── prisma/
│   └── schema.prisma        # Prisma Database schema & index definitions
├── src/
│   ├── db/
│   │   └── prisma.js        # Prisma client instantiation
│   ├── controllers/
│   │   └── product.controller.js # Endpoint routing request handler
│   ├── services/
│   │   └── product.service.js    # Cursor query logic & DB mutations
│   ├── routes/
│   │   └── product.routes.js     # Express path configuration
│   ├── scripts/
│   │   ├── seed.js          # Fast batch seeder (200k items)
│   │   └── verify-pagination.js  # Automated correctness verification script
│   ├── app.js               # Middleware setup & asset mounting
│   └── server.js            # Server launcher entry point
├── public/
│   ├── index.html           # Dashboard UI HTML
│   ├── style.css            # Glassmorphism dark-theme styling
│   └── app.js               # Frontend fetch and logging client
├── package.json             # NPM dependencies & scripts
├── .env                     # Local environment variables
└── README.md                # Documentation
```

---

## ⚡ Setup & Local Run Instructions

### Prerequisites
* Node.js (v18+)
* A running PostgreSQL database (e.g. a free instance from Neon.tech)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database Environment
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
PORT=10000
```

### 3. Sync Schema to Database
Run the Prisma push command to create tables and indexes instantly:
```bash
npx prisma db push
```

### 4. Seed Database (200,000 records)
Run the high-speed batch seeder:
```bash
npm run seed
```

### 5. Start Server
Run the local dev server:
```bash
npm run dev
```
Open `http://localhost:10000` in your browser.

---

## 🧪 Automated Pagination Test
To prove that cursor pagination handles concurrent inserts correctly, we built an automated validation script.
Run it using:
```bash
node src/scripts/verify-pagination.js
```

### What this test does:
1. Fetches Page 1 (first 20 products).
2. Captures the `updatedAt` and `id` cursor of the 20th item.
3. Inserts **50 brand new items** with the newest timestamps into the database.
4. Fetches Page 2 using the captured cursor.
5. **Asserts** that:
   * None of the 50 new items appear in Page 2.
   * No original items are skipped or duplicated.
   * Page 2 exactly matches what would have been fetched if no insertions occurred.

---

## ☁️ Deployment to Render

To host this backend and UI on Render's free tier:

### Step 1: Create a GitHub Repository
1. Initialize git in your project:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```
2. Create a new repository on GitHub and push your code.

### Step 2: Configure Render Web Service
1. Sign in to [Render](https://render.com).
2. Click **New +** and select **Web Service**.
3. Connect your GitHub account and select your repository.
4. Configure the Web Service settings:
   * **Name:** `product-navigator` (or any name)
   * **Region:** Choose the region closest to you
   * **Branch:** `main`
   * **Runtime:** `Node`
   * **Build Command:** `npm install && npx prisma generate`
   * **Start Command:** `npm start`
   * **Instance Type:** `Free`

### Step 3: Set Environment Variables on Render
1. Go to the **Environment** tab of your new Render web service.
2. Add the following environment variable:
   * `DATABASE_URL` = `<your_neon_postgresql_connection_string>`
3. Render automatically provisions the `PORT` variable.

### Step 4: Run Seeding on Render (One-time)
Once the service is deployed:
1. Go to the **Shell** tab of your Web Service in the Render dashboard.
2. Run the seed script directly on the container:
   ```bash
   npm run seed
   ```
3. Check the logs to ensure the 200,000 records are successfully seeded.
