# ⚡ IronPulse Gym Management System (DBMS Mini-Project)

A complete, production-grade **Gym Management System** designed and engineered for a college **Database Management Systems (DBMS) Mini-Project**. Built with a **React + Vite** frontend, a **Node.js & Express.js** REST API, and a fully normalized **MySQL 8.0** relational database.

---

## 🌟 Key Features

1. **Admin Authentication & Access Control:** Secure login with bcrypt password hashing and JSON Web Tokens (JWT).
2. **Interactive Telemetry Dashboard:** Real-time statistics showing total members, active trainers, active memberships, total revenue, today's gym attendance, monthly revenue trends, and plan distribution.
3. **Member Management (Full CRUD):** Add, view full dossier, update, search (by name, email, phone), and delete members with cascade integrity.
4. **Trainer Management:** Track instructors, specializations (Strength, HIIT, Yoga, CrossFit, Bodybuilding), experience years, salaries, and assigned client rosters.
5. **Membership Plans:** Configure recurring plans (Monthly, Quarterly, Half-Yearly, Yearly) with pricing, duration in months, and amenity perks.
6. **Membership Assignment & ACID Transactions:** Assign plans and coaches to members with auto-calculated start and expiry dates, automatically recording payments within a strict MySQL transaction.
7. **Payment Management:** Record payments, filter transactions, generate printable tax receipts/invoices, and view revenue analytics.
8. **Live Attendance Console:** Daily check-in and check-out station with workout duration tracking (`TIMEDIFF`) and active floor occupancy telemetry.
9. **Interactive DBMS Showcase Page:** Built specifically for college professors and external evaluators:
   - **SQL Joins Tab:** Live side-by-side comparison of `INNER JOIN` vs `LEFT JOIN`.
   - **Aggregates Tab:** Live execution of `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` with `GROUP BY` and `ORDER BY`.
   - **Subqueries Tab:** Single-row subqueries (`> AVG`), `NOT IN` subqueries, and inline correlated subqueries.
   - **Database Views Inspector:** Query results from `vw_active_memberships`, `vw_member_attendance_summary`, `vw_revenue_summary`, and `vw_trainer_roster`.
   - **Normalization Analysis:** Comprehensive breakdown of 1NF, 2NF, 3NF, and BCNF compliance.

---

## 🛠️ Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite | Modern reactive component architecture with high-speed HMR |
| **Styling** | Modern Athletic CSS | Responsive dark-mode dashboard with custom grid layouts and modals |
| **Icons** | Lucide React | Clean, scalable vector interface icons |
| **Backend** | Node.js + Express.js | Modular RESTful API with structured controllers, routes, and middleware |
| **Database** | PostgreSQL 17 / 19 (or MySQL 8.0) | Strict relational database with foreign keys, checks, indexes, and views |
| **DB Driver** | `pg` / `mysql2` | Connection pooling with async/await and transaction support |
| **Auth** | bcryptjs + JWT | Industry standard credential hashing and bearer token verification |
| **Testing** | Postman | Ready-to-import Postman API collection with sample request bodies |

---

## 📂 Project Architecture

```
gym_management_system/
│
├── database/
│   ├── gym_pg.sql              # PostgreSQL schema, 8 tables, 4 views, triggers, functions, seed data
│   └── gym.sql                 # MySQL schema, 8 tables, 4 views, triggers, seed data
│
├── backend/
│   ├── config/
│   │   └── db.js               # PostgreSQL connection pool with MySQL compatibility adapter
│   ├── controllers/            # Business logic for all 8 modules
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── memberController.js
│   │   ├── trainerController.js
│   │   ├── planController.js
│   │   ├── membershipController.js
│   │   ├── paymentController.js
│   │   ├── attendanceController.js
│   │   └── reportController.js
│   ├── middleware/
│   │   └── auth.js             # JWT bearer verification middleware
│   ├── routes/                 # Express API routes
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── memberRoutes.js
│   │   ├── trainerRoutes.js
│   │   ├── planRoutes.js
│   │   ├── membershipRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── attendanceRoutes.js
│   │   └── reportRoutes.js
│   ├── scripts/
│   │   └── setupDb.js          # Node script to auto-initialize MySQL from gym.sql
│   ├── .env                    # Backend database and port credentials
│   ├── .env.example
│   ├── package.json
│   └── server.js               # Express application entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   │   ├── Badge.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── StatCard.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Admin session and JWT storage
│   │   ├── pages/              # Application views
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Members.jsx
│   │   │   ├── Trainers.jsx
│   │   │   ├── Plans.jsx
│   │   │   ├── AssignMembership.jsx
│   │   │   ├── Payments.jsx
│   │   │   ├── Attendance.jsx
│   │   │   └── Reports.jsx     # DBMS Professor Showcase Page
│   │   ├── services/
│   │   │   └── api.js          # Centralized Fetch API client
│   │   ├── App.jsx             # React Router routing configuration
│   │   ├── index.css           # Global design system & typography
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js          # Vite config with /api proxy to port 5000
│
├── postman/
│   └── Gym_Management_System_API.postman_collection.json # Complete API testing suite
│
├── .gitignore
├── .env.example
└── README.md
```

