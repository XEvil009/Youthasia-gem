import type {
  BlogArticleRecord,
  YcsFaqItem,
  YcsJob,
} from "@/modules/platform/types";

export function getSiteBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "";
  const cleaned = configured.trim().replace(/\/+$/, "");
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return "https://youthasiaconsultancy.com";
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function buildOrganizationSchema() {
  const baseUrl = getSiteBaseUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: "Youthasia Consultancy Services",
        alternateName: "YCS",
        url: baseUrl,
        description:
          "Recruitment agency, executive search, staffing solutions, HR advisory, and workforce readiness training across West Bengal and India.",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Kolkata",
          addressRegion: "West Bengal",
          addressCountry: "IN",
        },
        areaServed: [
          { "@type": "State", name: "West Bengal" },
          { "@type": "Country", name: "India" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: "Youthasia Consultancy Services",
        publisher: { "@id": `${baseUrl}/#organization` },
        inLanguage: ["en", "bn", "hi"],
      },
    ],
  };
}

function mapSchemaEmploymentType(
  type: YcsJob["employmentType"],
): string {
  switch (type) {
    case "Permanent":
    case "Full-time":
      return "FULL_TIME";
    case "Part-time":
      return "PART_TIME";
    case "Contract":
      return "CONTRACTOR";
    case "Temporary":
      return "TEMPORARY";
    case "Internship":
      return "INTERN";
  }
}

export function buildJobPostingSchema(
  job: YcsJob,
  todayIso: string = new Date().toISOString().slice(0, 10),
): Record<string, unknown> | null {
  if (job.status !== "Published" || job.closingDate < todayIso) {
    return null;
  }

  const baseUrl = getSiteBaseUrl();
  const unitText =
    job.compensationPeriod === "Annual CTC"
      ? "YEAR"
      : job.compensationPeriod === "Hourly rate"
        ? "HOUR"
        : "MONTH";

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: `${job.summary} Responsibilities: ${job.responsibilities.join("; ")}.`,
    datePosted: job.publishedAt,
    validThrough: `${job.closingDate}T23:59:59+05:30`,
    employmentType: mapSchemaEmploymentType(job.employmentType),
    hiringOrganization: {
      "@type": "Organization",
      name: job.employerDisplay,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.city,
        addressRegion: job.state,
        addressCountry: "IN",
      },
    },
    url: `${baseUrl}/jobs/${job.slug}`,
  };

  if (job.workMode === "Remote") {
    schema.jobLocationType = "TELECOMMUTE";
  }

  if (job.salaryDisclosed && job.salaryMinInr !== null) {
    schema.baseSalary = {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: {
        "@type": "QuantitativeValue",
        minValue: job.salaryMinInr,
        ...(job.salaryMaxInr !== null ? { maxValue: job.salaryMaxInr } : {}),
        unitText,
      },
    };
  }

  return schema;
}

export function buildBlogPostingSchema(
  article: BlogArticleRecord,
): Record<string, unknown> | null {
  if (article.status !== "published") {
    return null;
  }
  const baseUrl = getSiteBaseUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.summary,
    articleSection: article.category,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: {
      "@type": "Organization",
      name: article.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Youthasia Consultancy Services",
      url: baseUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/blog/${article.slug}`,
    },
  };
}

export function buildFaqPageSchema(faqs: readonly YcsFaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
