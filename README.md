# StudentHub — Student Management System

A clean, responsive full-stack **Student Management System** built with **Node.js**, **Express.js**, **MongoDB Atlas (Mongoose)**, and **HTML5 / CSS3 / Vanilla JavaScript**. Designed for clarity, maintainability, and easy explanation during technical interviews.

**Author:** Rama Krishna Thiriveedhi

---

## Project Overview

StudentHub lets users create, view, edit, delete, search, filter, sort, and paginate student academic records stored in a MongoDB Atlas database (`student_management`). The Express server exposes a clean REST API and serves the static frontend from the same origin, avoiding unnecessary complexity or frontend frameworks.

---

## Features

- **Full CRUD Operations:** Add new students, view records, update existing records, and delete records with confirmation.
- **Dynamic Dashboard Summary:** Automatically calculates **Total Students**, **Total Departments**, and **Academic Years** from live MongoDB records.
- **Debounced Search:** Case-insensitive search across student name, roll number, and email with a 300 ms debounce.
- **Combined Filtering & Sorting:** Filter by department (`CSE`, `ECE`, `EEE`, `IT`, `Mechanical`, `Civil`) and academic year (`1`–`4`), and sort by recently added, name, roll number, or CGPA.
- **Server-Side Pagination:** Uses Mongoose `skip()` and `limit()` (10 records per page) with total record and page counts.
- **Validation & Duplicate Protection:** Client-side and Mongoose schema validation plus unique `rollNo` database indexing (`409 Conflict` handling).
- **Responsive Design & Safe DOM Rendering:** Clean dark-green and white administration UI with horizontally scrollable tables on mobile and XSS-safe DOM manipulation via `textContent`.
- **Optional Read-Only Demo Flag:** Supports `READ_ONLY_DEMO=true` to lock write routes on public hosting if desired (defaults to `false` so full CRUD works everywhere).

---

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Fetch API
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **Tools:** `dotenv`, `nodemon`, `npm`, Git & GitHub

---

## Application Screenshots

> No browser screenshots have been captured yet. Start the app locally at `http://localhost:3000` and capture desktop and mobile screenshots before adding image links here.

---

## Project Folder Structure

```text
student-management-system/
├── config/
│   └── db.js                    # MongoDB Atlas connection (student_management DB)
├── controllers/
│   └── studentController.js     # CRUD, search, filter, sort, pagination, stats, health
├── middleware/
│   └── errorHandler.js          # Centralized 400/404/409/500 JSON error responses & read-only guard
├── models/
│   └── Student.js               # Mongoose Student schema, validation, unique rollNo index
├── public/
│   ├── index.html               # Semantic HTML5 layout, summary cards, table, modals
│   ├── style.css                # Responsive styling (dark green, white, light grey)
│   └── script.js                # Fetch API client, 300 ms search debounce, DOM rendering
├── routes/
│   └── studentRoutes.js         # REST endpoints under /api
├── scripts/
│   └── seed.js                  # Idempotent 20-record fictional seed script
├── .env.example                 # Template environment variables
├── .gitignore                   # Excludes .env and node_modules
├── package.json                 # Project scripts and dependencies
├── package-lock.json
├── server.js                    # Express server entry point
└── README.md
```

---

## Installation & Setup

1. **Navigate to the project folder:**
   ```bash
   cd "path/to/your/project"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```
   *(On Windows PowerShell, if script execution policy blocks `npm`, run `npm.cmd install`.)*

---

## MongoDB Atlas & Environment Variable Configuration

1. Create a MongoDB Atlas cluster and database user with read/write access.
2. Allow network access from your IP address (or `0.0.0.0/0` if deploying on Render).
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Update `.env` with your MongoDB Atlas connection string:
   ```env
   PORT=3000
   MONGODB_URI=your_mongodb_connection_string
   READ_ONLY_DEMO=false
   ```

