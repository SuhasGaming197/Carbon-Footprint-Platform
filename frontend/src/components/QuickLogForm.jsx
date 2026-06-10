import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DASHBOARD } from "@/constants/testIds";

const CATEGORY_LABELS = {
  transit: "Transit",
  diet: "Diet",
  energy: "Energy",
  other: "Other",
};

/**
 * "Invisible form" — bottom-bordered inputs, sage submit button.
 * Lets the user log a single action against today's date.
 */
export default function QuickLogForm({ emissions, userId, onLogged }) {
  const categories = useMemo(() => {
    const set = new Set((emissions || []).map((e) => e.category));
    return Array.from(set);
  }, [emissions]);

  const [category, setCategory] = useState("");
  const [actionKey, setActionKey] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [submitting, setSubmitting] = useState(false);

  const actionsForCategory = useMemo(
    () => (emissions || []).filter((e) => e.category === category),
    [emissions, category]
  );

  const selectedAction = useMemo(
    () => (emissions || []).find((e) => e.key === actionKey),
    [emissions, actionKey]
  );

  const estimatedKg =
    selectedAction && quantity
      ? (Number(selectedAction.kg_co2e_per_unit) * Number(quantity)).toFixed(2)
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!actionKey || !quantity || Number(quantity) <= 0) {
      toast.error("Choose an action and quantity.");
      return;
    }
    try {
      setSubmitting(true);
      await onLogged({ actionKey, quantity: Number(quantity) });
      toast.success(`Logged ${selectedAction?.label} (+${estimatedKg} kg CO₂e)`);
      setQuantity("1");
    } catch (err) {
      toast.error("Could not log action.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      data-testid={DASHBOARD.quickLogForm}
      onSubmit={handleSubmit}
      className="earth-fade-up earth-stagger-2"
    >
      <p className="earth-overline mb-6">Log a daily action</p>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-5">
        <div className="md:col-span-4">
          <label htmlFor="ql-category" className="block earth-overline mb-2">Category</label>
          <select
            id="ql-category"
            data-testid={DASHBOARD.quickLogCategorySelect}
            className="earth-input"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setActionKey("");
            }}
          >
            <option value="">Select…</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c] || c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5">
          <label htmlFor="ql-action" className="block earth-overline mb-2">Action</label>
          <select
            id="ql-action"
            data-testid={DASHBOARD.quickLogActionSelect}
            className="earth-input"
            value={actionKey}
            disabled={!category}
            onChange={(e) => setActionKey(e.target.value)}
          >
            <option value="">{category ? "Select an action…" : "Pick a category first"}</option>
            {actionsForCategory.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label} ({a.kg_co2e_per_unit} kg / {a.unit})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="ql-quantity" className="block earth-overline mb-2">
            Quantity {selectedAction ? `(${selectedAction.unit})` : ""}
          </label>
          <input
            id="ql-quantity"
            data-testid={DASHBOARD.quickLogQuantityInput}
            type="number"
            min="0"
            step="0.1"
            className="earth-input"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between flex-wrap gap-4">
        <span className="text-sm text-[#5C6B53]">
          {estimatedKg
            ? `Estimated impact: ${estimatedKg} kg CO₂e`
            : "Select an action to preview the impact."}
        </span>
        <button
          type="submit"
          data-testid={DASHBOARD.quickLogSubmit}
          className="earth-btn"
          disabled={submitting || !actionKey}
        >
          {submitting ? "Logging…" : "Log action"}
        </button>
      </div>
      <hr className="earth-divider mt-8" />
    </form>
  );
}