---

## 🗄️ Relational Database Schema (MySQL 8.0)

The system is built upon **7 strictly normalized relational tables**:

```mermaid
erDiagram
    Admins {
        int admin_id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar full_name
        enum role
    }

    Members ||--o{ Memberships : "has"
    Members ||--o{ Payments : "pays"
    Members ||--o{ Attendance : "logs"

    Trainers ||--o{ Memberships : "coaches"
    Membership_Plans ||--o{ Memberships : "defines"
    Memberships ||--o{ Payments : "billed_under"

    Members {
        int member_id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone UK
        enum gender
        date date_of_birth
        date join_date
        enum status
        varchar address
        varchar emergency_contact
    }

    Trainers {
        int trainer_id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone UK
        varchar specialty
        int experience_years
        decimal salary
        date hire_date
        enum status
    }

    Membership_Plans {
        int plan_id PK
        varchar plan_name UK
        int duration_months
        decimal price
        text description
        enum status
    }

    Memberships {
        int membership_id PK
        int member_id FK
        int plan_id FK
        int trainer_id FK
        date start_date
        date end_date
        decimal total_amount
        enum status
    }

    Payments {
        int payment_id PK
        int membership_id FK
        int member_id FK
        decimal amount
        date payment_date
        enum payment_method
        enum payment_status
        varchar transaction_id UK
    }

    Attendance {
        int attendance_id PK
        int member_id FK
        date date
        time check_in_time
        time check_out_time
        enum status
    }
```

### Table Constraints & Integrity Rules:
- **`ON DELETE CASCADE`:** When a member is deleted, their associated `Memberships`, `Payments`, and `Attendance` records are automatically removed to maintain referential integrity without orphan records.
- **`ON DELETE SET NULL`:** When a trainer is removed, their assigned clients retain their subscriptions with `trainer_id = NULL` (Unassigned).
- **`ON DELETE RESTRICT`:** Prevents deletion of membership plans that are actively referenced by subscriber memberships.
- **`CHECK` Constraints:** Validates `duration_months > 0`, `salary >= 0`, `price >= 0`, `amount > 0`, and `end_date >= start_date`.

---

## 🎓 DBMS Viva Demonstration Checklist

| Requirement | Implementation Location | SQL Concept / Query |
| :--- | :--- | :--- |
| **CRUD Operations** | `memberController.js`, `trainerController.js` | `INSERT INTO`, `SELECT * WHERE`, `UPDATE SET`, `DELETE FROM` |
| **Primary & Foreign Keys** | `database/gym.sql` | Auto-increment PKs with `REFERENCES ... ON DELETE CASCADE` |
| **INNER JOIN** | `membershipController.js`, `Reports.jsx` | `FROM Memberships m INNER JOIN Members mem ON ... INNER JOIN Membership_Plans p ON ...` |
| **LEFT JOIN** | `reportController.js`, `memberController.js` | `FROM Members mem LEFT JOIN Memberships m ON ...` |
| **GROUP BY & ORDER BY** | `paymentController.js`, `Reports.jsx` | `GROUP BY payment_method ORDER BY total_amount DESC` |
| **COUNT, SUM, AVG, MIN, MAX**| `reportController.js`, `dashboardController.js` | `SELECT COUNT(*), SUM(amount), AVG(amount), MIN(amount), MAX(amount)` |
| **Subqueries** | `reportController.js`, `Reports.jsx` | `WHERE amount > (SELECT AVG(amount) FROM Payments)` and `WHERE member_id NOT IN (SELECT DISTINCT member_id FROM Attendance)` |
| **Correlated Subquery** | `reportController.js` | `SELECT (SELECT COUNT(*) FROM Attendance a WHERE a.member_id = mem.member_id) AS visit_count` |
| **Database Views** | `database/gym.sql` | `vw_active_memberships`, `vw_member_attendance_summary`, `vw_revenue_summary`, `vw_trainer_roster` |
| **Triggers (Event Handling)** | `database/gym.sql`, `setupDb.js` | `trg_after_membership_insert`, `trg_audit_membership_update`, `trg_after_payment_status` |
| **Assertions (Integrity Constraints)** | `database/gym.sql` | Table-level `CHECK (end_date >= start_date)` + Multi-table Assertion Trigger `trg_assertion_membership_dates` with `SIGNAL SQLSTATE '45000'` |
| **ACID Transactions** | `membershipController.js` | `connection.beginTransaction()`, `connection.commit()`, `connection.rollback()` |

---

## 🚀 Setup & Execution Instructions

### Prerequisites
1. **Node.js:** v18 or higher (v24 tested & supported).
2. **PostgreSQL 17 / 19:** Server running locally (default port 5433 or 5432).

---

### Step 1: Database Setup

