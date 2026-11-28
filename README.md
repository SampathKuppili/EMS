# LeaveFlow - Enterprise Management System (EMS)

A comprehensive, role-based Employee and Leave Management System designed for high-growth teams and enterprises. Built with a production-grade **Django REST Framework (DRF)** backend, **Celery + Redis** background task architecture, and a modern, responsive **React + TypeScript + Vite** frontend.

---

## 🌟 Key Functional Modules

### 1. 🔐 Role-Based Access Control (RBAC) & Accounts
- **Granular Role Hierarchy**: Admin, HR Manager, Team Manager, Employee, and Intern.
- **JWT Authentication**: Secure SimpleJWT authentication with automatic token rotation and in-flight request refresh interceptors.
- **Self-Service & HR Management**: Employees manage personal contact details, emergency contacts, and avatars; HR/Admins administer accounts, roles, departments, and reporting managers.

### 2. 📅 Leave Management & Rule Engine
- **Dynamic Duration Engine**: Automatically computes working days, excluding weekends (Saturday/Sunday) and declared company holidays.
- **Half-Day & Range Validation**: Prevents overlapping requests across active applications; validates start/end date logic and balance limits.
- **Atomic Concurrency Protection**: Deducts balances atomically with database row locking (`select_for_update`), guaranteeing balance consistency and idempotency against concurrent submissions.
- **Reversal on Cancellation**: Cancelling an approved leave automatically refunds deducted days to the employee's balance with full audit trails.
- **Team Absence Calendar**: Visual calendar mapping approved and pending leaves across departments for coverage planning.

### 3. ⏱️ Time & Attendance Tracking
- **Smart Punch Widget**: Check-in and check-out with client IP address recording and live elapsed work timers.
- **GPS Geolocation Verification**: Captures latitude and longitude coordinates upon check-in with embedded map previews and direct Google Maps navigation.
- **Automatic Absence Classification**: Evaluates employees without check-ins against holidays, weekends, and approved leaves, categorizing unexcused absences.
- **Timesheet Summaries**: Monthly aggregates tracking present days, half days, leaves, unexcused absences, and average daily hours.

### 4. 💵 Payroll, Tax & Payslip Studio
- **Configurable Salary Structures**: Define base CTC, pay frequencies, and customizable components (fixed amounts or percentages such as HRA, Special Allowance, PF).
- **Tax Regimes & Deductions**: Track PAN/Tax IDs, New vs. Old Tax Regimes, declared Section 80C/80D investments, and monthly TDS quotas.
- **Custom Branded Payslip Studio**: Admin template designer supporting multiple aesthetic themes (`Modern Clean`, `Corporate Classic`, `Compact Minimalist`), custom branding colors, company addresses, and logos.
- **Asynchronous Batch Payroll**: Dispatches background payslip generation for staff via Celery, calculating itemized earnings and deductions.

### 5. 🧾 Expense & Reimbursement Claims
- **Multi-Category Claims**: Travel, food/meals, equipment, office supplies, training, and wellness expenses.
- **Receipt Attachment & Review Workflow**: Attach bills/receipts, track approval workflows (Pending → Approved / Rejected → Paid), and record reviewer feedback and disbursement references.

### 6. 📁 Employee Document Management
- **Centralized Vault**: Organize identity proofs, employment contracts, degree certificates, and tax filings.
- **HR Document Requests**: Admins and HR can dispatch formal document submission requests directly to employee dashboards.

### 7. 📊 HR Analytics, Reports & Audit Trails
- **Executive HR Dashboard**: Real-time KPI summary cards, department headcount distribution donut charts, 12-month attendance trends, and productivity scores.
- **Immutable Audit Logging**: Consequential administrative events (leave approvals, cancellations, salary adjustments) are permanently recorded with actor, IP, timestamp, and metadata.

### 8. ⚡ Asynchronous Tasks & Celery Infrastructure
- **Redis Message Broker & Result Store**: Decouples heavy computations from HTTP request-response cycles.
- **Task Dispatch & Real-Time Polling**: Background jobs (batch payroll generation, absence classification, bulk notifications) report progress to the frontend via a polling endpoint with exponential backoff.
- **Optimized Database Queries**: Elimination of N+1 ORM hotspots through strategic `select_related`, `prefetch_related`, and database annotations (`Count`, `Sum`, `ExtractMonth`).

---

