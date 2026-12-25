import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";

const API = "http://127.0.0.1:8000";

const severityColors = {
  excellent:   { bg: "bg-sky-500/15",    text: "text-sky-300",    border: "border-sky-500/30"   },
  good:        { bg: "bg-green-500/15",  text: "text-green-300",  border: "border-green-500/30" },
  needs_work:  { bg: "bg-amber-500/15",  text: "text-amber-300",  border: "border-amber-500/30" },
  significant: { bg: "bg-red-500/15",    text: "text-red-300",    border: "border-red-500/30"   },
};

function ScoreBadge({ score, severity }) {
  const c = severityColors[severity] ?? severityColors.good;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold
                      px-2.5 py-1 rounded-full border ${c.bg} ${c.text} ${c.border}`}>
      {score}
    </span>
  );
}

export default function History() {
  const [history, setHistory]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [expanded, setExpanded]   = useState(null);

  useEffect(() => { fetchHistory(); }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${API}/history`);
      const data = await res.json();
      setHistory(data.history ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (ts) => {
    if (!ts) return "—";
    const d = new Date(ts);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      + "  " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };

  const videoName = (path) => {
    if (!path) return "—";
    return path.split("/").pop().split("_").slice(1).join("_") || path.split("/").pop();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-12">

        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-4xl font-extrabold">Swing History</h1>
            <p className="text-slate-400 mt-1">
              {history.length} session{history.length !== 1 ? "s" : ""} recorded
            </p>
          </div>
          <button
            onClick={fetchHistory}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white
                       bg-slate-800 hover:bg-slate-700 px-4 py-2.5 rounded-xl transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003
                   8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-32 text-slate-500">
            <svg className="animate-spin w-6 h-6 mr-3" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Loading history...
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-32 text-slate-500">
            <p className="text-lg">No swings recorded yet.</p>
            <p className="text-sm mt-1">Upload a video on the Analyse page to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item, i) => {
              const c   = severityColors[item.severity] ?? severityColors.good;
              const open = expanded === item.id;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden"
                >
                  {/* Row */}
                  <button
                    onClick={() => setExpanded(open ? null : item.id)}
                    className="w-full flex items-center gap-5 px-6 py-5 hover:bg-slate-800/50 transition-colors text-left"
                  >
                    {/* Score pill */}
                    <div className="flex-shrink-0 w-14 text-center">
                      <ScoreBadge score={item.swing_score ?? "—"} severity={item.severity} />
                    </div>

                    {/* File name */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{videoName(item.video_name)}</p>
                      <p className="text-slate-500 text-xs mt-0.5">{formatDate(item.created_at)}</p>
                    </div>

                    {/* Avg angle */}
                    <div className="hidden sm:block flex-shrink-0 text-right">
                      <p className="text-sky-400 font-bold text-lg">
                        {item.average_elbow_angle?.toFixed(1)}°
                      </p>
                      <p className="text-slate-500 text-xs">avg angle</p>
                    </div>

                    {/* Score label */}
                    <div className="hidden md:block flex-shrink-0 w-36 text-right">
                      <span className={`text-xs font-semibold ${c.text}`}>
                        {item.score_label ?? "—"}
                      </span>
                    </div>

                    {/* Chevron */}
                    <svg
                      className={`w-4 h-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
                    </svg>
                  </button>

                  {/* Expanded detail */}
                  {open && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-slate-800 px-6 py-5"
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
                        {[
                          ["Max Angle",    `${item.max_elbow_angle?.toFixed(1)}°`],
                          ["Min Angle",    `${item.min_elbow_angle?.toFixed(1)}°`],
                          ["Angle Range",  `${item.angle_range?.toFixed(1)}°`],
                          ["Arm Used",     item.arm_used === "left" ? "Lead (L)" : "Trail (R)"],
                          ["Total Frames", item.total_frames],
                          ["Pose Frames",  item.pose_detected_frames],
                          ["FPS",          item.fps],
                          ["Severity",     item.severity?.replace("_", " ")],
                        ].map(([k, v]) => (
                          <div key={k} className="bg-slate-800/60 rounded-xl px-4 py-3">
                            <p className="text-slate-500 text-xs">{k}</p>
                            <p className="text-white font-semibold text-sm mt-0.5">{v ?? "—"}</p>
                          </div>
                        ))}
                      </div>

                      <div className={`rounded-2xl border px-5 py-4 ${c.bg} ${c.border}`}>
                        <p className={`text-sm leading-6 ${c.text}`}>
                          {item.feedback ?? "No feedback available."}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
