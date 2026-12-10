import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncBlogArticleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createBlogArticle,
  getLatestAuditLogs,
  listBlogArticles,
  updateBlogArticleStatus,
} from "@/modules/platform/store";
import type { BlogArticleStatus } from "@/modules/platform/types";

const ALLOWED_BLOG_STATUSES: readonly BlogArticleStatus[] = [
  "draft",
  "in_review",
  "published",
  "archived",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const session = await resolveRequestSession(request);
  const canViewAll =
    session !== null &&
    session.emailVerified &&
    session.accountStatus === "active" &&
    hasAllowedRole(session, ["staff", "admin"]);

  return NextResponse.json({
    articles: listBlogArticles({ includeUnpublished: canViewAll }),
  });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may author articles.",
  });
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createBlogArticle({
    ...body,
    authorName:
      typeof body.authorName === "string" && body.authorName.trim()
        ? body.authorName
        : session.fullName,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncBlogArticleToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ article: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may update article status.",
  });
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const status =
    typeof body.status === "string" ? (body.status as BlogArticleStatus) : null;

  if (!id || !status || !ALLOWED_BLOG_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid article id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateBlogArticleStatus(
    id,
    status,
    session.role === "admin" ? "Admin Editor" : "Staff Editor",
  );
  if (!updated) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }

  await syncBlogArticleToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ article: updated });
}
