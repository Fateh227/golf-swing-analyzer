import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import Navbar from "../components/Navbar";

const API = "http://127.0.0.1:8000";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm shadow-xl">
      <p className="text-slate-400 text-xs mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(1) : p.value}
          {p.dataKey === "swing_score" ? "" : "°"}
        </p>
      ))}
    </div>
  );
};

function StatCard({ label, value, color = "text-white", sub }) {
  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
      <p className="text-slate-400 text-sm">{label}</p>
      <p className={`text-4xl font-extrabold mt-2 ${color}`}>{value ?? "—"}</p>
      {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
    </div>
  );
}

export default function Progress() {
  const [trend, setTrend]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTrend(); }, []);

  const fetchTrend = async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${API}/trend`);
      const data = await res.json();
      setTrend(data.trend ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  const chartData = trend.map((t, i) => ({
    session:           `#${i + 1}`,
    date:              formatDate(t.created_at),
    swing_score:       t.swing_score,
    average_elbow_angle: t.average_elbow_angle,
  }));

  const scores        = trend.map((t) => t.swing_score).filter(Boolean);
  const latestScore   = scores[scores.length - 1];
  const bestScore     = scores.length ? Math.max(...scores) : null;
  const avgScore      = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const improvement   = scores.length >= 2 ? scores[scores.length - 1] - scores[0] : null;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-12">

        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-4xl font-extrabold mb-1">Progress</h1>
          <p className="text-slate-400">{trend.length} session{trend.length !== 1 ? "s" : ""} tracked</p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-40 text-slate-500">
            <svg className="animate-spin w-6 h-6 mr-3" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Loading progress...
          </div>
        ) : trend.length < 2 ? (
          <div className="text-center py-40 text-slate-500">
            <p className="text-lg">Not enough data yet.</p>
            <p className="text-sm mt-1">Record at least 2 swings to see your progress chart.</p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-8 mt-8"
          >

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Latest Score"
                value={latestScore}
                color="text-sky-400"
                sub="Most recent session"
              />
              <StatCard
                label="Best Score"
                value={bestScore}
                color="text-emerald-400"
                sub="All-time personal best"
              />
              <StatCard
                label="Average Score"
                value={avgScore}
                color="text-violet-400"
                sub="Across all sessions"
              />
              <StatCard
                label="Improvement"
                value={improvement !== null
                  ? `${improvement >= 0 ? "+" : ""}${improvement}`
                  : "—"
                }
                color={improvement > 0 ? "text-green-400" : improvement < 0 ? "text-red-400" : "text-slate-300"}
                sub="First vs latest session"
              />
            </div>

            {/* Swing score chart */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <h2 className="text-xl font-bold mb-1">Swing Score Over Time</h2>
              <p className="text-slate-400 text-sm mb-6">Higher is better — target 90+ for advanced amateur level</p>

              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#38bdf8" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="session"
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: "#1e293b" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={90} stroke="#34d399" strokeDasharray="5 4"
                    label={{ value: "Advanced amateur", fill: "#34d399", fontSize: 10, position: "insideTopRight" }}
                  />
                  <ReferenceLine y={60} stroke="#fbbf24" strokeDasharray="5 4"
                    label={{ value: "Good amateur", fill: "#fbbf24", fontSize: 10, position: "insideTopRight" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="swing_score"
                    name="Swing Score"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    fill="url(#scoreGrad)"
                    dot={{ fill: "#38bdf8", r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: "#38bdf8" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Elbow angle chart */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <h2 className="text-xl font-bold mb-1">Average Elbow Angle Over Time</h2>
              <p className="text-slate-400 text-sm mb-6">Pro impact reference is 178° — closer is better</p>

              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="angleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#a78bfa" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#a78bfa" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="session"
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: "#1e293b" }}
                  />
                  <YAxis
                    domain={[40, 190]}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}°`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={178} stroke="#fbbf24" strokeDasharray="6 3"
                    label={{ value: "Pro impact (178°)", fill: "#fbbf24", fontSize: 10, position: "insideTopRight" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="average_elbow_angle"
                    name="Avg Elbow Angle"
                    stroke="#a78bfa"
                    strokeWidth={2.5}
                    fill="url(#angleGrad)"
                    dot={{ fill: "#a78bfa", r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

          </motion.div>
        )}
      </div>
    </div>
  );
}
