import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  buildBlogPostingSchema,
  buildJobPostingSchema,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { YCS_JOBS } from "./data";
import {
  createBlogArticle,
  getBlogArticleBySlug,
  listBlogArticles,
  updateBlogArticleStatus,
} from "./store";

describe("Blog CMS workflow & editorial visibility", () => {
  it("hides non-published drafts and in_review posts from public readers", () => {
    const publicArticles = listBlogArticles({ includeUnpublished: false });
    const allArticles = listBlogArticles({ includeUnpublished: true });

    expect(allArticles.length).toBeGreaterThan(publicArticles.length);
    expect(publicArticles.every((a) => a.status === "published")).toBe(true);
    expect(
      getBlogArticleBySlug("gst-payroll-cohort-curriculum-draft-review", {
        includeUnpublished: false,
      }),
    ).toBeNull();
  });

  it("validates structured article creation and promotes draft to published", () => {
    const invalid = createBlogArticle({
      title: "Bad",
      summary: "Too short",
      bodyText: "",
    });
    expect(invalid.ok).toBe(false);

    const created = createBlogArticle({
      title: "Regional Staffing Compliance Briefing 2026",
      category: "Workforce & Payroll",
      summary:
        "Clear verification and INR payroll documentation standards for West Bengal industrial hubs.",
      bodyText:
        "First structured paragraph detailing worksite supervision rules.\n\nSecond paragraph confirming INR attendance reconciliation.",
      status: "draft",
    });

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.record.status).toBe("draft");
    expect(
      getBlogArticleBySlug(created.record.slug, { includeUnpublished: false }),
    ).toBeNull();

    const published = updateBlogArticleStatus(created.record.id, "published");
    expect(published?.status).toBe("published");
    expect(
      getBlogArticleBySlug(created.record.slug, { includeUnpublished: false })
        ?.title,
    ).toBe("Regional Staffing Compliance Briefing 2026");

    // Clean up archived article after test
    updateBlogArticleStatus(created.record.id, "archived");
  });
});

describe("Technical SEO, Sitemap, Robots & JSON-LD guards", () => {
  it("excludes closed, non-published, or expired vacancies from JobPosting JSON-LD", () => {
    const sample = YCS_JOBS[0]!;
    const activeSchema = buildJobPostingSchema(sample, "2026-12-10");
    expect(activeSchema).not.toBeNull();
    expect(activeSchema?.["@type"]).toBe("JobPosting");

    const pausedSchema = buildJobPostingSchema(
      { ...sample, status: "Paused" },
      "2026-12-10",
    );
    expect(pausedSchema).toBeNull();

    const expiredSchema = buildJobPostingSchema(
      { ...sample, closingDate: "2026-12-01" },
      "2026-12-10",
    );
    expect(expiredSchema).toBeNull();
  });

  it("emits BlogPosting JSON-LD only for published articles and escapes script breakouts", () => {
    const draft = listBlogArticles({ includeUnpublished: true }).find(
      (item) => item.status !== "published",
    );
    expect(draft).toBeDefined();
    expect(buildBlogPostingSchema(draft!)).toBeNull();

    const serialized = serializeJsonLd({
      headline: "</script><script>alert(1)</script>",
    });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
  });

  it("excludes private portal, auth, API, and unpublished pages from sitemap and robots", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls.some((u) => u.endsWith("/about"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/industries"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/partners"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/faq"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/cookie-policy"))).toBe(true);

    expect(urls.some((u) => u.includes("/portal"))).toBe(false);
    expect(urls.some((u) => u.includes("/login"))).toBe(false);
    expect(urls.some((u) => u.includes("/api"))).toBe(false);
    expect(
      urls.some((u) => u.includes("gst-payroll-cohort-curriculum-draft-review")),
    ).toBe(false);

    const robotsConfig = robots();
    const firstRule = Array.isArray(robotsConfig.rules)
      ? robotsConfig.rules[0]
      : robotsConfig.rules;
    expect(firstRule?.disallow).toEqual(
      expect.arrayContaining(["/portal", "/login", "/api"]),
    );
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