## 🏗️ Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend Framework** | Python 3.12+, Django 6.1, Django REST Framework 3.18 |
| **Authentication** | SimpleJWT (JSON Web Tokens), Role-Based Permissions |
| **Background Processing**| Celery 5.4+, Redis 7 (Broker & Result Backend), Celery Beat |
| **Database & ORM** | PostgreSQL (Production) / SQLite (Local Dev fallback), Django ORM |
| **Frontend Framework** | React 19, TypeScript, Vite, React Router 7 |
| **Styling & Icons** | Tailwind CSS v4, Lucide React Icons |
| **HTTP & State** | Axios (with token refresh interceptors & request deduplication), React Hooks |

---

## 📁 Repository Structure

```text
EMS/
├── backend/
│   ├── accounts/             # Custom User model, auth views, RBAC permissions & serializers
│   ├── approvals/            # ApprovalHistory model, atomic approval & cancellation services
│   ├── attendance/           # AttendanceRecord model, punch-in/out, GPS services & tasks
│   │   ├── tasks.py          # Celery task for automated absence classification
│   │   └── management/       # Commands (e.g. process_daily_attendance)
│   ├── core/                 # Project settings, URL routing, Celery app & task status API
│   │   ├── celery.py         # Celery instance configuration & task autodiscovery
│   │   ├── views.py          # TaskStatusView for async job polling
│   │   └── settings.py       # Redis broker, result backend, and app configurations
│   ├── documents/            # EmployeeDocument models, uploads, and HR request endpoints
│   ├── leave/                # LeaveType, LeaveBalance, LeaveRequest & duration engine
│   ├── notifications/        # User notifications and bulk dispatch Celery tasks
│   ├── organization/         # Departments, EmployeeProfile, Holidays
│   ├── payroll/              # SalaryStructure, TaxDeduction, Payslips, Templates
│   │   └── tasks.py          # Async batch payroll computation task
│   ├── reimbursements/       # Expense claims, receipt attachments & approval workflow
│   ├── reports/              # AuditLog, HR analytics dashboard & leave summary tasks
│   ├── requirements.txt      # Python dependencies (Django, Celery, Redis, etc.)
│   ├── .env.example          # Backend environment variables template
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.ts     # Axios instance with JWT refresh & request deduplication
│   │   │   └── types.ts      # TypeScript interfaces, DTOs & Celery task response types
│   │   ├── components/       # UI widgets (PunchWidget, Badges, Modals, Navbar, Sidebar)
│   │   ├── context/          # AuthContext and ThemeContext
│   │   ├── hooks/
│   │   │   └── useTaskPolling.ts  # Generic polling hook with exponential backoff
│   │   ├── pages/            # Role-aware screens (Dashboard, Payroll, Attendance, etc.)
│   │   ├── utils/            # Geolocation helpers and Google Maps URL builders
│   │   ├── App.tsx           # Route declarations & RBAC protection
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts        # Vite configuration & dev server proxy
│   └── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Python 3.12+**
- **Node.js 18+** & **npm**
- **Redis Server** (local service or Docker container)

---

### 2. Redis Setup (Message Broker)

Run Redis via Docker:
```bash
docker run -d --name ems-redis -p 6379:6379 redis:7-alpine
```
Or start your locally installed Redis service (`redis-server`).

---

### 3. Backend Setup

1. **Activate Virtual Environment** (Windows PowerShell):
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

2. **Install Dependencies**:
   ```powershell
   pip install -r backend/requirements.txt
   ```

3. **Configure Environment Variables**:
   Copy `backend/.env.example` to `backend/.env`:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   *Key variables in `backend/.env`:*
   ```env
   DEBUG=True
   SECRET_KEY=your-secure-secret-key
   ALLOWED_HOSTS=localhost,127.0.0.1
   USE_POSTGRES=False  # Set to True for PostgreSQL, False for SQLite dev
   CELERY_BROKER_URL=redis://127.0.0.1:6379/0
   CELERY_RESULT_BACKEND=redis://127.0.0.1:6379/1
   ```

4. **Run Database Migrations**:
   ```powershell
   cd backend
   python manage.py migrate
   ```

5. **Start Django API Server**:
   ```powershell
   python manage.py runserver 8000
   ```

6. **Start Celery Worker** (in a separate terminal):
   > **Note for Windows:** Use `--pool=solo` to ensure worker execution without multiprocessing limitations.
   ```powershell
   cd backend
   celery -A core worker --loglevel=info --pool=solo
   ```

7. **Start Celery Beat Scheduler** (optional, for automated periodic jobs):
   ```powershell
   cd backend
   celery -A core beat --loglevel=info
   ```

---

### 4. Frontend Setup

1. **Navigate to `frontend/`**:
   ```powershell
   cd frontend
   ```

2. **Install Dependencies**:
   ```powershell
   npm install
   ```

3. **Start Vite Development Server**:
   ```powershell
   npm run dev
   ```
   Open **http://localhost:5173** in your browser.

---

## 🔄 Background Tasks & Asynchronous Processing

The application uses Celery to handle long-running operations without blocking user interactions:

| Task Name | Module | Trigger | Description |
| :--- | :--- | :--- | :--- |
| `payroll.generate_batch_payslips` | `payroll.tasks` | HR triggers "Batch Process Payroll" | Iterates over active employees, resolves deductions & allowances, generates payslips, and publishes status. |
| `attendance.auto_classify` | `attendance.tasks` | HR trigger or nightly Beat schedule | Automatically marks missing attendance records as Holiday, Weekend, On Leave, or Absent. |
| `notifications.send_bulk` | `notifications.tasks` | System announcements / updates | Dispatches bulk in-app notifications across employee cohorts. |
| `notifications.cleanup_old` | `notifications.tasks` | Periodic maintenance | Purges read notifications older than 90 days. |
| `reports.generate_leave_summary`| `reports.tasks` | Management report requests | Compiles departmental utilization and leave consumption statistics. |

### Task Polling & React Integration
When an asynchronous endpoint is triggered (e.g. `POST /api/v1/payroll/payslips/generate_batch/`), the server returns an HTTP `202 Accepted`:
```json
{
  "task_id": "c62a8ef1-953e-46c5-a6a3-cbb8f4e242dc",
  "message": "Payroll generation for 11/2026 has been queued.",
  "status": "QUEUED"
}
```

The React frontend utilizes the `useTaskPolling` custom hook to monitor progress against `/api/v1/tasks/<task_id>/status/`:
```tsx
import { useTaskPolling } from '../hooks/useTaskPolling';
import type { BatchPayrollResult } from '../api/types';

