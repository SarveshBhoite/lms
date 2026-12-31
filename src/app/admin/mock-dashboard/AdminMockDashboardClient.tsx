"use client";

import { useState, useEffect } from "react";
import {
  CalendarClock,
  GitMerge,
  Loader2,
  Video,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Filter,
} from "lucide-react";

interface Milestone {
  batchId: string;
  batchName: string;
  courseId: string;
  courseTitle: string;
  mode: string;
  key: string;
  type: string;
  label: string;
  dueDate: string;
  daysFromNow: number;
  statusLabel: string;
}

interface MergeSuggestion {
  key: string;
  type: string;
  targetDate: string;
  items: Milestone[];
}

const TYPE_STYLES: Record<string, string> = {
  ORIENTATION: "bg-indigo-100 text-indigo-700 border-indigo-200",
  GD: "bg-purple-100 text-[#7C248C] border-purple-200",
  COMMON_MOCK: "bg-pink-100 text-[#E01E6A] border-pink-200",
  PD: "bg-amber-100 text-amber-800 border-amber-200",
  INDIVIDUAL_MOCK: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

export default function AdminMockDashboardClient() {
  const [loading, setLoading] = useState(true);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [mergeSuggestions, setMergeSuggestions] = useState<MergeSuggestion[]>([]);
  const [trainers, setTrainers] = useState<{ id: string; name: string; role: string }[]>([]);
  const [scheduledSessions, setScheduledSessions] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [batchFilter, setBatchFilter] = useState<string>("ALL");
  const [windowFilter, setWindowFilter] = useState<"UPCOMING" | "ALL">("UPCOMING");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Schedule / Merge Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalForm, setModalForm] = useState({
    title: "",
    sessionType: "COMMON_MOCK",
    batchIds: [] as string[],
    mergeLabels: [] as { batchId: string; batchName: string; label: string }[],
    trainerId: "",
    scheduledDate: "",
    startTime: "19:00",
    durationMinutes: 60,
    meetUrl: "",
    useConnectedGoogle: false,
    description: "",
  });
  const [googleConnected, setGoogleConnected] = useState<{ isConnected: boolean; email?: string; authUrl?: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mock-timeline");
      const json = await res.json();
      if (json.success && json.data) {
        setMilestones(json.data.milestones || []);
        setMergeSuggestions(json.data.mergeSuggestions || []);
        setTrainers(json.data.trainers || []);
        setScheduledSessions(json.data.scheduledSessions || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
    fetch("/api/trainer/google-account")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setGoogleConnected(j.data);
      })
      .catch(() => {});
  }, []);

  const toLocalDateInput = (iso: string) => {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const openScheduleSingle = (m: Milestone) => {
    setModalForm({
      title: `${m.batchName} — ${m.label}`,
      sessionType: m.type,
      batchIds: [m.batchId],
      mergeLabels: [{ batchId: m.batchId, batchName: m.batchName, label: m.label }],
      trainerId: trainers[0]?.id || "",
      scheduledDate: toLocalDateInput(m.dueDate),
      startTime: "19:00",
      durationMinutes: 60,
      meetUrl: "",
      useConnectedGoogle: Boolean(googleConnected?.isConnected),
      description: `Scheduled ${m.label} for ${m.batchName} (${m.courseTitle})`,
    });
    setModalOpen(true);
  };

  const openScheduleMerge = (s: MergeSuggestion) => {
    const summary = s.items.map((i) => `${i.batchName}: ${i.label}`).join(" | ");
    setModalForm({
      title: `Merged ${s.type.replace("_", " ")} (${s.items.map((i) => i.batchName).join(" + ")})`,
      sessionType: s.type,
      batchIds: s.items.map((i) => i.batchId),
      mergeLabels: s.items.map((i) => ({
        batchId: i.batchId,
        batchName: i.batchName,
        label: i.label,
      })),
      trainerId: trainers[0]?.id || "",
      scheduledDate: toLocalDateInput(s.targetDate),
      startTime: "19:00",
      durationMinutes: 60,
      meetUrl: "",
      useConnectedGoogle: Boolean(googleConnected?.isConnected),
      description: summary,
    });
    setModalOpen(true);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/mock-timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(modalForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to schedule session");
      showToast("success", json.message || "Session scheduled!");
      setModalOpen(false);
      fetchTimeline();
    } catch (err: any) {
      showToast("error", err.message || "Failed to schedule");
    } finally {
      setSaving(false);
    }
  };

  const batchOptions = Array.from(
    new Map(milestones.map((m) => [m.batchId, m.batchName])).entries()
  ).sort((a, b) => a[1].localeCompare(b[1]));

  const visibleMilestones = milestones.filter((m) => {
    if (batchFilter !== "ALL" && m.batchId !== batchFilter) return false;
    if (typeFilter !== "ALL" && m.type !== typeFilter) return false;
    if (windowFilter === "UPCOMING" && (m.daysFromNow < -3 || m.daysFromNow > 30)) return false;
    return true;
  });

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[120] px-4 py-3 rounded-2xl shadow-lg text-xs font-bold ${
            toast.type === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 px-6 py-6 sm:px-8 sm:py-7 shadow-xs flex items-center gap-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
          <CalendarClock className="w-6 h-6" />
        </div>
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
            Batch Milestone Tracker
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
            Mock &amp; Session Timeline Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Track upcoming Orientation, GD, Common Mocks, PD, and Individual Mocks across every batch — merge overlapping batches in one click.
          </p>
        </div>
      </div>

      {/* Merge Suggestions Banner */}
      {mergeSuggestions.length > 0 && (
        <div className="bg-gradient-to-r from-purple-50 via-white to-pink-50 border border-purple-200 rounded-3xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#7C248C]">
            <GitMerge className="w-4 h-4" /> Merge Suggestions ({mergeSuggestions.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mergeSuggestions.map((s) => (
              <div
                key={s.key}
                className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-col justify-between gap-3 shadow-2xs text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${TYPE_STYLES[s.type] || ""}`}>
                      {s.type.replace("_", " ")}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Around {formatDate(s.targetDate)}
                    </span>
                  </div>
                  <div className="space-y-1 pt-1">
                    {s.items.map((item) => (
                      <div key={`${item.batchId}-${item.key}`} className="text-slate-800 font-bold">
                        • {item.batchName}:{" "}
                        <span className="text-[#7C248C]">{item.label}</span>{" "}
                        <span className="text-[10px] text-slate-400">({item.statusLabel})</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openScheduleMerge(s)}
                  className="w-full py-2 rounded-xl jvm-gradient-bg text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <GitMerge className="w-3.5 h-3.5" /> Merge &amp; Schedule Session
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
          >
            <option value="ALL">All Batches</option>
            {batchOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
          >
            <option value="ALL">All Milestone Types</option>
            <option value="ORIENTATION">Orientation</option>
            <option value="GD">GD Sessions</option>
            <option value="COMMON_MOCK">Common Mocks</option>
            <option value="PD">Personality Development</option>
            <option value="INDIVIDUAL_MOCK">Individual Mocks</option>
          </select>
          <select
            value={windowFilter}
            onChange={(e) => setWindowFilter(e.target.value as any)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
          >
            <option value="UPCOMING">Next 30 Days &amp; Recent</option>
            <option value="ALL">All Dates</option>
          </select>
        </div>
        <span className="text-[11px] font-bold text-slate-500">
          Showing {visibleMilestones.length} milestone(s) • {scheduledSessions.length} scheduled session(s)
        </span>
      </div>

      {/* Milestones Timeline Table */}
      {loading ? (
        <div className="py-16 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading batch milestones...
        </div>
      ) : visibleMilestones.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
          No upcoming batch milestones found in this filter.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Timeline</th>
                  <th className="py-3.5 px-4">Target Date</th>
                  <th className="py-3.5 px-4">Batch &amp; Course</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Milestone</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleMilestones.map((m) => (
                  <tr key={`${m.batchId}-${m.key}`} className="hover:bg-purple-50/30 transition">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                          m.daysFromNow === 0
                            ? "bg-rose-100 text-rose-700"
                            : m.daysFromNow === 1
                            ? "bg-amber-100 text-amber-800"
                            : m.daysFromNow < 0
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {m.daysFromNow < 0 ? (
                          <AlertCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {m.statusLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700 whitespace-nowrap">
                      {formatDate(m.dueDate)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{m.batchName}</div>
                      <div className="text-[11px] text-slate-500">
                        {m.courseTitle} • {m.mode}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          TYPE_STYLES[m.type] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {m.type.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">{m.label}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {(() => {
                        const matched = scheduledSessions.find((s) => {
                          const coversBatch =
                            s.batchId === m.batchId ||
                            (Array.isArray(s.batchIds) && s.batchIds.includes(m.batchId));
                          if (!coversBatch || s.sessionType !== m.type) return false;
                          if (s.title && s.title.toLowerCase().includes(m.label.toLowerCase())) return true;
                          if (Array.isArray(s.mergeLabels)) {
                            return s.mergeLabels.some(
                              (ml: any) =>
                                ml?.batchId === m.batchId &&
                                String(ml?.label || "").toLowerCase() === m.label.toLowerCase()
                            );
                          }
                          return false;
                        });
                        if (matched) {
                          return (
                            <a
                              href={matched.meetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Video className="w-3 h-3" /> Join Meet
                            </a>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => openScheduleSingle(m)}
                            className="px-3 py-1.5 rounded-xl jvm-gradient-bg text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Video className="w-3 h-3" /> Schedule
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule / Merge Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm">
                {modalForm.batchIds.length > 1 ? "Merge & Schedule Session" : "Schedule Milestone Session"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleScheduleSubmit} className="p-5 space-y-3.5 text-xs">
              {modalForm.mergeLabels.length > 1 && (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-1">
                  <span className="font-black text-[#7C248C] text-[10px] uppercase tracking-wider block">
                    Merged Batch Labels
                  </span>
                  {modalForm.mergeLabels.map((ml) => (
                    <div key={ml.batchId} className="text-slate-800 font-bold">
                      • {ml.batchName}: {ml.label}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">Session Title *</label>
                <input
                  required
                  value={modalForm.title}
                  onChange={(e) => setModalForm({ ...modalForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={modalForm.scheduledDate}
                    onChange={(e) => setModalForm({ ...modalForm, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={modalForm.startTime}
                    onChange={(e) => setModalForm({ ...modalForm, startTime: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Meeting Link Source *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalForm({ ...modalForm, useConnectedGoogle: true })}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      modalForm.useConnectedGoogle
                        ? "bg-purple-50 border-[#7C248C] text-[#7C248C]"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    Auto Google Meet
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalForm({ ...modalForm, useConnectedGoogle: false })}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      !modalForm.useConnectedGoogle
                        ? "bg-purple-50 border-[#7C248C] text-[#7C248C]"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    Custom URL
                  </button>
                </div>

                {modalForm.useConnectedGoogle ? (
                  googleConnected?.isConnected ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                      Connected as <strong>{googleConnected.email || "Google Account"}</strong> — a Google Meet link will be auto-generated on submit!
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center justify-between gap-2">
                      <span>No Google Account connected yet.</span>
                      <a
                        href={googleConnected?.authUrl || "/api/trainer/google-account"}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-[#7C248C] shrink-0"
                      >
                        Connect Google
                      </a>
                    </div>
                  )
                ) : (
                  <input
                    type="url"
                    required
                    placeholder="https://meet.google.com/..."
                    value={modalForm.meetUrl}
                    onChange={(e) => setModalForm({ ...modalForm, meetUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl jvm-gradient-bg text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {saving ? "Scheduling..." : "Confirm Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
