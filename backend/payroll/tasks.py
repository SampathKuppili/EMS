"""
Celery tasks for payroll processing.
Handles batch payslip generation as an async background job.
"""
from decimal import Decimal
from celery import shared_task


@shared_task(bind=True, name='payroll.generate_batch_payslips')
def generate_batch_payslips_task(self, month, year, payment_date, template_id=None, generated_by_id=None):
    """
    Generates payslips for all active employees with active salary structures.
    Called from PayslipViewSet.generate_batch action.
    """
    from django.contrib.auth import get_user_model
    from payroll.models import SalaryStructure, SalaryComponent, TaxDeduction, PayslipTemplate, Payslip

    User = get_user_model()

    month = int(month)
    year = int(year)

    generated_by = None
    if generated_by_id:
        generated_by = User.objects.filter(pk=generated_by_id).first()

    # Resolve template
    template = None
    if template_id:
        template = PayslipTemplate.objects.filter(id=template_id).first()
    if not template:
        template = PayslipTemplate.objects.filter(is_default=True).first() or PayslipTemplate.objects.first()

    # Fetch all structures with components in 2 queries (select_related + prefetch)
    structures = (
        SalaryStructure.objects
        .filter(is_active=True, employee__is_active=True)
        .select_related('employee')
        .prefetch_related('components')
    )

    # Pre-fetch ALL tax deductions for the year — eliminates N+1
    tax_map = {
        td.employee_id: td
        for td in TaxDeduction.objects.filter(tax_year=year)
    }

    created_count = 0
    updated_count = 0
    total = structures.count()

    for idx, struct in enumerate(structures, 1):
        emp = struct.employee
        base = struct.base_salary
        currency = struct.currency

        earnings_items = [{'name': 'Basic Salary', 'amount': float(base)}]
        deductions_items = []

        total_earnings = base
        total_deductions = Decimal('0.00')

        for comp in struct.components.all():
            comp_amt = comp.amount
            if comp.calculation_type == SalaryComponent.CalculationType.PERCENTAGE:
                comp_amt = (base * comp.amount) / Decimal('100.00')

            if comp.component_type == SalaryComponent.ComponentType.EARNING:
                earnings_items.append({'name': comp.name, 'amount': float(comp_amt)})
                total_earnings += comp_amt
            else:
                deductions_items.append({'name': comp.name, 'amount': float(comp_amt)})
                total_deductions += comp_amt

        # Use pre-fetched tax map — O(1) lookup instead of O(n) queries
        tax_profile = tax_map.get(emp.id)
        if tax_profile and tax_profile.tds_monthly_deduction > 0:
            tds_amt = tax_profile.tds_monthly_deduction
            deductions_items.append({
                'name': f'TDS / Tax ({tax_profile.get_tax_regime_display()})',
                'amount': float(tds_amt),
            })
            total_deductions += tds_amt

        net_salary = max(Decimal('0.00'), total_earnings - total_deductions)

        payslip, created = Payslip.objects.update_or_create(
            employee=emp,
            month=month,
            year=year,
            defaults={
                'template': template,
                'payment_date': payment_date,
                'currency': currency,
                'basic_salary': base,
                'total_earnings': total_earnings,
                'total_deductions': total_deductions,
                'net_salary': net_salary,
                'earnings_breakdown': earnings_items,
                'deductions_breakdown': deductions_items,
                'status': Payslip.Status.PUBLISHED,
                'working_days': 30,
                'paid_days': Decimal('30.0'),
                'generated_by': generated_by,
            }
        )

        if created:
            created_count += 1
        else:
            updated_count += 1

        # Report progress
        self.update_state(
            state='STARTED',
            meta={'current': idx, 'total': total, 'created': created_count, 'updated': updated_count},
        )

    return {
        'message': f'Payroll processed for {month}/{year}: {created_count} created, {updated_count} updated.',
        'created_count': created_count,
        'updated_count': updated_count,
        'total_processed': total,
    }
