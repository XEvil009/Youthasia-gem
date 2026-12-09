import { NextRequest, NextResponse } from "next/server";
import {
  createInvoice,
  listInvoices,
  updateInvoice,
} from "@/modules/platform/store";
import type { InvoiceStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly InvoiceStatus[] = [
  "Draft",
  "Issued",
  "Paid",
  "Overdue",
];

export async function GET() {
  return NextResponse.json({ invoices: listInvoices() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createInvoice(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ invoice: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: { id?: unknown; status?: unknown; paymentReference?: unknown };
  try {
    body = (await request.json()) as {
      id?: unknown;
      status?: unknown;
      paymentReference?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string" ? (body.status as InvoiceStatus) : undefined;
  const paymentReference =
    typeof body.paymentReference === "string" ? body.paymentReference : undefined;

  if (!id || (status && !ALLOWED_STATUSES.includes(status))) {
    return NextResponse.json(
      { error: "Valid invoice id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateInvoice(id, { status, paymentReference });
  if (!updated) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  return NextResponse.json({ invoice: updated });
}
