import type { MetadataRoute } from "next";
import { hydrateDomainsFromPostgres } from "@/lib/database/ycs-repository";
import { getSiteBaseUrl } from "@/lib/seo/structured-data";
import { YCS_INDUSTRIES, YCS_SERVICES } from "@/modules/platform/data";
import { listBlogArticles, listJobs } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await hydrateDomainsFromPostgres(["jobs", "blog"]);
  const baseUrl = getSiteBaseUrl();
  const todayIso = new Date().toISOString().slice(0, 10);

  const staticPaths = [
    "",
    "/about",
    "/services",
    "/industries",
    "/for-job-seekers",
    "/for-employers",
    "/corporate-solutions",
    "/recruitment-process",
    "/jobs",
    "/training",
    "/partners",
    "/blog",
    "/faq",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/cookie-policy",
    "/accessibility",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: path === "" || path === "/jobs" || path === "/blog" ? "daily" : "weekly",
    priority: path === "" ? 1.0 : path === "/jobs" || path === "/services" ? 0.9 : 0.7,
  }));

  const serviceEntries: MetadataRoute.Sitemap = YCS_SERVICES.map((service) => ({
    url: `${baseUrl}/services/${service.slug}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const industryEntries: MetadataRoute.Sitemap = YCS_INDUSTRIES.map((industry) => ({
    url: `${baseUrl}/industries/${industry.slug}`,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const activeJobs = listJobs().filter(
    (job) => job.status === "Published" && job.closingDate >= todayIso,
  );
  const jobEntries: MetadataRoute.Sitemap = activeJobs.map((job) => ({
    url: `${baseUrl}/jobs/${job.slug}`,
    lastModified: job.publishedAt,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const publishedPosts = listBlogArticles({ includeUnpublished: false });
  const blogEntries: MetadataRoute.Sitemap = publishedPosts.map((article) => ({
    url: `${baseUrl}/blog/${article.slug}`,
    lastModified: article.updatedAt,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [
    ...staticEntries,
    ...serviceEntries,
    ...industryEntries,
    ...jobEntries,
    ...blogEntries,
  ];
}
