import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbGetBlogArticleBySlug } from "@/lib/database/scoped-queries";
import { buildBlogPostingSchema } from "@/lib/seo/structured-data";
import { getBlogArticleBySlug } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

async function loadPublishedBlogArticle(slug: string) {
  const dbRes = await dbGetBlogArticleBySlug(slug, { includeUnpublished: false });
  return dbRes.configured
    ? dbRes.article
    : getBlogArticleBySlug(slug, { includeUnpublished: false });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadPublishedBlogArticle(slug);
  if (!article) {
    return { title: "Article Not Found" };
  }
  return {
    title: article.title,
    description: article.summary,
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.summary,
      publishedTime: article.publishedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.summary,
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await loadPublishedBlogArticle(slug);

  if (!article) {
    notFound();
  }

  const blogSchema = buildBlogPostingSchema(article);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <JsonLd data={blogSchema} />
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-[820px] px-5 py-12 sm:px-8 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-[var(--ycs-color-muted)]">
            <Link href="/" className="hover:underline underline-offset-4">
              Home
            </Link>
            <span aria-hidden="true"> / </span>
            <Link href="/blog" className="hover:underline underline-offset-4">
              Insights
            </Link>
            <span aria-hidden="true"> / </span>
            <span className="text-[var(--ycs-color-primary)]">{article.category}</span>
          </nav>

          <header className="mt-6 border-b border-[var(--ycs-color-border)] pb-8">
            <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
              <span>{article.category}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono-tabular">{article.publishedAt}</span>
              <span aria-hidden="true"> · </span>
              <span>{article.readTimeLabel}</span>
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
              {article.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
              {article.summary}
            </p>
            <p className="mt-4 text-xs text-[var(--ycs-color-muted)]">
              Prepared by{" "}
              <span className="font-semibold text-[var(--ycs-color-primary)]">
                {article.authorName}
              </span>{" "}
              · {article.authorRole}
            </p>
          </header>

          <div className="mt-8 space-y-6 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-10">
            {article.blocks.map((block, idx) => {
              if (block.type === "heading") {
                return (
                  <h2
                    key={idx}
                    className="pt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "list") {
                return (
                  <ul
                    key={idx}
                    className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--ycs-color-text)]"
                  >
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p
                  key={idx}
                  className="text-base leading-relaxed text-[var(--ycs-color-text)]"
                >
                  {block.text}
                </p>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ycs-color-border)] pt-6 text-xs">
            <Link
              href="/blog"
              className="font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
            >
              Back to all Insights
            </Link>
            <Link
              href="/for-employers"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
            >
              <span>Discuss a hiring or workforce requirement</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
