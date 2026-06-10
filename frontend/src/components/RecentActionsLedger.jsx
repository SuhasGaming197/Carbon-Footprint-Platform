import { DASHBOARD } from "@/constants/testIds";

/**
 * Clean ledger: left-aligned label / overline date / right-aligned kg value.
 */
export default function RecentActionsLedger({ actions, onDelete }) {
  if (!actions || actions.length === 0) {
    return (
      <div
        data-testid={DASHBOARD.recentActionsEmpty}
        className="text-[#6B7A60] py-8 border-t border-[#C7D6B0]"
      >
        No actions logged yet today.
      </div>
    );
  }

  return (
    <section className="earth-fade-up earth-stagger-5">
      <p className="earth-overline mb-4">Today&rsquo;s ledger</p>
      <ul data-testid={DASHBOARD.recentActionsLedger} className="divide-y divide-[#C7D6B0]">
        {actions.map((a) => (
          <li
            key={a.id}
            data-testid={DASHBOARD.recentActionsItem}
            className="py-4 flex items-baseline justify-between gap-4 group"
          >
            <div>
              <p className="text-[#1F2A1A]">{a.label}</p>
              <p className="earth-overline mt-1">
                {a.category} · {a.quantity} {a.unit}
              </p>
            </div>
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-sm text-[#3F5236]">
                {Number(a.kg_co2e).toFixed(2)} kg
              </span>
              <button
                type="button"
                onClick={() => onDelete(a.id)}
                className="text-xs text-[#A2AE92] hover:text-[#D97A4F] transition-colors duration-200 opacity-0 group-hover:opacity-100"
                aria-label={`Remove ${a.label}`}
              >
                remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
