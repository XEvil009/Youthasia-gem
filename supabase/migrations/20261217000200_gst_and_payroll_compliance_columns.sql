-- Add GST tax invoice jurisdiction/split columns and Indian statutory payroll breakdown metadata
ALTER TABLE private.ycs_invoices
  ADD COLUMN IF NOT EXISTS sac_code TEXT NOT NULL DEFAULT '998519',
  ADD COLUMN IF NOT EXISTS seller_state TEXT NOT NULL DEFAULT 'West Bengal',
  ADD COLUMN IF NOT EXISTS place_of_supply_state TEXT NOT NULL DEFAULT 'West Bengal',
  ADD COLUMN IF NOT EXISTS buyer_gstin TEXT,
  ADD COLUMN IF NOT EXISTS gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS cgst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_regime TEXT NOT NULL DEFAULT 'INTRA_STATE';

UPDATE private.ycs_invoices
SET
  cgst_inr = ROUND((gst_inr / 2.0)::numeric, 2),
  sgst_inr = gst_inr - ROUND((gst_inr / 2.0)::numeric, 2),
  igst_inr = 0
WHERE cgst_inr = 0 AND sgst_inr = 0 AND igst_inr = 0 AND gst_inr > 0 AND tax_regime = 'INTRA_STATE';

ALTER TABLE private.ycs_payroll_runs
  ADD COLUMN IF NOT EXISTS statutory_breakdown JSONB;
