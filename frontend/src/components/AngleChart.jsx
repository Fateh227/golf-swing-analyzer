/**
 * AngleChart
 * Renders the per-frame elbow angle as a responsive line chart.
 * Uses recharts (already available in the project via Vite / npm).
 */
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm shadow-xl">
      <p className="text-slate-400 mb-1">Frame {label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.value?.toFixed(1)}°
        </p>
      ))}
    </div>
  );
};

export default function AngleChart({ frameData = [] }) {
  if (!frameData.length) return null;

  // Downsample to max 200 points so the chart stays fast
  const step   = Math.max(1, Math.floor(frameData.length / 200));
  const points = frameData
    .filter((_, i) => i % step === 0)
    .map((d) => ({
      frame:       d.frame,
      "Your Angle": d.left_angle ?? d.right_angle,
      "Pro Target": 178,
    }));

  return (
    <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800">
      <h3 className="text-lg font-bold mb-1">Elbow Angle — Frame by Frame</h3>
      <p className="text-slate-400 text-sm mb-5">
        Your elbow angle throughout the swing vs the pro impact target (178°)
      </p>

      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={points} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />

          <XAxis
            dataKey="frame"
            tick={{ fill: "#64748b", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#1e293b" }}
            label={{ value: "Frame", position: "insideBottomRight", fill: "#475569", fontSize: 11, offset: -4 }}
          />
          <YAxis
            domain={[40, 190]}
            tick={{ fill: "#64748b", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}°`}
          />

          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
          />

          <ReferenceLine
            y={178}
            stroke="#fbbf24"
            strokeDasharray="6 3"
            label={{ value: "Pro impact", fill: "#fbbf24", fontSize: 10, position: "insideTopRight" }}
          />

          <Line
            type="monotone"
            dataKey="Your Angle"
            stroke="#38bdf8"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "#38bdf8" }}
          />
          <Line
            type="monotone"
            dataKey="Pro Target"
            stroke="#fbbf24"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
