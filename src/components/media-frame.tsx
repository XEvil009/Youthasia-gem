"use client";

import { useState } from "react";
import heroWorkplaceImg from "@/assets/images/hero_ycs_workplace_1796834715201.jpg";
import executiveSearchImg from "@/assets/images/service_executive_search_1796834716009.jpg";
import technicalItImg from "@/assets/images/service_technical_it_1796834716202.jpg";
import trainingSkillImg from "@/assets/images/service_training_skill_1796834717126.jpg";

export type YcsMediaVariant = "hero" | "executive" | "technical" | "training";

const MEDIA_MAP: Record<YcsMediaVariant, { src: string; alt: string }> = {
  hero: {
    src: heroWorkplaceImg.src,
    alt: "Youthasia Consultancy Services talent advisory meeting room overlooking Kolkata",
  },
  executive: {
    src: executiveSearchImg.src,
    alt: "Senior leadership recruitment consultation in a sunlit corporate office",
  },
  technical: {
    src: technicalItImg.src,
    alt: "Software engineers and technical specialists collaborating in a modern studio",
  },
  training: {
    src: trainingSkillImg.src,
    alt: "Facilitator guiding young professionals during a workplace readiness workshop",
  },
};

export function MediaFrame({
  variant,
  className = "",
  priority = false,
}: {
  variant: YcsMediaVariant;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const asset = MEDIA_MAP[variant];

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[var(--ycs-color-primary)] px-6 py-10 text-center text-[var(--ycs-color-ivory)] ${className}`}
        role="img"
        aria-label={asset.alt}
      >
        <span className="font-display text-2xl font-semibold tracking-tight text-[var(--ycs-color-accent)]">
          YCS
        </span>
        <span className="mt-2 max-w-xs text-xs text-slate-300">{asset.alt}</span>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={asset.src}
      alt={asset.alt}
      referrerPolicy="no-referrer"
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
