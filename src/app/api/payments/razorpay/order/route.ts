import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetInvoiceById,
  dbListScopedPaymentOrders,
  dbResolveActiveEmployerOrgIds,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  dbFindOpenPaymentOrderForInvoice,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import { createRazorpayGatewayOrder } from "@/lib/payments/razorpay";
import {
  captureWorkspaceSnapshot,
  createPaymentOrderForInvoice,
  findOpenPaymentOrderForInvoice,
  getActiveEmployerOrganizationIds,
  getInvoiceById,
  getLatestAuditLogs,
  hasEmployerOrganizationAccess,
  listScopedPaymentOrders,
  restoreWorkspaceSnapshot,
} from "@/modules/platform/store";
import type { SearchSessionScope } from "@/modules/platform/types";

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (session.role === "candidate") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    const dbResult = await dbListScopedPaymentOrders(scope);
    if (dbResult.configured) {
      return NextResponse.json({ paymentOrders: dbResult.paymentOrders });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const orders = listScopedPaymentOrders(scope);
  return NextResponse.json({ paymentOrders: orders });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const isPrivileged = hasAllowedRole(session, ["staff", "admin"]);
  const isActiveEmployerAccount =
    session.role === "employer" && session.accountStatus === "active";

  if (!isPrivileged && !isActiveEmployerAccount) {
    return NextResponse.json(
      {
        error:
          "Only verified employer organizations or YCS finance staff may initiate invoice payments.",
      },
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

  const scope = toSessionScope(session);
  let dbConfigured = false;
  let invoice: ReturnType<typeof getInvoiceById> = null;

  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const [invRes, activeOrgIds] = await Promise.all([
        dbGetInvoiceById(invoiceId),
        !isPrivileged ? dbResolveActiveEmployerOrgIds(scope) : Promise.resolve([]),
      ]);

      if (!isPrivileged && activeOrgIds.length === 0) {
        return NextResponse.json(
          {
            error:
              "Only verified employer organizations or YCS finance staff may initiate invoice payments.",
          },
          { status: 403 },
        );
      }

      invoice = invRes.invoice;
      if (!invoice) {
        return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
      }
      if (!isPrivileged && (!invoice.organizationId || !activeOrgIds.includes(invoice.organizationId))) {
        return NextResponse.json(
          {
            error:
              "You may only initiate checkout for invoices belonging to your organization.",
          },
          { status: 403 },
        );
      }
    } else {
      if (!isPrivileged && getActiveEmployerOrganizationIds(scope).size === 0) {
        return NextResponse.json(
          {
            error:
              "Only verified employer organizations or YCS finance staff may initiate invoice payments.",
          },
          { status: 403 },
        );
      }

      invoice = getInvoiceById(invoiceId);
      if (!invoice) {
        return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
      }

      if (!isPrivileged && !hasEmployerOrganizationAccess(scope, invoice.organizationId)) {
        return NextResponse.json(
          {
            error:
              "You may only initiate checkout for invoices belonging to your organization.",
          },
          { status: 403 },
        );
      }
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (invoice.status !== "Issued" && invoice.status !== "Overdue") {
    return NextResponse.json(
      { error: `Invoices in ${invoice.status} state are not payable via checkout.` },
      { status: 409 },
    );
  }

  const authoritativeAmountPaise = Math.round(invoice.totalInr * 100);
  let existingOpenOrder: Awaited<ReturnType<typeof dbFindOpenPaymentOrderForInvoice>> = null;
  try {
    existingOpenOrder = dbConfigured
      ? await dbFindOpenPaymentOrderForInvoice(invoice.id, authoritativeAmountPaise)
      : findOpenPaymentOrderForInvoice(invoice.id, authoritativeAmountPaise);
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (existingOpenOrder) {
    return NextResponse.json(
      {
        paymentOrder: existingOpenOrder,
        checkoutKeyId: process.env.RAZORPAY_KEY_ID?.trim() || "rzp_test_ycs_preview",
        idempotentReuse: true,
        confirmationPolicy:
          "Payment completion is confirmed solely by signed Razorpay webhook delivery.",
      },
      { status: 200 },
    );
  }

  const gatewayResult = await createRazorpayGatewayOrder({
    invoiceNumber: invoice.invoiceNumber,
    amountPaise: authoritativeAmountPaise,
  });

  if (!gatewayResult.ok) {
    return NextResponse.json({ error: gatewayResult.error }, { status: 502 });
  }

  const snapshot = captureWorkspaceSnapshot(["paymentOrders", "auditLogs"]);
  const order = createPaymentOrderForInvoice({
    invoice,
    razorpayOrderId: gatewayResult.razorpayOrderId,
    amountPaise: gatewayResult.amountPaise,
    receipt: gatewayResult.receipt,
    mode: gatewayResult.mode,
    skipStoreInsert: dbConfigured,
  });

  try {
    await syncMutationBundleToPostgres({
      invoice,
      paymentOrder: order,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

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
