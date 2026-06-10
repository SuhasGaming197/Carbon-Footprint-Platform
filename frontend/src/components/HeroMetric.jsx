import { useMemo } from "react";
import { Share2 } from "lucide-react";
import { DASHBOARD } from "@/constants/testIds";

/**
 * Editorial hero metric: massive serif number + thin sage progress ring.
 * Left-aligned, sitting directly on the page background — no card chrome.
 */
export default function HeroMetric({ totalKg, baselineKg, localAverageKg, deltaVsBaseline, loading, onShare }) {
  const safeTotal = Number(totalKg ?? 0);
  const safeBaseline = Number(baselineKg ?? 16);
  const ringPct = useMemo(() => {
    if (!safeBaseline) return 0;
    return Math.min(100, Math.max(0, (safeTotal / safeBaseline) * 100));
  }, [safeTotal, safeBaseline]);

  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringPct / 100);

  const deltaPositive = (deltaVsBaseline ?? 0) > 0;
  const deltaLabel =
    deltaVsBaseline === null || deltaVsBaseline === undefined
      ? "—"
      : `${deltaPositive ? "+" : ""}${Number(deltaVsBaseline).toFixed(1)} kg vs baseline`;

  return (
    <section
      data-testid={DASHBOARD.heroMetric}
      className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center earth-fade-up"
    >
      <div className="md:col-span-8">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <p className="earth-overline">Today · Net Carbon Footprint</p>
          {onShare && (
            <button
              type="button"
              data-testid={DASHBOARD.shareButton}
              onClick={onShare}
              className="earth-btn-ghost flex items-center gap-2"
            >
              <Share2 size={12} strokeWidth={1.5} />
              Share today
            </button>
          )}
        </div>
        <div className="flex items-end gap-4 flex-wrap">
          <span
            data-testid={DASHBOARD.heroMetricValue}
            className="font-serif tracking-tight leading-none text-[#1F2A1A]"
            style={{ fontSize: "clamp(4rem, 11vw, 9rem)", letterSpacing: "-0.04em" }}
          >
            {loading ? "—" : safeTotal.toFixed(1)}
          </span>
          <div className="pb-4">
            <span className="font-serif italic text-2xl text-[#5C6B53]">kg CO₂e</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2">
          <span
            data-testid={DASHBOARD.heroMetricDelta}
            className={`text-sm font-medium ${
              deltaPositive ? "text-[#D97A4F]" : "text-[#4F8A3A]"
            }`}
          >
            {deltaLabel}
          </span>
          <span data-testid={DASHBOARD.heroMetricLabel} className="text-sm text-[#5C6B53]">
            Baseline {safeBaseline.toFixed(1)} kg · Local avg {Number(localAverageKg ?? 0).toFixed(1)} kg
          </span>
        </div>
      </div>

      <div className="md:col-span-4 flex md:justify-end">
        <div
          className="relative"
          style={{ width: 200, height: 200 }}
          role="img"
          aria-label={`${ringPct.toFixed(0)} percent of baseline used today`}
        >
          <svg width="200" height="200" viewBox="0 0 200 200" className="rotate-[-90deg]" aria-hidden="true">
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#C7D6B0"
              strokeWidth="2"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={ringPct > 100 ? "#D97A4F" : "#4F8A3A"}
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 800ms ease, stroke 400ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-serif text-3xl text-[#1F2A1A]">{ringPct.toFixed(0)}%</span>
            <span className="earth-overline mt-1">of baseline</span>
          </div>
        </div>
      </div>
    </section>
  );
}
