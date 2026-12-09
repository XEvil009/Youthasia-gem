# 16 — Payments, Billing & Accounting
## Youthasia Consultancy Services (YCS)

**Document type:** Product, functional, technical and implementation specification  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India → selected Indian metro cities → Pan-India  
**Initial currency:** INR  
**Initial payment provider:** Razorpay, subject to current eligibility, terms and configuration  
**Architecture:** Modular monolith, API-first, auditable financial domain  
**Related documents:** Project Overview, Employer & Corporate Portals, Staffing & Workforce Management, HR & Payroll, Training Management, Partner & Referral Management, Legal & Compliance, Notifications & Integrations, Admin Governance, Database Schema, API Contracts, Security & Privacy, Infrastructure & DevOps.

---

## 1. Purpose

Build a secure, auditable Payments, Billing & Accounting module for YCS. It must support the business's initial placement-fee model and progressively enable staffing invoices, recurring service billing, training fees, partner commissions, expense tracking and management reporting.

The module must distinguish clearly between:
- A commercial quote or proposal.
- A contractually approved fee.
- An invoice or debit/credit note.
- A payment attempt.
- A confirmed payment/settlement.
- An accounting ledger entry.
- A payable or approved partner commission.
- A payroll calculation and payroll disbursement record.

These are different records with different approval and legal/accounting implications. Do not treat a successful browser redirect as proof of payment. Do not treat an invoice as proof that money was received.

## 2. Business and financial scope

### 2.1 Launch model
- Placement fee billing for approved recruitment services.
- Employer/corporate invoices based on approved commercial terms.
- Manual invoice creation and review.
- Razorpay payment links/checkout for supported payment flows.
- Payment status tracking and reconciliation.
- Basic income and expense records.
- Basic invoice, receipt and financial reports.
- INR as the only active currency at launch.

### 2.2 Progressive capabilities
- Staffing monthly billing and timesheet-backed charges.
- Contract/workforce service billing.
- Training program fees.
- Partner commission payables.
- Retainers and subscription billing where commercially approved.
- Credit notes, refunds and cancellations.
- GST/TDS metadata and accounting exports.
- Bank/cash/UPI/manual settlement references.
- Multi-currency, exchange-rate and country-specific accounting only in a later approved phase.

### 2.3 Not in MVP
- Full enterprise accounting/ERP replacement.
- Automated statutory tax filing.
- Automatic payroll bank transfers.
- Unreviewed tax calculations.
- Unrestricted refunds or write-offs.
- Cryptocurrency or unsupported payment methods.
- Storing card numbers, CVV, UPI PIN, net-banking credentials or payment passwords.
- Automatic foreign-exchange settlement.

Use a qualified accounting system or professional workflow where the business requires statutory books, tax filing, audit or regulatory reporting beyond this module's approved scope.

## 3. Core financial principles

1. **Server-side authority:** prices, tax, discounts, payment state and ledger entries are calculated/validated on the server.
2. **Immutable history:** issued invoices, confirmed payments and posted ledger entries are not silently edited or deleted.
3. **Corrections by reversal:** use credit notes, debit notes, reversals and adjustment entries with reasons and approvals.
4. **Separation of duties:** the person creating a charge should not automatically approve every related payment, refund or write-off.
5. **Idempotency:** retries and duplicate provider webhooks must not create duplicate payments or ledger entries.
6. **Reconciliation:** provider events, internal payment records, bank settlement and accounting entries must be reconcilable.
7. **Least privilege:** restrict financial data to authorized roles.
8. **No unsupported promises:** a commercial fee, refund, tax treatment or payment deadline must come from approved contracts and policy.
9. **Source-of-truth boundaries:** Finance owns invoices, payments and accounting records; other modules provide approved billable events or references.
10. **INR-first:** keep currency fields in the schema from day one, but disable non-INR transaction flows until multi-currency support is implemented and approved.

## 4. Source-of-truth boundaries

| Domain | Owns | Finance consumes |
|---|---|---|
| Employer/Corporate | Customer organization, users and service requests | Customer reference and approved billing details |
| Recruitment | Job, application, placement outcome | Approved placement/billing trigger |
| Staffing | Assignment, attendance, timesheet and service period | Approved billable units and contract rates |
| Training | Program, enrollment and fee policy | Approved enrollment/fee event |
| Partner Management | Referral and commission eligibility | Approved payable instruction |
| HR/Payroll | Salary calculation and payslip | Payroll summary/reference for accounting, not a duplicate payroll engine |
| Legal/Contracts | Signed commercial terms and effective dates | Contract/fee/tax clauses |
| Payments & Accounting | Invoice, payment, refund, ledger, reconciliation | Owns these financial records |
| Notifications | Delivery | Payment/invoice event notifications |

Do not create a second source of truth for candidate placement, staffing hours, employee salary calculations or partner referral outcomes.

## 5. Financial actors and permissions