const { status, meta, isPolling, startPolling } = useTaskPolling<BatchPayrollResult>({
  onSuccess: (result) => {
    console.log('Payroll batch complete:', result);
    refreshData();
  },
  onError: (err) => console.error('Task failed:', err),
});
```

---

## ⚡ ORM Performance & Optimization Highlights

To guarantee high scalability under heavy enterprise workloads, all N+1 database bottlenecks have been eliminated:

- **12-Month Trends**: Consolidated 48 individual monthly count/aggregate queries into a single group-by query using `ExtractYear` and `ExtractMonth`.
- **Department Headcounts**: Converted per-row employee counting in `DepartmentSerializer` into single annotated SQL queries with conditional filters.
- **Relationship Eager Loading**: Systematic use of `select_related` across foreign keys (`employee`, `profile`, `department`, `template`, `created_by`) and `prefetch_related` across reverse relationships (`components`, `approval_history`).
- **Batch Payroll Data Mapping**: Pre-fetches all tax deduction profiles for the fiscal year in a single O(1) in-memory lookup dictionary prior to processing.

---

## 🔑 Demo Credentials

| Role | Email | Password | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Admin / HR** | `admin@ems.local` | `AdminPass123!` | System configuration, template studio, payroll processing, quotas |
| **Manager** | `manager@ems.local` | `ManagerPass123!` | Review direct report leaves, approve/reject expenses, team calendar |
| **Employee (Alex)** | `employee@ems.local` | `EmployeePass123!` | Check-in/out, apply for leaves, submit expenses, view payslips |
| **Employee (Priya)** | `priya@ems.local` | `EmployeePass123!` | Peer colleague account with independent requests and balances |

*(Tip: The login screen contains one-click credential buttons for immediate role testing).*

---

## 🛡️ Production Deployment Checklist

1. Set `DEBUG=False` in `backend/.env`.
2. Configure trusted origins in `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`.
3. Provide a production-grade PostgreSQL database instance.
4. Ensure Redis is secured with authentication (`redis://:password@host:port/db`).
5. Run deployment checks:
   ```powershell
   python manage.py check --deploy
   ```
6. Build and bundle frontend assets:
   ```powershell
   cd frontend
   npm run build
   ```
