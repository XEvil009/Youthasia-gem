"use client";

import { useEffect, useRef, useState } from "react";

export interface MetricStatItem {
  id: string;
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  detail: string;
}

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  active: boolean;
  durationMs?: number;
}

function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  active,
  durationMs = 900,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || value <= 0) {
      hasAnimatedRef.current = true;
      const frame = window.requestAnimationFrame(() => setDisplayValue(value));
      return () => window.cancelAnimationFrame(frame);
    }

    if (hasAnimatedRef.current) {
      const frame = window.requestAnimationFrame(() => setDisplayValue(value));
      return () => window.cancelAnimationFrame(frame);
    }

    hasAnimatedRef.current = true;
    let rafId = 0;
    let startTime: number | null = null;

    const step = (now: number) => {
      if (startTime === null) {
        startTime = now;
        setDisplayValue(0);
        rafId = window.requestAnimationFrame(step);
        return;
      }

      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, durationMs, value]);

  const formattedFinal = `${prefix}${value.toLocaleString("en-IN")}${suffix}`;
  const formattedCurrent = `${prefix}${displayValue.toLocaleString("en-IN")}${suffix}`;

  return (
    <>
      <span className="sr-only">{formattedFinal}</span>
      <span aria-hidden="true">{formattedCurrent}</span>
    </>
  );
}

export function MetricStatsGrid({
  items,
  surface = "white",
  ariaLabel = "Platform operational metrics",
}: {
  items: readonly MetricStatItem[];
  surface?: "white" | "surface";
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const cardBg =
    surface === "surface"
      ? "bg-[var(--ycs-color-surface)] hover:bg-white"
      : "bg-white";

  return (
    <div
      ref={containerRef}
      aria-label={ariaLabel}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item, idx) => (
        <article
          key={item.id}
          className={`group relative overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] p-5 sm:p-6 ${cardBg} ${
            isVisible ? "ycs-stat-card-motion" : "opacity-0"
          }`}
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-[var(--ycs-color-accent)] transition-transform duration-300 ease-out group-hover:scale-x-100"
          />
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
            {item.label}
          </p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-4xl">
            <AnimatedCounter
              value={item.value}
              prefix={item.prefix}
              suffix={item.suffix}
              active={isVisible}
              durationMs={750 + idx * 100}
            />
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
            {item.detail}
          </p>
        </article>
      ))}
    </div>
  );
}
