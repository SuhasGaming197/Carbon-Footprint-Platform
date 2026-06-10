import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DASHBOARD } from "@/constants/testIds";

export default function BaselineSetup({ user, onSave }) {
  const [baseline, setBaseline] = useState(String(user?.baseline_daily_kg ?? ""));
  const [local, setLocal] = useState(String(user?.local_average_kg ?? ""));
  const [saving, setSaving] = useState(false);

  // Sync internal state if the user prop changes after first mount
  useEffect(() => {
    if (user) {
      setBaseline(String(user.baseline_daily_kg ?? ""));
      setLocal(String(user.local_average_kg ?? ""));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        baseline_daily_kg: Number(baseline),
        local_average_kg: Number(local),
      });
      toast.success("Baselines updated.");
    } catch (err) {
      toast.error("Could not save baselines.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid={DASHBOARD.baselineSetup}
      className="border border-[#C7D6B0] p-6 md:p-8 earth-fade-up earth-stagger-4"
    >
      <p className="earth-overline mb-4">Calibrate your benchmarks</p>
      <p className="text-sm text-[#3F5236] mb-6 leading-relaxed">
        Diagnostics compare each day against these two numbers. Adjust them as your habits change.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
        <div>
          <label htmlFor="baseline-daily" className="block earth-overline mb-2">Personal baseline (kg/day)</label>
          <input
            id="baseline-daily"
            data-testid={DASHBOARD.baselineSetupBaseline}
            type="number"
            step="0.1"
            min="0"
            className="earth-input"
            value={baseline}
            onChange={(e) => setBaseline(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="baseline-local" className="block earth-overline mb-2">Local average (kg/day)</label>
          <input
            id="baseline-local"
            data-testid={DASHBOARD.baselineSetupLocal}
            type="number"
            step="0.1"
            min="0"
            className="earth-input"
            value={local}
            onChange={(e) => setLocal(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <button
          data-testid={DASHBOARD.baselineSetupSave}
          type="submit"
          className="earth-btn-ghost"
          disabled={saving}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
