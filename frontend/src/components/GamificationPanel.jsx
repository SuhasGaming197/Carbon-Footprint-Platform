import { DASHBOARD } from "@/constants/testIds";

/**
 * Minimalist bento — Points (sage block, gets weight), Streak, Next milestone.
 */
export default function GamificationPanel({ stats, loading }) {
  const points = stats?.total_points ?? 0;
  const todayPoints = stats?.today_points ?? 0;
  const streak = stats?.active_streak_days ?? 0;
  const next = stats?.next_milestone;

  return (
    <section
      data-testid={DASHBOARD.gamificationPanel}
      className="grid grid-cols-3 gap-px bg-[#C7D6B0] earth-fade-up earth-stagger-4"
    >
      {/* Points — sage filled */}
      <div
        data-testid={DASHBOARD.gamificationPoints}
        className="bg-[#2E5F1F] text-[#F4F7F0] p-6 md:p-8"
      >
        <p className="earth-overline" style={{ color: "#B7E08A" }}>Green points</p>
        <p className="font-serif text-4xl md:text-5xl mt-3 leading-none">
          {loading ? "—" : points.toLocaleString()}
        </p>
        <p className="text-xs mt-3" style={{ color: "#D7E5C4" }}>+{todayPoints} today</p>
      </div>

      {/* Streak */}
      <div
        data-testid={DASHBOARD.gamificationStreak}
        className="bg-[#E8F0DD] p-6 md:p-8"
      >
        <p className="earth-overline">Active streak</p>
        <p className="font-serif text-4xl md:text-5xl mt-3 text-[#1F2A1A] leading-none">
          {loading ? "—" : streak}
        </p>
        <p className="text-xs mt-3 text-[#5C6B53]">day{streak === 1 ? "" : "s"} under baseline</p>
      </div>

      {/* Next milestone */}
      <div
        data-testid={DASHBOARD.gamificationMilestone}
        className="bg-[#D7E5C4] p-6 md:p-8"
      >
        <p className="earth-overline">Next milestone</p>
        <p className="font-serif text-2xl md:text-3xl mt-3 text-[#1F2A1A] leading-tight">
          {loading ? "—" : next?.name}
        </p>
        <div className="mt-3 h-[2px] bg-[#B7E08A] relative overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(next?.progress_pct ?? 0)} aria-label="Progress to next milestone">
          <div
            className="absolute inset-y-0 left-0 bg-[#4F8A3A] transition-all duration-700"
            style={{ width: `${next?.progress_pct ?? 0}%` }}
          />
        </div>
        <p className="text-xs mt-2 text-[#5C6B53]">
          {next?.remaining ?? 0} pts to {next?.name}
        </p>
      </div>
    </section>
  );
}
