import type { Metadata } from "next";
import { BlogDirectory } from "@/components/blog-directory";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbListBlogArticles } from "@/lib/database/scoped-queries";
import { listBlogArticles } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights & Workforce Briefings",
  description:
    "Guidance on verified hiring mandates, candidate onboarding readiness, contract staffing governance, and INR payroll practices from Youthasia Consultancy Services.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  const dbRes = await dbListBlogArticles({ includeUnpublished: false });
  const publishedArticles = dbRes.configured
    ? dbRes.articles
    : listBlogArticles({ includeUnpublished: false });

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                YCS Editorial &amp; Briefings
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Workforce Insights &amp; Governance Notes
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Practical briefings on employer mandate verification, candidate screening transparency, and compliant staffing operations across West Bengal and India.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[var(--ycs-color-surface)] py-12 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <BlogDirectory initialArticles={publishedArticles} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
