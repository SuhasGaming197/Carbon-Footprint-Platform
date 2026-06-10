import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DASHBOARD } from "@/constants/testIds";

const dayLabel = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { weekday: "short" });
};

export default function WeeklyTrendChart({ series, baseline }) {
  const data = (series || []).map((p) => ({
    ...p,
    day: dayLabel(p.date),
  }));

  return (
    <section data-testid={DASHBOARD.weeklyTrendChart} className="earth-fade-up earth-stagger-3" aria-label="Weekly carbon footprint trend chart">
      <p className="earth-overline mb-4">Last 7 days</p>
      <div className="bg-[#E8F0DD] p-6 md:p-8">
        <div style={{ width: "100%", height: 220 }} role="img" aria-label={`Daily footprint for the past 7 days. ${(series || []).map((p) => `${dayLabel(p.date)}: ${p.kg_co2e} kg CO2e`).join(", ")}`}>
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="sageFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F8A3A" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#4F8A3A" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#C7D6B0" vertical={false} />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#5C6B53", fontFamily: "Outfit", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#5C6B53", fontFamily: "Outfit", fontSize: 12 }}
                width={40}
              />
              {baseline && (
                <ReferenceLine
                  y={baseline}
                  stroke="#D97A4F"
                  strokeDasharray="4 4"
                  strokeWidth={1}
                  label={{
                    value: `baseline ${baseline}`,
                    position: "right",
                    fill: "#D97A4F",
                    fontSize: 10,
                    fontFamily: "Outfit",
                  }}
                />
              )}
              <Tooltip
                contentStyle={{
                  background: "#F4F7F0",
                  border: "1px solid #C7D6B0",
                  fontFamily: "Outfit",
                  borderRadius: 0,
                }}
                labelStyle={{ color: "#1F2A1A" }}
                itemStyle={{ color: "#4F8A3A" }}
                formatter={(v) => [`${v} kg CO₂e`, "Footprint"]}
              />
              <Area
                type="monotone"
                dataKey="kg_co2e"
                stroke="#4F8A3A"
                strokeWidth={2}
                fill="url(#sageFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
