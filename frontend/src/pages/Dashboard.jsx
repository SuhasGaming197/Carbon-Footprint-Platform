import { useCallback, useEffect, useState } from "react";
import { Toaster } from "sonner";
import { api, DEMO_USER_ID } from "@/lib/api";
import { DASHBOARD } from "@/constants/testIds";
import HeroMetric from "@/components/HeroMetric";
import QuickLogForm from "@/components/QuickLogForm";
import InsightsCard from "@/components/InsightsCard";
import GamificationPanel from "@/components/GamificationPanel";
import RecentActionsLedger from "@/components/RecentActionsLedger";
import WeeklyTrendChart from "@/components/WeeklyTrendChart";
import BaselineSetup from "@/components/BaselineSetup";
import ShareDialog from "@/components/ShareDialog";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [emissions, setEmissions] = useState([]);
  const [actions, setActions] = useState([]);
  const [insights, setInsights] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [gamification, setGamification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const refreshAll = useCallback(async (userId, opts = { withLlm: false }) => {
    const [actionsList, insightsData, weeklyData, gam] = await Promise.all([
      api.listActions(userId, { date: today, limit: 100 }),
      api.getInsights(userId, { useLlm: opts.withLlm, date: today }),
      api.getWeekly(userId),
      api.getGamification(userId),
    ]);
    setActions(actionsList);
    setInsights(insightsData);
    setWeekly(weeklyData);
    setGamification(gam);
  }, [today]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [u, ems] = await Promise.all([
          api.bootstrapDemoUser(),
          api.listEmissions(),
        ]);
        if (!mounted) return;
        setUser(u);
        setEmissions(ems);
        await refreshAll(u.id, { withLlm: false });
      } catch (e) {
        console.error("Dashboard bootstrap failed", e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAll]);

  const handleLogAction = async ({ actionKey, quantity }) => {
    await api.logAction({ userId: user.id, actionKey, quantity, date: today });
    await refreshAll(user.id, { withLlm: false });
  };

  const handleDeleteAction = async (id) => {
    await api.deleteAction(id);
    await refreshAll(user.id, { withLlm: false });
  };

  const refreshInsights = async () => {
    if (!user) return;
    setInsightsLoading(true);
    try {
      const data = await api.getInsights(user.id, { useLlm: true, date: today });
      setInsights(data);
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleBaselineSave = async (patch) => {
    const updated = await api.updateUser(user.id, patch);
    setUser(updated);
    await refreshAll(updated.id, { withLlm: false });
  };

  if (loading) {
    return (
      <div
        data-testid={DASHBOARD.bootstrapLoading}
        className="min-h-screen flex items-center justify-center text-[#6B7A60]"
      >
        <span className="font-serif italic text-2xl">Loading your footprint…</span>
      </div>
    );
  }

  return (
    <div data-testid={DASHBOARD.pageContainer} className="grain-bg min-h-screen">
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#E8F0DD",
            color: "#1F2A1A",
            border: "1px solid #C7D6B0",
            fontFamily: "Outfit, sans-serif",
            borderRadius: 0,
          },
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-20">
        {/* Header */}
        <header className="mb-16 flex items-baseline justify-between flex-wrap gap-4 earth-fade-up">
          <div>
            <p className="earth-overline mb-2">Carbon Footprint Awareness Platform</p>
            <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-[#1F2A1A]">
              Verdant<span className="text-[#D97A4F]">.</span>
            </h1>
          </div>
          <div className="text-right">
            <p className="earth-overline">{user?.name}</p>
            <p className="text-sm text-[#6B7A60] mt-1">{user?.location || "—"}</p>
          </div>
        </header>

        <HeroMetric
          totalKg={insights?.total_kg}
          baselineKg={insights?.baseline_kg}
          localAverageKg={insights?.local_average_kg}
          deltaVsBaseline={insights?.delta_vs_baseline}
          loading={!insights}
          onShare={() => setShareOpen(true)}
        />

        <hr className="earth-divider my-16" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12">
          <div className="md:col-span-7">
            <QuickLogForm
              emissions={emissions}
              userId={user?.id}
              onLogged={handleLogAction}
            />
            <div className="mt-10">
              <RecentActionsLedger
                actions={actions}
                onDelete={handleDeleteAction}
              />
            </div>
          </div>

          <div className="md:col-span-5 space-y-10">
            <InsightsCard
              insights={insights}
              loading={insightsLoading}
              onRefresh={refreshInsights}
            />
            <GamificationPanel stats={gamification} loading={!gamification} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 mt-16">
          <div className="md:col-span-7">
            <WeeklyTrendChart
              series={weekly?.series}
              baseline={weekly?.baseline_kg}
            />
          </div>
          <div className="md:col-span-5">
            <BaselineSetup user={user} onSave={handleBaselineSave} />
          </div>
        </div>

        <footer className="mt-24 pt-8 border-t border-[#C7D6B0] text-xs text-[#6B7A60] flex justify-between flex-wrap gap-3">
          <span>Phase 1 · Architecture · Diagnostics · Gamification</span>
          <span className="font-mono">Adapted from Veridian decentralized diagnostics</span>
        </footer>
      </div>

      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        data={{
          total: insights?.total_kg ?? 0,
          baseline: insights?.baseline_kg ?? 0,
          delta: insights?.delta_vs_baseline ?? 0,
          streak: gamification?.active_streak_days ?? 0,
          points: gamification?.total_points ?? 0,
          date: today,
          location: user?.location || "",
          name: user?.name || "",
        }}
      />
    </div>
  );
}
