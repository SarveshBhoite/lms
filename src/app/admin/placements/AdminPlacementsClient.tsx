"use client";

import { useState, useEffect } from "react";
import {
  Trophy,
  Upload,
  Loader2,
  Trash2,
  Send,
  Building2,
  IndianRupee,
  Mail,
  Users,
  Briefcase,
} from "lucide-react";

interface Placement {
  id: string;
  studentName: string;
  company: string;
  role?: string | null;
  ctc: string;
  imageUrl?: string | null;
  message?: string | null;
  notifiedCount: number;
  createdAt: string;
}

export default function AdminPlacementsClient() {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState({
    studentName: "",
    company: "",
    role: "",
    ctc: "",
    imageUrl: "",
    message: "",
    sendEmail: true,
  });

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPlacements = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/placements");
      const json = await res.json();
      if (json.success) setPlacements(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("error", "Please select a valid image file.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/image", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Upload failed");
      setForm((prev) => ({ ...prev, imageUrl: json.url }));
      showToast("success", "Student photo uploaded!");
    } catch (err: any) {
      showToast("error", err.message || "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/placements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to publish");
      showToast("success", json.message || "Placement published & students notified!");
      setForm({
        studentName: "",
        company: "",
        role: "",
        ctc: "",
        imageUrl: "",
        message: "",
        sendEmail: true,
      });
      fetchPlacements();
    } catch (err: any) {
      showToast("error", err.message || "Failed to publish placement");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this placement record?")) return;
    try {
      const res = await fetch(`/api/admin/placements?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Delete failed");
      setPlacements((prev) => prev.filter((p) => p.id !== id));
      showToast("success", "Placement deleted.");
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete");
    }
  };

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

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 px-6 py-6 sm:px-8 sm:py-7 shadow-xs flex items-center gap-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
          <Trophy className="w-6 h-6" />
        </div>
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
            Success Broadcasts
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
            Student Placements &amp; Alerts
          </h1>
          <p className="text-xs text-slate-500">
            Celebrate placed students by uploading their photo, company, and CTC — automatically notifies all active students.
          </p>
        </div>
      </div>

      {/* Add Placement Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5 text-xs"
      >
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Send className="w-4 h-4 text-[#7C248C]" /> Post New Placement &amp; Notify All Students
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Photo Upload */}
          <div className="lg:col-span-3 flex flex-col items-center gap-2">
            <label className="w-full aspect-square max-w-[180px] rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 hover:border-[#7C248C] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition relative">
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="Student" className="w-full h-full object-cover" />
              ) : uploading ? (
                <Loader2 className="w-6 h-6 text-[#7C248C] animate-spin" />
              ) : (
                <div className="text-center p-3">
                  <Upload className="w-6 h-6 text-[#7C248C] mx-auto mb-1" />
                  <span className="font-bold text-slate-700 block">Upload Photo</span>
                  <span className="text-[10px] text-slate-400">PNG / JPG / WEBP</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {form.imageUrl && (
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, imageUrl: "" }))}
                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Remove Photo
              </button>
            )}
          </div>

          {/* Fields */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Student Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Company Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Deloitte / TCS / Infosys"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">CTC / Package *</label>
              <input
                type="text"
                required
                placeholder="e.g. ₹12 LPA"
                value={form.ctc}
                onChange={(e) => setForm({ ...form, ctc: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Role / Designation (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Data Engineer"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Short Message / Note (Optional)</label>
              <textarea
                rows={2}
                placeholder="e.g. Proud moment for JVM Institute! Keep working hard everyone."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.sendEmail}
                  onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                  className="w-4 h-4 accent-[#7C248C] rounded cursor-pointer"
                />
                <Mail className="w-3.5 h-3.5 text-[#7C248C]" />
                <span className="font-bold text-slate-700">
                  Also send email to all active students (Brevo)
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="px-5 py-2.5 rounded-xl jvm-gradient-bg text-white font-black inline-flex items-center gap-2 shadow-md shadow-purple-900/20 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Publishing &amp; Notifying...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Publish &amp; Notify All Students
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Published Placements Wall */}
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">
          Published Placements ({placements.length})
        </h2>

        {loading ? (
          <div className="py-12 flex items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading placements...
          </div>
        ) : placements.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
            No placements published yet. Add your first placed student above!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {placements.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div className="h-44 bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center overflow-hidden relative">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.studentName} className="w-full h-full object-cover" />
                  ) : (
                    <Trophy className="w-12 h-12 text-purple-300" />
                  )}
                  <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/95 border border-pink-200 text-[#E01E6A] text-xs font-black shadow-sm inline-flex items-center gap-1">
                    <IndianRupee className="w-3 h-3" /> {p.ctc}
                  </span>
                </div>

                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between text-xs">
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-900">{p.studentName}</h3>
                    <div className="flex items-center gap-1.5 font-bold text-[#7C248C]">
                      <Building2 className="w-3.5 h-3.5" /> {p.company}
                    </div>
                    {p.role && (
                      <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {p.role}
                      </div>
                    )}
                    {p.message && <p className="text-slate-500 pt-1 leading-relaxed">{p.message}</p>}
                  </div>

                  <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                      <Users className="w-3 h-3 text-[#7C248C]" /> Notified {p.notifiedCount} students
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Delete placement"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
