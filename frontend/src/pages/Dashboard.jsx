import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import ScoreRing from "../components/ScoreRing";
import AngleChart from "../components/AngleChart";

const API = "http://127.0.0.1:8000";

const severityBadge = {
  excellent:   "bg-sky-500/20  text-sky-300  border-sky-500/30",
  good:        "bg-green-500/20 text-green-300 border-green-500/30",
  needs_work:  "bg-amber-500/20 text-amber-300 border-amber-500/30",
  significant: "bg-red-500/20  text-red-300   border-red-500/30",
};

function MetricCard({ label, value, unit = "°", color = "text-white", sub }) {
  return (
    <div className="bg-slate-800/60 rounded-2xl p-5 border border-slate-700/40">
      <p className="text-slate-400 text-sm mb-2">{label}</p>
      <p className={`text-3xl font-extrabold ${color}`}>
        {value}<span className="text-lg font-normal text-slate-400">{unit}</span>
      </p>
      {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef();
  const resultsRef = useRef(null);

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("video/")) handleFile(f);
  };

  const handleUpload = async () => {
    if (!file) { setError("Please select a video first."); return; }
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res  = await fetch(`${API}/upload-video/`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? "Upload failed");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const summary    = result?.video_info?.swing_summary;
  const comparison = summary?.comparison;
  const severity   = comparison?.severity ?? "good";
  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      {/* ── HERO ── */}
      <div className="text-center pt-14 pb-10 px-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 bg-sky-500/10 border border-sky-500/20
                     text-sky-400 text-xs font-semibold px-4 py-1.5 rounded-full mb-6"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
          AI-POWERED GOLF ANALYSIS
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-6xl md:text-7xl font-extrabold tracking-tight leading-none"
        >
          Swing<span className="text-sky-400">Matrix</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="text-slate-400 text-lg mt-4 max-w-xl mx-auto"
        >
          Upload your golf swing and get instant AI analysis compared against pro mechanics.
        </motion.p>
      </div>

      {/* ── UPLOAD ZONE ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="max-w-2xl mx-auto px-6 mb-12"
      >
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`relative cursor-pointer rounded-3xl border-2 border-dashed transition-all duration-300
            ${dragOver
              ? "border-sky-400 bg-sky-500/10"
              : "border-slate-700 hover:border-sky-500/60 bg-slate-900/50"
            }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {preview ? (
            <video
              src={preview}
              className="w-full rounded-3xl max-h-72 object-cover"
              muted loop autoPlay
            />
          ) : (
            <div className="flex flex-col items-center gap-4 py-16 px-8">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center">
                <svg className="w-8 h-8 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                </svg>
              </div>
              <div className="text-center">
                <p className="text-white font-semibold text-lg">Drop your swing video here</p>
                <p className="text-slate-500 text-sm mt-1">MP4, MOV, AVI — up to any size</p>
              </div>
            </div>
          )}

          {file && (
            <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur text-xs text-slate-300 px-3 py-1.5 rounded-xl">
              {file.name}
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-5">
          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="flex-1 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed
                       text-white font-bold text-base px-6 py-3.5 rounded-2xl
                       transition-all duration-200 shadow-lg shadow-sky-500/20
                       flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Analysing Swing...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
                </svg>
                Analyse Swing
              </>
            )}
          </button>

          {file && (
            <button
              onClick={() => { setFile(null); setPreview(null); setResult(null); setError(null); }}
              className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700
                         text-slate-400 hover:text-white transition-all"
            >
              Clear
            </button>
          )}
        </div>

        {/* Loading stage hints */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 bg-slate-900 rounded-2xl p-4 border border-slate-800"
            >
              {[
                "Detecting body landmarks with MediaPipe...",
                "Calculating elbow angles frame-by-frame...",
                "Comparing against pro reference swing...",
                "Generating comparison video...",
              ].map((msg, i) => (
                <motion.p
                  key={msg}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 1.4 }}
                  className="text-slate-400 text-sm flex items-center gap-2 py-0.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                  {msg}
                </motion.p>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-red-400 text-sm">
            ⚠ {error}
          </div>
        )}
      </motion.div>

      {/* ── RESULTS ── */}
      <AnimatePresence>
        {result && (
          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-7xl mx-auto px-6 pb-20 grid grid-cols-1 xl:grid-cols-2 gap-8"
          >

            {/* LEFT — video + feedback */}
            <div className="space-y-6">

              {/* Comparison video */}
              {result.comparison_video ? (
                <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-2xl font-bold">Swing Comparison</h2>
                    <span className="bg-green-500/20 text-green-400 border border-green-500/30
                                     text-xs font-semibold px-3 py-1.5 rounded-full">
                      LIVE OVERLAY
                    </span>
                  </div>
                  <video controls autoPlay loop muted className="rounded-2xl w-full">
                    <source src={result.comparison_video} type="video/mp4" />
                  </video>
                </div>
              ) : (
                <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 text-center text-slate-500 text-sm py-16">
                  No pro video found — add <code className="text-sky-400">videos/pro_videos/tiger.mp4</code> to enable comparison.
                </div>
              )}

              {/* AI Feedback — sits directly under the video */}
              <div className="bg-sky-500/8 border border-sky-500/20 rounded-3xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/20 flex items-center justify-center">
                    <svg className="w-4 h-4 text-sky-400" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a10 10 0 110 20A10 10 0 0112 2zm0 5a1 1 0 00-1 1v4a1 1 0 002 0V8a1 1 0 00-1-1zm0 8a1 1 0 100 2 1 1 0 000-2z"/>
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold">AI Coach Feedback</h3>
                </div>
                <p className="text-sky-200 leading-7 text-base">
                  {comparison?.feedback}
                </p>
              </div>

            </div>

            {/* RIGHT — analytics */}
            <div className="space-y-6">

              {/* Score + header */}
              <div className="bg-slate-900 rounded-3xl p-8 border border-slate-800">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold">Swing Analytics</h2>
                  <span className="text-sky-400 text-sm font-semibold">AI Powered</span>
                </div>

                <div className="flex items-center justify-center gap-10">
                  <ScoreRing
                    score={comparison?.score ?? 0}
                    severity={severity}
                    label={comparison?.score_label}
                  />
                  <div>
                    <span className={`inline-flex items-center text-xs font-semibold px-3 py-1.5
                                      rounded-full border ${severityBadge[severity]}`}>
                      {severity.replace("_", " ").toUpperCase()}
                    </span>
                    <p className="text-slate-400 text-sm mt-3 leading-6 max-w-xs">
                      Based on elbow angle deviation from pro reference at impact (178°).
                    </p>
                  </div>
                </div>
              </div>

              {/* Metrics grid */}
              <div className="grid grid-cols-2 gap-4">
                <MetricCard
                  label="Avg Elbow Angle"
                  value={summary?.average_elbow_angle}
                  color="text-sky-400"
                  sub="Full swing average"
                />
                <MetricCard
                  label="vs Pro Reference"
                  value={comparison?.difference > 0 ? `+${comparison?.difference}` : comparison?.difference}
                  color={Math.abs(comparison?.difference ?? 0) < 5 ? "text-green-400" : "text-red-400"}
                  sub="178° pro benchmark"
                />
                <MetricCard
                  label="Max Elbow Angle"
                  value={summary?.max_elbow_angle}
                  color="text-emerald-400"
                  sub="Peak extension"
                />
                <MetricCard
                  label="Min Elbow Angle"
                  value={summary?.min_elbow_angle}
                  color="text-violet-400"
                  sub="Max bend"
                />
                <MetricCard
                  label="Angle Range"
                  value={summary?.angle_range}
                  color="text-amber-400"
                  sub="Max − Min across swing"
                />
                <MetricCard
                  label="Pro Reference"
                  value={comparison?.pro_angle}
                  color="text-slate-300"
                  sub="Tiger Woods impact"
                />
              </div>

            </div>

            {/* FULL WIDTH — angle chart */}
            <div className="xl:col-span-2">
              <AngleChart frameData={result.video_info?.frame_data ?? []} />
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
