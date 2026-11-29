# HRM Implementation Progress

Last updated: 2026-11-29

Status vocabulary: `NOT STARTED`, `IN PROGRESS`, `IMPLEMENTED`, `TESTED`, `BLOCKED`.

## Current stage

Stage 2 — Attendance and Leave is in progress after the verified Stage 1 foundation slice.

## Stage tracking

| Stage | Status | Verified scope |
|---|---|---|
| Audit and baseline | TESTED | Repository inventory, architecture and checklist comparison recorded in `HRM_MODULE_AUDIT.md`. |
| Stage 1: Core HRM Foundation | IN PROGRESS | Branch/designation references, employment status/exit fields, lifecycle event history, HR APIs, onboarding selectors, migration, and focused tests are implemented. Checklist/onboarding task workflow and full UI management remain. |
| Stage 2: Attendance and Leave | IN PROGRESS | Effective-dated shifts, work schedules, employee schedule assignments, schedule-aware absence classification, HR APIs, setup UI, migration, and focused tests are implemented. Regularization, timesheets, overtime, and accrual remain. |
| Stage 3: Payroll | NOT STARTED | Existing salary/payslip behavior is preserved; centralized calculation and payroll-period workflow remain outstanding. |
| Stage 4: Extended HR Operations | NOT STARTED | No implementation started. |
| Stage 5: Self-Service and Automation | NOT STARTED | Existing partial self-service remains available; missing assets/email/workflows remain. |
| Stage 6: Reports and Administration | NOT STARTED | Existing leave/HR analytics and audit endpoints remain available. |

## Module status

| Module | Status | Notes / next verification |
|---|---|---|
| Employee Management | IN PROGRESS | Additive lifecycle fields/history are implemented and tested; full employee history UI and exit clearance remain. |
| Department Management | IMPLEMENTED | Add regression tests. |
| Designation Management | TESTED | Reference model, migration, authenticated CRUD API, onboarding selector, and HR organization setup screen compile and are covered by onboarding API tests. |
| Branch Management | TESTED | Reference model, migration, authenticated CRUD API, onboarding selector, and HR organization setup screen compile and are covered by onboarding API tests. |
| Organization Management | IN PROGRESS | Reference foundation is implemented; organization settings and hierarchy remain. |
| Employee Document Management | IMPLEMENTED | Existing API/page audited; security and expiry tests pending. |
| User Management | IMPLEMENTED | Role CRUD/activation works by code inspection; integration tests pending. |
| Roles and Permissions | IN PROGRESS | Existing fixed roles retained; add tests before configurable roles. |
| Employee Onboarding | TESTED | Existing create flow assigns branch/designation and creates the employee record; checklist/status workflow remains. |
| Employee Lifecycle Management | IMPLEMENTED | Employment state, exit fields, lifecycle history API, activation/deactivation event, and focused tests are implemented. |
| Attendance and Leave foundations | IMPLEMENTED | Existing behavior is present but not fully policy-driven. |
| Shift Management | TESTED | Shift model/API, HR setup form, migration, and API coverage implemented. |
| Work Schedule Management | TESTED | Schedule template and working-day validation implemented and covered by API tests. |
| Employee Schedule Assignment | TESTED | Effective-dated assignment history, HR-only writes, resolver, and custom working-day classification implemented and tested. |
| Attendance Regularization | NOT STARTED | Requires request and approval model/workflow. |
| Timesheet Management | NOT STARTED | Requires period aggregation and approval state. |
| Overtime Management | NOT STARTED | Requires request, approval, and payroll input model. |
| Leave Accrual | NOT STARTED | Requires policy rules and scheduled accrual service. |
| Payroll foundations | IN PROGRESS | Existing structures/payslips exist; centralized service and period workflow pending. |
| Recruitment, Performance, Training, Assets | NOT STARTED | Deferred until prerequisite stages. |
| Reports and Administration | IN PROGRESS | Existing analytics/audit endpoints remain partial. |

## Remaining issues and dependencies

- Database availability and a runnable Python/Node toolchain must be confirmed before test claims are made.
- The current settings file does not implement the documented SQLite development fallback.
- No test files were found in the repository inventory.
- Email provider, statutory payroll owner, and production organization policy are external dependencies.
- Frontend module work should begin only after backend endpoints and permissions are stable.

## Verified in the current slice

- `manage.py check`: passed.
- `manage.py makemigrations --check --dry-run`: passed.
- `manage.py migrate --noinput`: applied `organization.0004_stage1_foundation` successfully.
- `manage.py test organization.tests`: 3 tests passed.
- `npm run build`: passed; Vite emitted only an existing large-chunk warning.
- `manage.py migrate --noinput`: applied `attendance.0002_stage2_schedules` successfully.
- `manage.py test attendance.tests`: 3 tests passed.
- Stage 2 frontend attendance setup screen compiles successfully.
