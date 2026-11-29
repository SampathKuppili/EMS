# HRM Technical Roadmap

## Delivery sequence

### Stage 1 — Foundation

1. Add organization reference data: organization settings, branches, and designations with safe foreign keys.
2. Add employee lifecycle state and immutable history events for joining, transfer, promotion, status change, and exit.
3. Extend onboarding into a transactional workflow with checklist items and document requirements.
4. Centralize employee visibility/role authorization and add API tests for admin, HR, manager, and employee scopes.
5. Add focused frontend management screens using existing layout and form/table primitives.

### Stage 2 — Attendance and Leave

1. Add shifts and work schedules with effective dates and employee assignment history.
2. Add regularization, timesheet approval, overtime requests, and policy-driven leave accrual.
3. Connect attendance and leave policies to employee lifecycle and reporting.

### Stage 3 — Payroll

1. Introduce effective-dated salary assignments and immutable payroll periods/runs.
2. Create one tested calculation service that accepts salary, attendance, paid/unpaid leave, overtime, bonus, and deductions as inputs.
3. Add duplicate-run prevention, approvals, reversal/correction records, arrears, full-and-final settlement, and payroll reports.
4. Keep Indian statutory configuration data-driven and versioned; do not hardcode or claim legal compliance without verified rules.

### Stages 4–6

Recruitment and candidate conversion; performance/goals/KPIs/appraisals; training/skills; expenses/assets; configurable approvals; email notifications; self-service asset views; reports/settings/security hardening.

## Technical rules

- Preserve existing rows and use nullable additions plus data migrations where needed.
- Use database constraints for uniqueness and valid state transitions; use `transaction.atomic()` and row locks for balances, payroll periods, and approvals.
- Keep calculation and workflow rules in services, not serializers or React components.
- Use `select_related`/`prefetch_related` for list endpoints and pagination for administrative tables.
- Add API permission tests for every new action and regression tests for existing leave, attendance, reimbursement, and payroll endpoints.
- Add migrations immediately with each model change and run `manage.py check`, `makemigrations --check`, migration execution, backend tests, and frontend build.

## Stage 1 acceptance gate

Stage 1 is complete only when an HR user can create and maintain organization reference data, onboard an employee, assign department/designation/branch/manager, upload required documents, view lifecycle history, deactivate/exit an employee without deleting history, and the same operations are covered by authenticated API tests and a successful frontend build.

## Known decisions requiring confirmation by domain owner

- Exact organization tenancy model and whether one deployment can contain multiple legal entities.
- Effective-date and approval rules for transfers, promotions, and salary changes.
- Payroll jurisdiction, statutory rates, fiscal-year rules, and required payslip format.
- Email provider and notification templates.