### 5.1 Roles
- **Finance Viewer:** read-only access to permitted financial dashboards and records.
- **Billing Operator:** creates draft invoices and records non-final billing information.
- **Finance Officer:** validates invoices, payment records and reconciliation.
- **Finance Approver:** approves invoices, refunds, adjustments and payable batches within limits.
- **Accountant/CA Reviewer:** reviews accounting/tax exports and reconciliation.
- **Department Manager:** submits/validates billable events for own department, no unrestricted finance access.
- **Employer/Corporate User:** views own organization's invoices and makes permitted payments.
- **Partner Finance Viewer:** views only own approved commission statements/payments.
- **Super Admin:** system-level access subject to audit and separation-of-duties policy.

### 5.2 Permission principles
- A customer sees only invoices and payments belonging to its authorized organization.
- A partner sees only its own commission statements and settlement status.
- Recruiters cannot change invoice totals or payment status.
- Staffing managers can submit billable timesheets but cannot approve their own final invoice unless explicitly authorized by policy.
- Only finance roles can post financial ledger entries.
- Refunds, write-offs, credit notes and manual settlement require reason and approval.
- Bank details, tax identifiers and financial exports require field-level restrictions.
- Privileged access and exports are logged.

Use central RBAC and server-side authorization. UI hiding is not security.

## 6. Customer billing profiles

A billing profile belongs to a canonical customer organization/person record.

Fields may include:
- Customer entity reference.
- Billing legal name.
- Billing address.
- Contact name and email.
- Billing phone (optional).
- GSTIN or tax registration reference, if applicable and verified.
- State and place-of-supply metadata, where applicable.
- Invoice delivery preference.
- Purchase order/reference number (optional).
- Billing status and verification metadata.

Collect tax identifiers only when required. Mask them in broad views and restrict access. Do not assume every customer is GST-registered or that every transaction has the same place-of-supply treatment.

## 7. Products, services and charge catalogue

Maintain a controlled service catalogue. Initial examples:
- Recruitment placement service.
- Executive search service.
- Staffing service.
- Workforce management service.
- HR outsourcing service.
- Payroll administration service.
- Training program fee.
- Approved consulting service.
- Other authorized service.

Catalogue fields:
- Service code and display name.
- Description and category.
- Unit of measure (placement, person/month, hour, day, batch, fixed fee).
- Default tax configuration reference (not an automatic legal conclusion).
- Active/inactive status.
- Revenue account mapping (if configured).
- Effective date and version.

Do not store a universal tax rate as a hardcoded assumption. Tax treatment depends on transaction facts and professional review.

## 8. Commercial quotes and billing authorization

### 8.1 Quote/estimate
A quote may include:
- Customer and service reference.
- Scope and deliverables.
- Quantity/unit.
- Unit price and discounts.
- Tax estimate/configuration reference.
- Validity date.
- Payment terms.
- Contract/proposal reference.
- Prepared by and approval status.

