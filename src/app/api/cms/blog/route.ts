import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  dbGetBlogArticleById,
  dbListBlogArticles,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createBlogArticle,
  getLatestAuditLogs,
  listBlogArticles,
  restoreWorkspaceSnapshot,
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
  const session = await resolveRequestSession(request);
  const canViewAll =
    session !== null &&
    session.emailVerified &&
    session.accountStatus === "active" &&
    hasAllowedRole(session, ["staff", "admin"]);

  try {
    const dbRes = await dbListBlogArticles({ includeUnpublished: canViewAll });
    if (dbRes.configured) {
      return NextResponse.json({ articles: dbRes.articles });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({
    articles: listBlogArticles({ includeUnpublished: canViewAll }),
  });
}

export async function POST(request: NextRequest) {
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

  let dbConfigured = false;
  let existingSlugsOverride: string[] | undefined;
  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const dbRes = await dbListBlogArticles({ includeUnpublished: true });
      existingSlugsOverride = dbRes.articles.map((a) => a.slug);
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["blogArticles", "auditLogs"]);
  const result = createBlogArticle({
    ...body,
    authorName:
      typeof body.authorName === "string" && body.authorName.trim()
        ? body.authorName
        : session.fullName,
    ...(dbConfigured
      ? { existingSlugsOverride, skipStoreInsert: true }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      blogArticle: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ article: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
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

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetBlogArticleById>>["article"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetBlogArticleById(id)).article;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["blogArticles", "auditLogs"]);
  const updated = updateBlogArticleStatus(
    id,
    status,
    session.role === "admin" ? "Admin Editor" : "Staff Editor",
    targetOverride,
  );
  if (!updated) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      blogArticle: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ article: updated });
}
