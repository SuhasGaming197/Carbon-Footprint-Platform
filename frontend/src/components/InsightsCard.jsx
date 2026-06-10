import { Sparkles, RefreshCw } from "lucide-react";
import { DASHBOARD } from "@/constants/testIds";

/**
 * Editorial text box for the LLM/rules-driven suggestions.
 * Beige bg, generous padding, terracotta callouts for the highest-emission flag.
 */
export default function InsightsCard({ insights, loading, onRefresh }) {
  const suggestions = insights?.suggestions || insights?.fallback_suggestions || [];
  const headline = insights?.headline || "Awaiting today's data…";
  const topCat = insights?.highest_category;
  const source = insights?.source;

  return (
    <section
      data-testid={DASHBOARD.insightsCard}
      className="bg-[#E8F0DD] p-8 md:p-10 earth-fade-up earth-stagger-3"
    >
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-2">
          <Sparkles size={16} strokeWidth={1.5} className="text-[#4F8A3A]" />
          <p className="earth-overline">Personalized insights</p>
        </div>
        <button
          data-testid={DASHBOARD.insightsRefresh}
          onClick={onRefresh}
          disabled={loading}
          className="earth-btn-ghost flex items-center gap-2"
        >
          <RefreshCw size={12} strokeWidth={1.5} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing" : "Refresh"}
        </button>
      </div>

      <h3
        data-testid={DASHBOARD.insightsHeadline}
        className="font-serif text-2xl sm:text-3xl text-[#1F2A1A] mt-6 leading-tight tracking-tight"
      >
        {headline}
      </h3>

      {topCat && (
        <p className="mt-3 text-sm text-[#D97A4F]">
          Highest-emission category today · <span className="capitalize">{topCat}</span>
        </p>
      )}

      <ul
        data-testid={DASHBOARD.insightsList}
        className="mt-8 space-y-5"
      >
        {suggestions.length === 0 && !loading && (
          <li className="text-[#5C6B53]">Log some actions to unlock tailored suggestions.</li>
        )}
        {suggestions.map((s, i) => (
          <li
            key={i}
            data-testid={DASHBOARD.insightsItem}
            className="flex gap-4 text-[#3F5236] leading-relaxed"
          >
            <span className="font-serif text-3xl text-[#4F8A3A] leading-none mt-1">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex-1">{s}</span>
          </li>
        ))}
      </ul>

      {source && (
        <p className="mt-8 earth-overline">
          Source: {source === "llm" ? "AI coach" : "rules engine"}
        </p>
      )}
    </section>
  );
}
