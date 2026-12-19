import "server-only";

import { executeParameterizedSql, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { mapJobRow, mapBlogRow } from "./mappers";
import type { BlogArticleRecord, YcsJob } from "@/modules/platform/types";
/* ==================== PUBLIC CATALOG & BLOG QUERIES ==================== */

export async function dbListJobs(options: {
  includeUnpublished: boolean;
}): Promise<{ configured: boolean; jobs: YcsJob[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, jobs: [] };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
              work_mode, employment_type, experience_level, experience_range,
              salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
              published_at, closing_date, status, summary, responsibilities,
              qualifications, required_documents, featured
       FROM private.ycs_jobs
       ORDER BY published_at DESC, id ASC`
    : `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
              work_mode, employment_type, experience_level, experience_range,
              salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
              published_at, closing_date, status, summary, responsibilities,
              qualifications, required_documents, featured
       FROM private.ycs_jobs
       WHERE status = 'Published'
       ORDER BY published_at DESC, id ASC`;
  const res = await executeParameterizedSql(sql, [], { operation: "list_jobs" });
  return {
    configured: true,
    jobs: res.ok ? res.rows.map(mapJobRow) : [],
  };
}

export async function dbGetPublishedJobBySlug(
  slug: string,
): Promise<{ configured: boolean; job: YcsJob | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, job: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
            work_mode, employment_type, experience_level, experience_range,
            salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
            published_at, closing_date, status, summary, responsibilities,
            qualifications, required_documents, featured
     FROM private.ycs_jobs
     WHERE slug = $1 AND status = 'Published'
     LIMIT 1`,
    [slug],
    { operation: "get_published_job_by_slug" },
  );
  return {
    configured: true,
    job: res.ok && res.rows[0] ? mapJobRow(res.rows[0]) : null,
  };
}

export async function dbGetJobById(
  id: string,
): Promise<{ configured: boolean; job: YcsJob | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, job: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
            work_mode, employment_type, experience_level, experience_range,
            salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
            published_at, closing_date, status, summary, responsibilities,
            qualifications, required_documents, featured
     FROM private.ycs_jobs
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_job_by_id" },
  );
  return {
    configured: true,
    job: res.ok && res.rows[0] ? mapJobRow(res.rows[0]) : null,
  };
}

export async function dbListBlogArticles(options: {
  includeUnpublished: boolean;
}): Promise<{ configured: boolean; articles: BlogArticleRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, articles: [] };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       ORDER BY published_at DESC`
    : `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE status = 'published'
       ORDER BY published_at DESC`;
  const res = await executeParameterizedSql(sql, [], { operation: "list_blog_articles" });
  return {
    configured: true,
    articles: res.ok ? res.rows.map(mapBlogRow) : [],
  };
}

export async function dbGetBlogArticleBySlug(
  slug: string,
  options: { includeUnpublished: boolean },
): Promise<{ configured: boolean; article: BlogArticleRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, article: null };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE slug = $1
       LIMIT 1`
    : `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE slug = $1 AND status = 'published'
       LIMIT 1`;
  const res = await executeParameterizedSql(sql, [slug], {
    operation: "get_blog_article_by_slug",
  });
  return {
    configured: true,
    article: res.ok && res.rows[0] ? mapBlogRow(res.rows[0]) : null,
  };
}

export async function dbGetBlogArticleById(
  id: string,
): Promise<{ configured: boolean; article: BlogArticleRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, article: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, category, summary, author_name, author_role,
            published_at, read_time_label, status, featured, blocks,
            created_at, updated_at
     FROM private.ycs_blog_articles
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_blog_article_by_id" },
  );
  return {
    configured: true,
    article: res.ok && res.rows[0] ? mapBlogRow(res.rows[0]) : null,
  };
}

