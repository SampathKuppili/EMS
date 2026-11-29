# HRM + Payroll Module Audit

Audit date: 2026-11-29  
Scope: repository inspection of the Django REST backend and React/Vite frontend. No feature is marked complete solely because a model, route, or page exists.

## Architecture baseline

- Backend: Django 6.1 + Django REST Framework, custom email-based `accounts.User`, JWT authentication, PostgreSQL-only settings, Celery/Redis task hooks.
- Backend apps: `accounts`, `organization`, `leave`, `approvals`, `attendance`, `documents`, `reimbursements`, `payroll`, `notifications`, and `reports`.
- Frontend: React 19 + TypeScript + Vite + React Router, Axios JWT client, role-aware protected routes, reusable sidebar/header/status/table pieces.
- Existing persistence: mostly initial migrations only, with a few later `organization` migrations. No test suite was found in the repository inventory.
- Cross-cutting risks: `DEBUG` defaults to true, settings describe SQLite fallback but configure PostgreSQL only, password reset is a placeholder response, and several payroll/attendance policies are not represented in the schema.

## 33-category checklist

| Module | Status | Evidence and gap | Priority |
|---|---|---|---|
| Employee Management | PARTIALLY IMPLEMENTED | `User`, `EmployeeProfile`, HR CRUD, onboarding page exist; no employment status/history, branch, designation entity, exit workflow, or complete employee lifecycle. | P0 |
| Department Management | IMPLEMENTED | CRUD, active toggle, headcount annotation, HR permissions. Needs stronger validation and integration coverage. | P0 |
| Designation Management | MISSING | Designation is a free-text profile field. | P0 |
| Branch Management | MISSING | No branch model, API, or UI. | P1 |
| Organization Management | PARTIALLY IMPLEMENTED | Department/profile/holiday only; no organization settings or hierarchy. | P0 |
| Employee Document Management | PARTIALLY IMPLEMENTED | Upload/list/request endpoints exist; needs lifecycle, permissions, expiry views, and tests. | P0 |
| User Management | PARTIALLY IMPLEMENTED | User CRUD, roles, activation, profile update exist; reset email and password policy workflow are incomplete. | P0 |
| Roles and Permissions | PARTIALLY IMPLEMENTED | Five role choices and object-level helper permissions; no configurable roles/permission matrix or systematic API tests. | P0 |
| Employee Onboarding | PARTIALLY IMPLEMENTED | Create-user/profile flow and page exist; no checklist, tasks, documents, or onboarding status history. | P0 |
| Employee Lifecycle Management | MISSING | No joining/transfer/promotion/leave/exit history or clearance. | P0 |
| Attendance Management | PARTIALLY IMPLEMENTED | Punch, GPS, records, summaries, and schedule-aware auto-classification exist; regularization/overtime integration remains. | P0 |
| Shift Management | IMPLEMENTED | Stage 2 slice adds reusable shifts, HR CRUD API, setup UI, and tests. | P0 |
| Work Schedule Management | IMPLEMENTED | Stage 2 slice adds working-day templates linked to shifts, validation, HR CRUD API, setup UI, and tests. | P0 |
| Holiday Management | IMPLEMENTED | Holiday CRUD and active toggle exist; needs tenant/year policy validation and tests. | P0 |
| Overtime Management | MISSING | No model, approval, or payroll input. | P0 |
| Timesheet Management | PARTIALLY IMPLEMENTED | Attendance summary is not an editable/approvable timesheet. | P1 |
| Attendance Regularization | MISSING | No request/review workflow. | P1 |
| Leave Type Management | IMPLEMENTED | CRUD, paid/approval flags, active toggle, balance allocation. | P0 |
| Leave Policy Management | PARTIALLY IMPLEMENTED | UI is labeled policy but backend persists `LeaveType`; no policy rules/accrual/carry-forward configuration. | P0 |
| Leave Applications | IMPLEMENTED | Duration preview, overlap and balance validation, create/list/cancel. | P0 |
| Leave Approvals | IMPLEMENTED | Atomic approval/cancellation service and approval history exist; needs full permission tests. | P0 |
| Leave Balance | IMPLEMENTED | Unique yearly balance, allocation and atomic usage/refund. | P0 |
| Leave Accrual | MISSING | No scheduled or policy-based accrual service. | P1 |
| Leave Calendar | IMPLEMENTED | API and frontend team calendar exist. | P1 |
| Payroll Dashboard | PARTIALLY IMPLEMENTED | Payslip page exists; no payroll period/status dashboard. | P0 |
| Salary Components | IMPLEMENTED | Fixed/percentage components with serializers and UI types. | P0 |
| Salary Structures | PARTIALLY IMPLEMENTED | One active one-to-one structure prevents historical revisions; no central calculation service. | P0 |
| Employee Salary Assignment | PARTIALLY IMPLEMENTED | Salary structure is employee-linked; no effective-dated assignment workflow/history. | P0 |
| Payroll Configuration | MISSING | No payroll period, calendar, rounding, or company configuration model. | P0 |
| Payroll Processing | PARTIALLY IMPLEMENTED | Celery batch generation exists; duplicate uniqueness is present but corrections/reversals and period state are absent. | P0 |
| Salary Calculations | PARTIALLY IMPLEMENTED | Task computes basic components but is not a reusable, tested domain service. | P0 |
| Attendance Integration | PARTIALLY IMPLEMENTED | Paid days are calculated in task from attendance, but policy inputs are incomplete. | P0 |
| Leave and Loss of Pay Integration | PARTIALLY IMPLEMENTED | Leave is not fully reflected in payroll statutory/LOP calculation. | P0 |
| Overtime Integration | MISSING | No overtime source. | P0 |
| Bonus and Incentive Management | MISSING | No model/API/UI. | P1 |
| Deductions | PARTIALLY IMPLEMENTED | Tax deduction profile and salary deduction components exist; statutory engine is absent. | P0 |
| Indian Statutory Payroll Configuration | NEEDS FIXING | Tax regime/PAN fields exist, but legal rates are not modeled or verified. | P0 |
| Payslip Generation | PARTIALLY IMPLEMENTED | Payslip records/templates and async task exist; no verified PDF/file generation. | P0 |
| Payroll Approval | MISSING | No period approval/publish workflow. | P0 |
| Payroll History | PARTIALLY IMPLEMENTED | Payslip rows provide partial history; no immutable run/version/audit model. | P1 |
| Arrears Management | MISSING | No arrears model or calculation. | P1 |
| Full and Final Settlement | MISSING | No exit settlement or clearance integration. | P1 |
| Payroll Reports | PARTIALLY IMPLEMENTED | General reports/dashboard exist; no payroll report endpoints. | P1 |
| Recruitment | MISSING | No applicant/requisition models, APIs, or pages. | P2 |
| Candidate Management | MISSING | No implementation. | P2 |
| Interview Management | MISSING | No implementation. | P2 |
| Offer Management | MISSING | No implementation. | P2 |
| Performance Management | MISSING | Dashboard contains presentation-only performance metrics; no persistence/workflow. | P2 |
| Goal Management | MISSING | No implementation. | P2 |
| KPI Management | MISSING | No implementation. | P2 |
| Appraisal Management | MISSING | No implementation. | P2 |
| Training Management | MISSING | No implementation. | P2 |
| Skill Management | MISSING | No implementation. | P2 |
| Expense Management | PARTIALLY IMPLEMENTED | Reimbursement claims, receipt, review and paid states exist; no policy/budget/expense report integration. | P1 |
| Reimbursement Management | IMPLEMENTED | Core claim workflow and API exist; needs tests and role refinements. | P1 |
| Asset Management | MISSING | No asset inventory, assignment, return, or exit clearance. | P1 |
| Employee Self-Service Dashboard | PARTIALLY IMPLEMENTED | Dashboard/profile/attendance/leaves/payslips/documents/requests/reimbursements are routed. | P1 |
| My Profile | IMPLEMENTED | Authenticated profile API and page exist. | P0 |
| My Attendance | IMPLEMENTED | Punch and summary UI/API exist. | P0 |
| My Leaves | IMPLEMENTED | Apply, requests, balances, calendar exist. | P0 |
| My Payslips | PARTIALLY IMPLEMENTED | List/modal exist; PDF download and finalized-run semantics are missing. | P0 |
| My Documents | PARTIALLY IMPLEMENTED | List/upload/request exist; needs lifecycle and security tests. | P1 |
| My Requests | IMPLEMENTED | Request page exists for current supported workflows. | P1 |
| My Expenses | IMPLEMENTED | Reimbursements page and API exist. | P1 |
| My Assets | MISSING | No implementation. | P1 |
| Approval Workflows | PARTIALLY IMPLEMENTED | Leave and reimbursement-specific actions; no configurable workflow engine. | P1 |
| Notifications | IMPLEMENTED | In-app model, endpoints, unread count, Celery bulk task. | P1 |
| Email Notifications | MISSING | No actual email dispatch/provider integration. | P2 |
| HR Reports | PARTIALLY IMPLEMENTED | Leave summary and HR dashboard analytics. | P1 |
| Attendance Reports | PARTIALLY IMPLEMENTED | Attendance summary and dashboard trends. | P1 |
| Leave Reports | IMPLEMENTED | Leave summary endpoint/task and UI. | P1 |
| Payroll Reports | MISSING | No payroll-specific reporting API/UI. | P1 |
| Recruitment Reports | MISSING | No recruitment data. | P2 |
| Employee Analytics | PARTIALLY IMPLEMENTED | HR dashboard metrics are available; data quality needs tests. | P1 |
| Expense Reports | MISSING | Claims list only. | P1 |
| Asset Reports | MISSING | No asset data. | P1 |
| Company Settings | MISSING | No settings domain model/API/UI. | P1 |
| HR Settings | MISSING | No settings domain model/API/UI. | P1 |
| Payroll Settings | MISSING | No settings domain model/API/UI. | P0 |
| Approval Settings | MISSING | No configurable workflow settings. | P1 |
| Audit Logs | IMPLEMENTED | AuditLog model/read API exists; coverage and immutability enforcement need verification. | P0 |
| Security Settings | NEEDS FIXING | Production hardening and password-reset behavior are incomplete. | P0 |

## Immediate findings

1. Stage 1 is the highest-value gap: designation, branch, lifecycle/history, onboarding workflow, organization settings, and complete profile relationships are missing.
2. Stage 2 cannot be completed safely without shift/work-schedule/regularization/overtime primitives.
3. Payroll currently has useful records and a Celery entry point, but no authoritative payroll-period aggregate or centralized tested calculation service. It must not be described as statutory-compliant.
4. Existing migrations are sparse and no repository tests were found. Every implementation slice must add focused tests and run Django checks/migrations plus the frontend build.

## Audit assumptions

- Existing behavior is treated as intended unless contradicted by code or tests.
- Indian statutory values will remain configurable and explicitly labeled as unverified until a qualified payroll/legal owner provides the applicable period and jurisdiction rules.
- A designation and branch are modeled as reference data rather than retaining new free-text duplicates; existing profile text must be migrated conservatively.
