import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import {
  createBlogArticle,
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
  const session = await resolveRequestSession(request);
  const canViewAll =
    session !== null && hasAllowedRole(session, ["staff", "admin"]);

  return NextResponse.json({
    articles: listBlogArticles({ includeUnpublished: canViewAll }),
  });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may author articles." },
      { status: 403 },
    );
  }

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

  return NextResponse.json({ article: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may update article status." },
      { status: 403 },
    );
  }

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

  return NextResponse.json({ article: updated });
}