Quote statuses:
`DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `SENT`, `ACCEPTED`, `REJECTED`, `EXPIRED`, `CANCELLED`.

A quote is not an invoice and does not create a receivable until the appropriate commercial and accounting workflow is completed.

### 8.2 Billing authorization
Before creating an invoice, require an approved source:
- Signed/accepted contract or approved commercial order.
- Verified placement milestone and fee clause.
- Approved staffing timesheet/service period.
- Approved training enrollment/fee.
- Other explicitly authorized billable event.

Record the source reference, approval actor and applicable contract/price version.

### 8.3 Placement fee model
For recruitment placement:
- Link invoice to employer/corporate customer.
- Link to approved recruitment request/job/placement record.
- Read fee basis from the applicable signed commercial terms.
- Confirm the contractual billing trigger (e.g. joining or another defined milestone).
- Record fee calculation snapshot.
- Do not generate a fee solely because a candidate applied or was shortlisted.
- Refund/replacement/guarantee clauses must follow the signed contract and approved policy.

YCS must not charge candidates or any other party unless the exact fee arrangement is lawful, contractually approved and explicitly authorized. Do not infer that candidates owe a placement fee.

### 8.4 Staffing billing
For staffing services:
- Link to customer contract, worksite, service period and approved timesheet.
- Apply only contractually approved rates and chargeable units.
- Handle overtime, holidays, allowances and adjustments through explicit rules.
- Record customer approval of billable timesheets where required.
- Keep employee payroll calculations separate from customer billing calculations.

The amount invoiced to a client is not automatically equal to an employee's salary or payroll cost.

## 9. Invoice management

### 9.1 Invoice lifecycle
`DRAFT` → `PENDING_REVIEW` → `APPROVED` → `ISSUED` → `PARTIALLY_PAID` → `PAID`.

Exception statuses:
- `OVERDUE`
- `VOID`
- `CANCELLED` (only before issue or as legally/accountingly permitted)
- `DISPUTED`
- `CREDITED`

An issued invoice must not be edited in place. Correct it using a credit/debit note or other approved accounting process.

### 9.2 Invoice fields
- Internal UUID.
- Human-readable invoice number (unique, controlled sequence).
- Invoice date and due date.
- Customer billing profile snapshot.
- Customer organization reference.
- Contract/order/source reference.
- Line items and quantity/unit.
- Unit price and discount.
- Taxable value and tax breakdown, where applicable.
- Total, paid amount and balance due.
- Currency (INR at launch).
- Payment terms.
- Notes and terms.
- Prepared, reviewed and approved actors.
- Issue timestamp and document version.
- PDF/document storage reference.
- E-invoice/e-way bill metadata only if applicable and implemented after review.

Use a consistent invoice numbering policy approved by the accountant. Avoid gaps or reuse where statutory requirements prohibit it. Do not generate final invoice numbers for drafts unless the approved numbering policy explicitly permits it.

### 9.3 Invoice line calculations
- Store quantity and unit price with decimal precision.
- Calculate line subtotal, discounts, taxable base, tax and total on the server.
- Define rounding policy centrally and document it.
- Persist a calculation snapshot so a later change to catalogue configuration does not alter historical invoices.
- Validate all values against the approved quote/contract or source event.
- Never trust totals sent by the browser.

### 9.4 Invoice PDF
Include, as applicable and professionally reviewed:
- YCS legal/business identity and address.
- Invoice number/date.
- Customer legal/billing details.
- Applicable tax registration details.
- Service description and period.
- Line item values, discounts and tax breakdown.
- Total amount and amount in words if required by the chosen format.
- Due date and payment instructions.
- Purchase order/contract reference.
- Required statutory declarations only when confirmed applicable.

PDF must be generated from the persisted invoice snapshot, not from mutable form state.

## 10. Payment collection and provider integration

### 10.1 Supported methods
At launch, enable only payment methods actually supported and approved by the selected provider/account:
- UPI.
- Cards.
- Net banking.
- Wallets or other methods only if enabled and compliant.
- Bank transfer/manual transfer tracking.
- Cash/manual receipt only under an approved internal procedure.

### 10.2 Razorpay integration
Use official provider documentation and current account configuration. Provider capabilities, supported methods, fees, settlement timelines and terms can change; verify them during implementation.

Integration pattern:
1. Authorized user opens an issued invoice.
2. Server validates outstanding balance and payment eligibility.
3. Server creates provider order/payment link using secret credentials.
4. Browser receives only safe checkout parameters.
5. Customer completes payment with provider.
6. Browser return page shows a provisional result only.
7. Provider webhook is verified using the documented signature method.
8. Server validates event, amount, currency, order reference and payment state.
9. Server records payment exactly once using idempotency and unique provider references.
10. Payment and invoice balance are updated transactionally.
11. Reconciliation later confirms settlement.

### 10.3 Critical security requirements
- Never store card numbers, CVV, UPI PIN, net-banking password or payment credentials.
- Keep provider secret keys server-side in environment/secret management.
- Verify webhook signatures against the raw request body as required by the provider.
- Reject invalid signatures and unexpected amount/currency/order combinations.
- Deduplicate webhook events and payment IDs.
- Use idempotency keys for order creation and payment processing where supported.
- Do not mark payment paid from a query parameter or frontend callback alone.
- Record raw provider event metadata only as needed, with sensitive fields redacted.
- Handle delayed, duplicate, out-of-order and failed webhooks.
- Reconcile provider reports with internal records.

### 10.4 Payment statuses
`CREATED`, `PENDING`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `CANCELLED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`, `DISPUTED`.

Map provider-specific states to a normalized internal state. Do not assume every provider uses identical semantics.

### 10.5 Manual payment records
For bank transfer or approved offline payment:
- Amount, currency and date.
- Payer/customer reference.
- Bank/UTR/reference number (restricted).
- Evidence document (private).
- Recorded by.
- Reviewed/verified by.
- Reconciliation status.

A staff-entered payment is pending until verified according to finance policy.

## 11. Refunds, cancellations and disputes

Refund lifecycle:
`REQUESTED` → `UNDER_REVIEW` → `APPROVED` → `PROCESSING` → `REFUNDED` or `FAILED`.

Controls:
- Require original payment reference.
- Validate refundable balance and policy.
- Require reason and supporting evidence.
- Apply approval thresholds.
- Prevent duplicate refund requests.
- Record provider refund reference.
- Update invoice balance and accounting ledger with appropriate entries.
- Reconcile provider refund status.
- Notify customer only after the status is verified.

Do not promise a refund timeline unless the provider and internal policy support it. Contractual refunds, placement replacement guarantees and service disputes require review of the signed agreement.

Disputes/chargebacks:
- Record provider case/reference.
- Restrict access to finance/compliance.
- Store evidence securely.
- Track deadlines and submission status.
- Record final outcome and ledger adjustment.

## 12. Receivables and collections

MVP:
- Outstanding invoice list.
- Due and overdue views.
- Aging buckets (e.g. current, 1–30, 31–60, 61–90, 90+ days) configurable by finance.
- Payment reminders using approved templates.
- Manual collection notes and follow-up tasks.
- Dispute/hold flags.
- Customer statement.

Do not automatically threaten legal action or suspend services without approved policy and contract review. Automated reminders must respect communication preferences and avoid disclosing financial data to unauthorized contacts.

## 13. Expenses and payables

### 13.1 Expense tracking
MVP expense records:
- Expense reference.
- Date and category.
- Vendor/payee reference.
- Description/business purpose.
- Amount and currency.
- Tax metadata, if applicable.
- Receipt attachment.
- Cost centre/department.
- Submitted by.
- Reviewer/approver.
- Payment status/reference.
- Ledger mapping.

Expense categories are configurable. Require supporting documentation and approval based on thresholds.

### 13.2 Partner commission payables
Partner Management owns referral eligibility and commission calculation proposal. Finance owns payable validation, approval, payment and reconciliation.

Flow:
1. Receive approved commission instruction.
2. Validate contract, partner status and referral milestone.
3. Confirm calculation snapshot and tax/accounting treatment.
4. Approve payable.
5. Add to payment batch.
6. Record settlement.
7. Reconcile with bank/provider statement.
8. Notify partner with permitted statement information.

Do not calculate partner commission independently in two modules.

### 13.3 Payroll boundary
HR/Payroll owns salary structures, payroll calculations, payslips and employee payroll approvals. Finance may receive a summarized journal/export or approved payment instruction. Do not duplicate payroll calculations here. Payroll disbursement automation is future scope and requires strong approvals and banking controls.

## 14. Accounting ledger and reporting

### 14.1 MVP ledger principles
Use a double-entry-capable ledger model if accounting entries are implemented in-app. Each posted journal must balance: total debits equal total credits for the same currency and journal.

If MVP only tracks cash movements and invoices, label it clearly as a basic finance register—not a complete statutory accounting system. Do not market it as a full accounting replacement.

### 14.2 Ledger components
- Chart of accounts (controlled and accountant-reviewed).
- Journal entries and journal lines.
- Accounts receivable.
- Accounts payable.
- Income/revenue categories.
- Expense categories.
- Cash/bank clearing accounts.
- Tax control accounts where professionally configured.
- Reconciliation records.
- Period close and lock controls.

### 14.3 Journal entry lifecycle
`DRAFT` → `PENDING_APPROVAL` → `POSTED`.

Posted journals are immutable. Correct errors with a reversal and replacement journal. Period-closed entries require elevated permission and documented reopening approval.

### 14.4 Basic financial reports
- Invoice register.
- Collections/payment register.
- Outstanding receivables and aging.
- Refund register.
- Expense register.
- Partner payable/settlement register.
- Revenue by service category.
- Monthly income and expense summary.
- Cash/bank movement summary where reliable.
- Tax summary only after CA-reviewed configuration.
- Trial balance/profit-and-loss/balance sheet only if a balanced, complete accounting ledger has actually been implemented and validated.

Reports must disclose date range, currency, data completeness and filters. Never present estimates as audited figures.

## 15. Tax and statutory configuration

Tax treatment is not a generic percentage setting. It may depend on:
- Supplier and recipient legal status.
- Nature and place of supply.
- Service classification.
- Registration status.
- Invoice date and applicable rules.
- Exemptions, reverse charge or other special treatment.
- Relevant state and central requirements.

System requirements:
- Configurable tax codes with effective dates.
- Tax rule version and reviewer/approver.
- Tax calculation snapshot on each issued invoice.
- GSTIN validation workflow where available and lawful.
- TDS metadata and deduction certificates/records where applicable.
- Credit/debit note support where required.
- Exportable data for accountant review.
- Audit trail for tax configuration changes.

**Professional review required:** GST, TDS, income tax, payroll statutory contributions, invoice rules, e-invoicing and any state-specific obligations must be configured and reviewed by a qualified Indian Chartered Accountant/tax professional. Do not hardcode rates or claim statutory compliance without review. This document is not tax or legal advice.

## 16. INR and future multi-currency design

At launch:
- Only INR transactions are enabled.
- Store currency code on all monetary records.
- Use decimal-safe `NUMERIC` values.
- Define one consistent rounding policy.
- Reject non-INR amounts at API level until enabled.

Future multi-currency:
- Transaction currency.
- Functional/base currency.
- Exchange-rate source and timestamp.
- Rate approval/source metadata.
- Original amount and base-currency equivalent.
- Realized/unrealized FX differences.
- Country-specific invoice/tax rules.
- Local payment provider and settlement support.

Do not silently convert historical amounts using today's exchange rate.

## 17. Data model

Use UUID primary keys, UTC timestamps, foreign keys, immutable snapshots and decimal-safe monetary columns. Avoid floating-point types for financial values.

### 17.1 Customer and catalogue
**`billing_profiles`**
- `id`, `customer_entity_type`, `customer_entity_id`
- `legal_name`, `billing_address_id`
- `tax_registration_reference` (restricted, nullable)
- `state_code`, `billing_email`
- `status`, `verified_at`, `verified_by`
- `created_at`, `updated_at`

**`service_catalogue_items`**
- `id`, `service_code`, `name`, `description`
- `unit_of_measure`, `default_tax_code_id`
- `revenue_account_id`
- `status`, `effective_from`, `effective_until`

### 17.2 Quotes and billing sources
**`quotes`**
- `id`, `quote_reference`
- `customer_entity_type`, `customer_entity_id`
- `contract_id`, `status`
- `currency`, `subtotal`, `discount_total`, `tax_total`, `grand_total`
- `valid_until`, `approved_by`, `approved_at`
- `snapshot_json`, `created_by`, `created_at`

**`quote_lines`**
- `id`, `quote_id`, `service_catalogue_item_id`
- `description`, `quantity`, `unit`
- `unit_price`, `discount_amount`, `tax_code_id`
- `line_total`, `line_snapshot_json`

**`billing_events`**
- `id`, `source_module`, `source_entity_type`, `source_entity_id`
- `customer_entity_type`, `customer_entity_id`
- `event_type`, `billable_amount_reference`
- `contract_reference`, `approval_status`
- `approved_by`, `approved_at`
- `processed_invoice_id` (nullable)
- `created_at`

### 17.3 Invoices
**`invoices`**
- `id`, `invoice_number` (unique)
- `customer_entity_type`, `customer_entity_id`
- `billing_profile_snapshot`
- `contract_reference`, `source_module`, `source_entity_id`
- `invoice_date`, `due_date`
- `currency`, `subtotal`, `discount_total`, `tax_total`, `grand_total`
- `amount_paid`, `balance_due`
- `status`, `issued_at`, `issued_by`
- `calculation_snapshot_json`
- `document_storage_id`
- `created_by`, `created_at`, `updated_at`

**`invoice_lines`**
- `id`, `invoice_id`, `service_catalogue_item_id`
- `description`, `quantity`, `unit`
- `unit_price`, `discount_amount`, `taxable_value`
- `tax_code_snapshot`, `tax_amount`, `line_total`
- `source_reference`

**`credit_debit_notes`**
- `id`, `note_number`, `invoice_id`
- `note_type`, `reason_code`, `description`
- `subtotal_adjustment`, `tax_adjustment`, `total_adjustment`
- `status`, `approved_by`, `issued_at`
- `document_storage_id`

### 17.4 Payments
**`payment_orders`**
- `id`, `order_reference`
- `invoice_id`, `customer_entity_type`, `customer_entity_id`
- `provider`, `provider_order_id`
- `amount`, `currency`, `status`
- `idempotency_key`
- `created_at`, `expires_at`

**`payments`**
- `id`, `payment_reference`
- `invoice_id`, `payment_order_id`
- `provider`, `provider_payment_id`
- `amount`, `currency`, `status`
- `method_type`, `captured_at`
- `provider_event_reference`
- `verified_at`, `created_at`

**`payment_webhook_events`**
- `id`, `provider`, `provider_event_id`
- `event_type`, `signature_verified`
- `processing_status`, `received_at`, `processed_at`
- `safe_payload_snapshot`

**`refunds`**
- `id`, `refund_reference`, `payment_id`
- `amount`, `currency`, `reason_code`
- `status`, `provider_refund_id`
- `requested_by`, `approved_by`
- `processed_at`, `created_at`

### 17.5 Expenses and payables
**`expenses`**
- `id`, `expense_reference`
- `expense_date`, `category_id`, `vendor_reference`
- `description`, `amount`, `currency`
- `tax_metadata`, `receipt_storage_id`
- `cost_centre_id`, `status`
- `submitted_by`, `approved_by`, `created_at`

**`payables`**
- `id`, `payable_reference`
- `payee_entity_type`, `payee_entity_id`
- `source_module`, `source_reference`
- `amount`, `currency`, `status`
- `approved_by`, `approved_at`
- `created_at`

**`payable_payments`**
- `id`, `payable_id`, `payment_reference`
- `amount`, `currency`, `status`
- `settled_at`, `evidence_storage_id`

### 17.6 Ledger and reconciliation
**`chart_of_accounts`**
- `id`, `account_code`, `name`, `account_type`
- `parent_id`, `is_active`

**`journal_entries`**
- `id`, `journal_number`, `journal_date`
- `description`, `source_type`, `source_id`
- `status`, `created_by`, `approved_by`, `posted_at`

**`journal_lines`**
- `id`, `journal_entry_id`, `account_id`
- `debit_amount`, `credit_amount`, `currency`
- `customer_entity_type`, `customer_entity_id`
- `description`

**`reconciliation_runs`**
- `id`, `provider_or_bank`, `statement_reference`
- `period_start`, `period_end`
- `status`, `started_by`, `completed_by`
- `summary_json`, `created_at`

**`reconciliation_items`**
- `id`, `reconciliation_run_id`
- `internal_transaction_type`, `internal_transaction_id`
- `external_reference`, `amount`, `currency`
- `match_status`, `exception_reason`

### 17.7 Supporting tables
- `tax_codes` and `tax_code_versions`
- `invoice_number_sequences`
- `payment_provider_accounts`
- `payment_attempts`
- `invoice_events`
- `payment_events`
- `refund_events`
- `financial_approval_requests`
- `financial_audit_events`
- `accounting_periods`
- `currency_codes`
- `exchange_rate_records` (future)
- `financial_document_exports`

Use database constraints to prevent negative or inconsistent balances where appropriate. A payment allocation must not exceed the remaining invoice balance unless it is explicitly modeled as an advance/unapplied receipt. Journal entries must balance before posting.

## 18. API design

Use REST under `/api/v1`. All financial calculations and state transitions are server-side.

### 18.1 Billing profile and quotes
- `GET /finance/billing-profiles/{entityType}/{entityId}`
- `POST /finance/billing-profiles`
- `PATCH /finance/billing-profiles/{id}`
- `POST /finance/quotes`
- `GET /finance/quotes`
- `GET /finance/quotes/{id}`
- `POST /finance/quotes/{id}/submit`
- `POST /finance/quotes/{id}/approve`
- `POST /finance/quotes/{id}/send`

### 18.2 Invoices
- `POST /finance/invoices/drafts`
- `GET /finance/invoices`
- `GET /finance/invoices/{id}`
- `PATCH /finance/invoices/{id}/draft`
- `POST /finance/invoices/{id}/submit-review`
- `POST /finance/invoices/{id}/approve`
- `POST /finance/invoices/{id}/issue`
- `POST /finance/invoices/{id}/credit-notes`
- `GET /finance/invoices/{id}/document`

### 18.3 Payments and refunds
- `POST /finance/invoices/{id}/payment-orders`
- `GET /finance/payments/{id}`
- `POST /webhooks/payments/{provider}`
- `POST /finance/payments/manual`
- `POST /finance/payments/{id}/verify-manual`
- `POST /finance/payments/{id}/refund-requests`
- `POST /finance/refunds/{id}/approve`
- `GET /finance/refunds`

### 18.4 Expenses, payables and ledger
- `POST /finance/expenses`
- `GET /finance/expenses`
- `POST /finance/expenses/{id}/submit`
- `POST /finance/expenses/{id}/approve`
- `GET /finance/payables`
- `POST /finance/payables/{id}/approve`
- `POST /finance/payables/{id}/record-payment`
- `POST /finance/journals`
- `POST /finance/journals/{id}/submit`
- `POST /finance/journals/{id}/approve`
- `POST /finance/journals/{id}/post`
- `POST /finance/reconciliation-runs`
- `POST /finance/reconciliation-runs/{id}/complete`

### 18.5 API standards
- Validate all request bodies and monetary values.
- Use `NUMERIC`/decimal arithmetic in backend and database.
- Require idempotency keys for payment order creation, webhook processing, refunds and journal posting.
- Enforce approval thresholds and separation of duties.
- Use optimistic concurrency for draft edits.
- Do not accept client-supplied `paid`, `settled`, `approved` or `posted` states.
- Return safe errors without provider secrets or sensitive financial data.
- Maintain OpenAPI documentation and integration tests.

## 19. Payment and accounting UX

### 19.1 Customer portal
- Billing profile and permitted edits.
- Invoice list with status and due date.
- Invoice detail and PDF.
- Pay now for eligible outstanding invoices.
- Payment history and receipts.
- Refund request/status where policy permits.
- Downloadable statements.

### 19.2 Finance dashboard
- Receivables summary.
- Due/overdue invoices.
- Payment verification queue.
- Failed/pending payment events.
- Refund approval queue.
- Expenses awaiting review.
- Partner payables.
- Reconciliation exceptions.
- Monthly financial summaries.
- Audit and export activity.

### 19.3 Invoice editor
- Customer and billing profile.
- Source/contract reference.
- Service line items.
- Quantity, unit, price and discount.
- Tax configuration selected by authorized finance role.
- Calculation preview.
- Approval status and change history.
- Issue action only after required validations.

### 19.4 Payment detail
- Internal payment reference.
- Provider and provider reference.
- Amount/currency.
- Normalized status.
- Webhook verification state.
- Invoice allocation.
- Refund history.
- Reconciliation state.
- Audit events.

Do not show raw webhook payloads or sensitive provider metadata to general users.

## 20. Notifications

Use the central notification module for:
- Quote sent/accepted.
- Invoice issued.
- Invoice due and overdue reminders.
- Payment order created.
- Payment verified/captured.
- Payment failed.
- Refund requested/approved/processed.
- Credit/debit note issued.
- Partner commission payable/paid.
- Expense approval result.
- Reconciliation exception to finance staff.

Notifications must not include full tax identifiers, bank account details, card data or sensitive attachments. Link to authenticated pages.

## 21. Audit, security and privacy

- Server-side authorization for every finance endpoint.
- RBAC and organization-level data isolation.
- RLS as defense in depth where using Supabase.
- Separate provider secrets from source code and client bundles.
- Verify provider webhook signatures.
- Encrypt sensitive financial identifiers and mask in UI.
- Restrict invoice, payment, refund and export access.
- Record before/after snapshots for sensitive configuration and approval changes, excluding secrets.
- Immutable posted journal and issued invoice history.
- Audit manual payment verification, refund, write-off, adjustment, invoice issue and settlement.
- Never log card details, CVV, OTP, passwords, bank credentials or full secret tokens.
- Rate-limit payment and refund endpoints.
- Use secure private document storage and short-lived signed URLs.
- Apply backup, recovery and retention policies.
- Require MFA for privileged finance/admin roles where supported.
- Maintain incident response and payment-provider escalation procedures.

## 22. Reconciliation and period close

### 22.1 Payment reconciliation
Compare:
- Internal payment reference.
- Provider order/payment/refund references.
- Gross amount, fees and net settlement where available.
- Currency.
- Event/settlement date.
- Bank settlement reference.

Classify:
- Matched.
- Missing internally.
- Missing externally.
- Amount mismatch.
- Duplicate.
- Pending settlement.
- Refund mismatch.
- Needs manual review.

Never auto-resolve mismatches without an approved rule and traceable evidence.

### 22.2 Period close
Progressively support:
- Period open/closed state.
- Outstanding approvals.
- Unreconciled transactions.
- Draft journal review.
- Accountant sign-off.
- Locking posted periods.
- Controlled reopening with reason and audit.

MVP may use a manual close checklist if full accounting ledger capability is not yet implemented.

## 23. Analytics and reports

MVP:
- Invoice totals by period and service.
- Paid vs outstanding.
- Receivables aging.
- Payment success/failure/pending counts.
- Refund totals.
- Expenses by category/department.
- Partner commission payable/paid.
- Revenue by customer/service, where source data is reliable.
- Reconciliation status.

Advanced:
- Cash-flow forecast.
- Budget vs actual.
- Profitability by service/customer.
- Multi-entity consolidated reporting.
- FX exposure.
- Tax reports after CA validation.

Every report must state its data basis, date range, currency and whether it is operational or accountant-validated. Do not call reports audited unless independently audited.

## 24. Testing and acceptance criteria

### 24.1 Unit tests
- Invoice line, discount, tax and rounding calculations.
- Currency validation.
- Invoice balance calculation.
- Payment allocation and partial payment.
- Refundable amount and duplicate refund prevention.
- Commission payable validation.
- Journal debit/credit balancing.
- Period lock validation.
- Approval threshold and separation-of-duties rules.

### 24.2 Integration tests
- Approved placement event → invoice draft.
- Approved staffing timesheet → billable event → invoice.
- Training enrollment fee → invoice/payment.
- Invoice → provider order → verified webhook → payment record.
- Duplicate/out-of-order webhook idempotency.
- Partial and full payment.
- Refund request → approval → provider result.
- Manual bank transfer → verification → reconciliation.
- Expense → approval.
- Partner payable → payment tracking.
- Journal post → immutable ledger record.
- Customer A cannot view Customer B's financial records.

### 24.3 Security tests
- Browser cannot set invoice total or payment status.
- Forged webhook signature is rejected.
- Replayed webhook does not create duplicate payment.
- Payment amount/currency mismatch is rejected.
- Unauthorized user cannot issue invoice, approve refund or post journal.
- Customer cannot access another organization's invoice by changing IDs.
- Sensitive tax/bank details are masked and permission-restricted.
- Provider secrets never appear in frontend bundles or logs.

### 24.4 Acceptance criteria
1. Finance can create, review, approve and issue an invoice from an authorized billing source.
2. Issued invoice snapshot and number are preserved.
3. Customer can view only its own invoices and permitted payment history.
4. Payment order is created server-side for the outstanding amount.
5. Payment is marked successful only after verified provider evidence.
6. Duplicate webhooks are idempotent.
7. Partial payment and outstanding balance work correctly.
8. Refund requires approval and is traceable to original payment.
9. Manual payments require verification.
10. Finance can reconcile provider/bank references.
11. Expenses and partner payables have approval history.
12. Posted journal entries are balanced and immutable, if ledger posting is enabled.
13. Reports enforce role-based access.
14. All monetary calculations use decimal-safe arithmetic.
15. Critical tests, lint, typecheck and production build pass.

## 25. Phased implementation roadmap

### Phase 1 — Billing foundation
- Billing profiles.
- Service catalogue.
- Quote/contract references.
- Invoice draft/review/approval/issue.
- Invoice PDF and customer invoice view.
- INR-only validation.

### Phase 2 — Payment collection
- Razorpay sandbox integration.
- Server-side order creation.
- Verified webhooks.
- Payment records and receipts.
- Partial payment and failed payment handling.
- Manual transfer records.

### Phase 3 — Finance operations
- Refund workflow.
- Receivables aging and reminders.
- Expense records and approvals.
- Partner commission payable integration.
- Reconciliation tools and reports.

### Phase 4 — Accounting readiness
- Accountant-reviewed chart of accounts.
- Double-entry journal model.
- Period close and lock.
- Tax metadata/export.
- UAT, security review and professional sign-off.

### Future enhancements
- Staffing recurring invoices.
- Subscription/retainer billing.
- Automated payment reminders and approved recurring collection.
- Advanced accounting/ERP integrations.
- Multi-currency and FX.
- Country-specific billing/tax modules.
- Automated settlement workflows with strict controls.

## 26. Implementation instructions for Claude Code

Before implementation:
1. Inspect repository, existing finance-related code and project documents.
2. Identify canonical customer, contract, placement, staffing, training, partner, payroll and notification references.
3. Inspect current Supabase schema, RLS, secrets management and deployment setup.
4. Verify current Razorpay API/webhook documentation and account configuration before coding provider-specific behavior.
5. Produce a dependency map, data-flow diagram and phased plan.
6. Identify all decisions requiring accountant/owner approval.

Implementation order:
1. Define finance domain boundaries and permission matrix.
2. Create migrations, constraints, indexes and invoice/payment event models.
3. Implement billing profile and service catalogue.
4. Implement quote and billing authorization flow.
5. Implement invoice calculations, snapshots and PDF generation.
6. Implement provider order creation and webhook verification in sandbox.
7. Implement payment allocation, refunds and manual payment review.
8. Implement expense and partner payable integration.
9. Implement reconciliation and reports.
10. Implement ledger only to the level approved by accounting review.
11. Add notifications, audit, localization and accessible UI.
12. Add unit, integration, webhook, RLS, security and end-to-end tests.
13. Run lint, typecheck, tests and production build.
14. Document secrets, provider setup, migrations, approvals and finance runbooks.

### Non-negotiable engineering rules
- Use strict TypeScript and existing project conventions.
- Never use floating-point arithmetic for money.
- Never trust client totals, tax amounts, payment state or approval state.
- Never mark a payment successful based only on browser redirect.
- Verify webhook signatures and deduplicate events.
- Never store card credentials or payment secrets.
- Use immutable snapshots for issued invoices and posted journals.
- Use credit/debit notes and reversal entries rather than destructive edits.
- Require explicit approval for refunds, adjustments and manual settlements.
- Keep INR-only enforcement until multi-currency is fully implemented.
- Do not hardcode tax rates or claim statutory compliance without CA review.
- Do not duplicate payroll or partner commission calculations.
- Do not seed production with fake transactions.
- Keep paid integrations disabled until owner approval and credentials are configured.

### Claude Code master prompt

> Implement the YCS Payments, Billing & Accounting module according to this specification and the existing project architecture. First inspect the repository and identify reusable customer, contract, placement, staffing, training, partner, payroll, notification, storage, RBAC and audit services. Do not duplicate source-of-truth records. Verify current Razorpay documentation and account settings before implementing provider-specific behavior.
>
> Build billing profiles, service catalogue, approved billing events, quotes, invoice lifecycle, immutable invoice snapshots, PDF generation, INR-only payment collection, server-side provider order creation, verified idempotent webhooks, payment allocation, manual payment review, refund approvals, expense tracking, partner payable integration and reconciliation. Implement double-entry ledger functionality only if its scope is approved and accounting review confirms the model.
>
> All financial calculations must use decimal-safe server-side arithmetic. Never trust client-provided totals or payment status. Never mark a payment paid from a frontend redirect. Never store card credentials, CVV, UPI PIN or provider secrets in client code. Enforce organization-level access and strict finance RBAC. Preserve immutable financial history and use credit/debit notes or reversal entries for corrections.
>
> Keep tax configuration data-driven and disabled from production assumptions until reviewed by a qualified Indian CA. Do not claim statutory compliance. Add unit, integration, webhook, RLS, security and end-to-end tests. Run lint, typecheck, all relevant tests and production build. Report migrations, environment variables, provider setup, approval requirements, test results and known limitations. Do not claim completion for unimplemented or untested functionality.

## 27. Legal, tax and professional review

This document is a technical/product blueprint, not legal, tax, audit or accounting advice. Before production use, obtain qualified Indian Chartered Accountant and legal review for:
- GST registration, classification, place of supply, tax rates and invoice requirements.
- TDS applicability, rates, timing, certificates and reporting.
- Income recognition and accounting treatment.
- Payroll-related statutory contributions and deductions.
- Partner commission and vendor payable tax treatment.
- Refund, credit note, debit note and cancellation policy.
- E-invoicing/e-way bill applicability.
- Payment-provider terms, settlement, disputes and chargebacks.
- Data protection and financial record retention.

Do not assume YCS is the employer of record for every staffing arrangement. Employment, payroll and statutory responsibilities depend on the actual operating model and signed contract. The finance module must reflect reviewed contractual responsibilities rather than infer them.

---

**End of Document 16 — Payments, Billing & Accounting**