#### Option A: Automated Initializer (Recommended)
1. Verify `backend/.env` with your PostgreSQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5433
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_NAME=gym_db
   ```
2. In your terminal, navigate to `backend` and run:
   ```bash
   cd backend
   npm run setup-db
   ```
   *This script connects to your PostgreSQL server, ensures `gym_db` exists, executes `database/gym_pg.sql`, creates all 8 tables, 4 views, triggers, functions, hashes the admin password with bcrypt, and seeds realistic demo data.*

#### Option B: Manual Import via psql or pgAdmin
1. Open **pgAdmin 4** or **psql**.
2. Connect to database `gym_db` and execute the script located at `database/gym_pg.sql`.
   ```
   database/gym.sql
   ```
3. Or via command line:
   ```bash
   mysql -u root -p < database/gym.sql
   ```

---

### Step 2: Start Express Backend

```bash
cd backend
npm install       # (if not already installed)
npm start         # Runs Express server on http://localhost:5000
```

Verify backend health by opening `http://localhost:5000/api/health` in your browser.

---

### Step 3: Start React Frontend

In a separate terminal window:

```bash
cd frontend
npm install       # (if not already installed)
npm run dev       # Starts Vite dev server on http://localhost:3000
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

## 🔑 Default Admin Credentials

| Field | Value |
| :--- | :--- |
| **Username** | `admin` |
| **Password** | `admin123` |
| **Email** | `admin@ironpulse.com` |
| **Role** | `Super Admin` |

> 💡 **Quick Login:** On the login screen, click the **"Quick Demo: admin / admin123"** button to auto-fill the form instantly!

---

## 🧪 Postman API Testing Guide

1. Open **Postman**.
2. Click **Import** (top left).
3. Select the file:
   ```
   postman/Gym_Management_System_API.postman_collection.json
   ```
4. Run the **"Admin Login"** request first:
   - It will automatically save the returned JWT token to the collection variable `{{token}}`.
5. All subsequent requests (Members, Trainers, Plans, Memberships, Attendance, Reports) will automatically authenticate using this token!

---

## 📚 Viva Voce Q&A Cheat Sheet for Students

**Q1: What normal forms does your database satisfy?**
> **Answer:** It satisfies 1NF, 2NF, and 3NF (as well as BCNF). Every column is atomic, all tables have single-attribute surrogate primary keys eliminating partial dependencies, and transitive dependencies are eliminated (e.g., plan pricing depends strictly on `plan_id` in `Membership_Plans`, not duplicated inside `Memberships`).

**Q2: How did you ensure ACID properties during membership assignment?**
> **Answer:** In `backend/controllers/membershipController.js`, when a membership is created, an insert is made into `Memberships`, another into `Payments`, and an update to `Members.status`. We wrap these in `await connection.beginTransaction()`. If any step fails, `await connection.rollback()` triggers, ensuring Atomicity and Consistency.

**Q3: What is the difference between INNER JOIN and LEFT JOIN in your project?**
> **Answer:** An `INNER JOIN` between `Members` and `Memberships` only returns members who currently have a subscription. A `LEFT JOIN` returns all members, displaying `NULL` for those who have registered but have not yet purchased a plan. This is visually demonstrated in the Reports tab.

**Q4: What is a Database View and why did you use it?**
> **Answer:** A View is a virtual table defined by a pre-compiled SQL query. We created 4 views (`vw_active_memberships`, `vw_member_attendance_summary`, `vw_revenue_summary`, `vw_trainer_roster`) to simplify complex multi-table joins, enhance performance, and secure underlying table structures.

**Q5: What are Triggers and where are they used in your project?**
> **Answer:** A Trigger is a stored program in MySQL invoked automatically in response to an `INSERT`, `UPDATE`, or `DELETE` event. We implemented:
> 1. `trg_after_membership_insert`: Automatically updates `Members.status = 'Active'` and logs to `Audit_Log`.
> 2. `trg_audit_membership_update`: Automatically captures membership status changes into `Audit_Log`.
> 3. `trg_after_payment_status`: Automatically writes verified payments to `Audit_Log`.

**Q6: Does MySQL support CREATE ASSERTION? How did you implement Assertions?**
> **Answer:** In SQL-92 theory, `CREATE ASSERTION` defines schema-wide constraints. However, **MySQL (including 8.0) does not support the `CREATE ASSERTION` syntax**. Instead, in MySQL, assertions are implemented through:
> 1. **Table-level `CHECK` constraints** (`chk_dates CHECK (end_date >= start_date)`, `CHECK (salary >= 0)`).
> 2. **Assertion Triggers with `SIGNAL SQLSTATE '45000'`** (e.g., `trg_assertion_membership_dates`): Validates cross-table/cross-attribute conditions before insertion, raising an exception that aborts the transaction if the assertion fails.

---

## 👥 Authors & Academic Credits
- **Project Title:** IronPulse Gym Management System
- **Course:** Database Management Systems Laboratory (DBMS Mini-Project)
- **Year:** 2026