- StudentHub connects specifically to the `student_management` database via `mongoose.connect(uri, { dbName: 'student_management' })`, leaving unrelated databases untouched.
- Never commit `.env` to GitHub (`.gitignore` excludes it automatically).

---

## Seeding Sample Data

Populate 20 realistic fictional student records (`@example.com` emails across all 6 departments and years 1–4):

```bash
npm run seed
```

- Safe to run multiple times: checks existing `rollNo` values and inserts only missing sample records.
- Never deletes existing records and never runs automatically when the server starts.

---

## Running Locally

- **Development mode (auto-reloads with Nodemon):**
  ```bash
  npm run dev
  ```
- **Production mode:**
  ```bash
  npm start
  ```

Open `http://localhost:3000` in your browser once the terminal prints:
```text
MongoDB connected successfully (database: student_management)
StudentHub server running at http://localhost:3000
```

---

## REST API Documentation

Base URL: `/api`

| Method | Endpoint | Purpose | Success Code |
|---|---|---|---|
| `POST` | `/api/students` | Create a new student | `201` |
| `GET` | `/api/students` | List students (search, filter, sort, paginate) | `200` |
| `GET` | `/api/students/:id` | Get a single student by ID | `200` |
| `PUT` | `/api/students/:id` | Update a student by ID | `200` |
| `DELETE` | `/api/students/:id` | Delete a student by ID | `200` |
| `GET` | `/api/stats` | Get dynamic dashboard counts | `200` |
| `GET` | `/api/health` | Check server & database connection status | `200` |

### Query Parameters for `GET /api/students`

```text
/api/students?search=ram&branch=CSE&year=4&page=1&limit=10&sort=name
```

- `search`: Case-insensitive match on `name`, `rollNo`, or `email`.
- `branch`: `CSE`, `ECE`, `EEE`, `IT`, `Mechanical`, or `Civil`.
- `year`: `1`, `2`, `3`, or `4`.
- `sort`: `recent` (default), `name`, `name_desc`, `rollNo`, `cgpa`, or `cgpa_asc`.
- `page`: Page number (default `1`).
- `limit`: Records per page (default `10`, max `50`).

### HTTP Status Codes

- `200` — Successful request
- `201` — Student created
- `400` — Invalid input, invalid query filter, or malformed student ID
- `403` — Write blocked when `READ_ONLY_DEMO=true`
- `404` — Student or endpoint not found
- `409` — Duplicate roll number
- `500` — Internal server error

---

## Deployment Instructions (Render)

**Note:** GitHub Pages alone **cannot** host this application because GitHub Pages only serves static HTML/CSS/JS files and cannot run a Node.js/Express server or connect securely to MongoDB Atlas using server-side environment variables.

To deploy the full-stack app on **Render**:

1. Push the project repository to GitHub (confirm `.env` and `node_modules` are ignored).
2. On Render, create a **New Web Service** connected to your GitHub repository.
3. Configure service settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables in Render:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `READ_ONLY_DEMO`: `false` (or set to `true` if you want to lock public visitors from editing)
   - *(Render provides `PORT` dynamically, and `server.js` reads `process.env.PORT`.)*

---

## Security Considerations

- Credentials are stored only in `.env`, loaded via `dotenv`, never logged, and never sent to the frontend.
- MongoDB `ObjectId` values are validated before queries.
- Search strings are regex-escaped before constructing `RegExp` filters.
- Sort options and pagination limits are strictly whitelisted/capped.
- Frontend table cells use `textContent` instead of `innerHTML` to prevent XSS.
- **Future Authenticated Write Access:** To restrict Create/Update/Delete to admins in production, add an authentication middleware (e.g., session cookie or JWT Bearer verification) before `createStudent`, `updateStudent`, and `deleteStudent` in `routes/studentRoutes.js`, rather than relying on an unauthenticated public toggle.

---

## Future Improvements

- Admin login and JWT/session authentication for write operations
- CSV export of filtered student records
- Bulk student import validation
- Attendance or semester grade tracking modules
