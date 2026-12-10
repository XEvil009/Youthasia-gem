import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import { syncPaymentEventToPostgres } from "@/lib/database/ycs-repository";
import { createRazorpayGatewayOrder } from "@/lib/payments/razorpay";
import {
  createPaymentOrderForInvoice,
  getInvoiceById,
  listScopedPaymentOrders,
} from "@/modules/platform/store";
import type { SearchSessionScope } from "@/modules/platform/types";

function toSessionScope(session: {
  email: string;
  role: "candidate" | "employer" | "staff" | "admin";
  accountStatus: "active" | "pending_review" | "suspended";
  organizationName: string;
}): SearchSessionScope {
  return {
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    organizationName: session.organizationName,
  };
}

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }
  if (session.role === "candidate") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const orders = listScopedPaymentOrders(toSessionScope(session));
  return NextResponse.json({ paymentOrders: orders });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }

  const isPrivileged = hasAllowedRole(session, ["staff", "admin"]);
  const isActiveEmployer =
    session.role === "employer" &&
    session.accountStatus === "active" &&
    session.organizationName.trim().length > 0;

  if (!isPrivileged && !isActiveEmployer) {
    return NextResponse.json(
      { error: "Only verified employer organizations or YCS finance staff may initiate invoice payments." },
      { status: 403 },
    );
  }

  let body: { invoiceId?: unknown };
  try {
    body = (await request.json()) as { invoiceId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const invoiceId = typeof body.invoiceId === "string" ? body.invoiceId.trim() : "";
  if (!invoiceId) {
    return NextResponse.json({ error: "Valid invoiceId is required." }, { status: 400 });
  }

  const invoice = getInvoiceById(invoiceId);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  if (!isPrivileged) {
    if (
      invoice.clientOrganization.trim().toLowerCase() !==
      session.organizationName.trim().toLowerCase()
    ) {
      return NextResponse.json(
        { error: "You may only initiate checkout for invoices belonging to your organization." },
        { status: 403 },
      );
    }
  }

  if (invoice.status !== "Issued" && invoice.status !== "Overdue") {
    return NextResponse.json(
      { error: `Invoices in ${invoice.status} state are not payable via checkout.` },
      { status: 409 },
    );
  }

  const authoritativeAmountPaise = Math.round(invoice.totalInr * 100);
  const gatewayResult = await createRazorpayGatewayOrder({
    invoiceNumber: invoice.invoiceNumber,
    amountPaise: authoritativeAmountPaise,
  });

  if (!gatewayResult.ok) {
    return NextResponse.json({ error: gatewayResult.error }, { status: 502 });
  }

  const order = createPaymentOrderForInvoice({
    invoice,
    razorpayOrderId: gatewayResult.razorpayOrderId,
    amountPaise: gatewayResult.amountPaise,
    receipt: gatewayResult.receipt,
    mode: gatewayResult.mode,
  });

  await syncPaymentEventToPostgres(order, invoice);

  return NextResponse.json(
    {
      paymentOrder: order,
      checkoutKeyId: gatewayResult.checkoutKeyId,
      confirmationPolicy:
        "Payment completion is confirmed solely by signed Razorpay webhook delivery.",
    },
    { status: 201 },
  );
}
