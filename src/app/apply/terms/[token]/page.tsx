"use client";

import { useState, useEffect, use } from "react";
import { Upload, CheckCircle2, Lock, Loader2, AlertTriangle, ShieldCheck, BookOpen, Video, Award } from "lucide-react";

export default function TermsUploadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [loading, setLoading] = useState(true);
  const [app, setApp] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/apply/terms/${token}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Invalid link");
      setApp(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleConfirmUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/apply/terms/${token}`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Upload failed");
      setShowConfirm(false);
      await load();
    } catch (err: any) {
      setError(err.message);
      setShowConfirm(false);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-[#FAFAFC] to-pink-50 flex items-center justify-center text-slate-500 text-xs gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#7C248C]" /> Loading your admission status...
      </div>
    );
  }

  const isLocked = app?.signedTermsPdfUrl && app?.status !== "TERMS_REJECTED";

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-[#FAFAFC] to-pink-50 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full bg-purple-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-pink-400/20 blur-3xl pointer-events-none" />

        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl shadow-purple-900/10 border border-white/80 bg-white relative z-10">
          {/* Left Educational Brand Panel */}
          <div className="md:col-span-5 jvm-gradient-bg p-8 text-white flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-10 bg-white px-2.5 py-1.5 rounded-xl" />
              <div className="space-y-2 pt-2">
                <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 font-bold">
                  Student Onboarding
                </span>
                <h2 className="text-2xl font-black leading-tight">
                  Almost There! Complete Your Admission
                </h2>
                <p className="text-xs text-white/85 leading-relaxed">
                  You&apos;re one final step away from unlocking your JVM Institute LMS learning dashboard, live sessions, and resources.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3 bg-white/10 rounded-2xl p-3">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Structured Modules &amp; Practice Banks</span>
              </div>
              <div className="flex items-center gap-3 bg-white/10 rounded-2xl p-3">
                <Video className="w-4 h-4 shrink-0" />
                <span>Live Classes &amp; HD Recorded Lectures</span>
              </div>
              <div className="flex items-center gap-3 bg-white/10 rounded-2xl p-3">
                <Award className="w-4 h-4 shrink-0" />
                <span>Verified Digital Course Certificates</span>
              </div>
            </div>
          </div>

          {/* Right Form / Status Panel */}
          <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6 text-xs">
            {/* 3-Step Progress Stepper */}
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ✓ 1. Form &amp; Payment
              </span>
              <span className="text-slate-300">→</span>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                  isLocked
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-purple-50 text-[#7C248C] border-purple-300"
                }`}
              >
                {isLocked ? "✓ " : ""}2. Terms PDF
              </span>
              <span className="text-slate-300">→</span>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                  app?.status === "APPROVED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
              >
                {app?.status === "APPROVED" ? "✓ " : ""}3. Enrolled
              </span>
            </div>

            <div className="text-center space-y-1">
              <h1 className="text-xl font-black text-slate-900">Terms &amp; Conditions PDF Submission</h1>
              {app && (
                <p className="text-slate-500">
                  Applicant: <strong className="text-slate-900">{app.fullName}</strong> ({app.email})
                </p>
              )}
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {error}
              </div>
            )}

            {app?.status === "TERMS_REJECTED" && app.rejectionNote && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                <strong>Previous PDF Rejected:</strong> {app.rejectionNote}
              </div>
            )}

            {app?.status === "PENDING_PAYMENT_REVIEW" ? (
              <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                <h2 className="text-sm font-extrabold text-amber-900">Payment Proof Under Review</h2>
                <p className="text-amber-800">
                  Your admission form and payment proof are currently being verified by Admin. Once approved, you&apos;ll receive your Terms &amp; Conditions PDF by email.
                </p>
              </div>
            ) : app?.status === "PAYMENT_REJECTED" ? (
              <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2">
                <h2 className="text-sm font-extrabold text-rose-900">Application Not Approved</h2>
                <p className="text-rose-800">
                  <strong>Admin Note:</strong> {app.rejectionNote || "Please contact JVM Institute support."}
                </p>
              </div>
            ) : isLocked ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-base font-extrabold text-emerald-900">Submitted &amp; Permanently Locked</h2>
                <p className="text-emerald-800">
                  Your signed Terms &amp; Conditions PDF has been received and locked. It cannot be edited, re-uploaded, or deleted. Our admin team will complete your final enrollment shortly!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 cursor-pointer hover:border-[#7C248C] transition overflow-hidden">
                  <Upload className="w-7 h-7 text-[#7C248C] mb-1.5 shrink-0" />
                  <span className="font-bold text-slate-800 text-center break-all max-w-full px-2">
                    {file ? file.name : "Select your signed/edited Terms & Conditions PDF"}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">PDF format only</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  disabled={!file || uploading}
                  onClick={() => setShowConfirm(true)}
                  className="w-full py-3.5 rounded-2xl jvm-gradient-bg jvm-gradient-hover text-white font-bold text-sm disabled:opacity-50 cursor-pointer shadow-md shadow-purple-900/20 flex items-center justify-center gap-2 transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Submit Signed Terms PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-Viewport Confirmation Modal (outside backdrop-blur card!) */}
      {showConfirm && (
        <div className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-7 space-y-4 shadow-2xl border border-slate-100 text-xs">
            <div className="flex items-center gap-2.5 text-amber-600 font-extrabold text-base">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span>Confirm Final Upload</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to submit{" "}
              <strong className="text-slate-900 break-all">{file?.name}</strong>? Once uploaded, this file will be{" "}
              <strong>permanently locked</strong> — you will <strong>not</strong> be able to re-upload, edit, or delete it.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handleConfirmUpload}
                className="px-5 py-2.5 rounded-xl jvm-gradient-bg jvm-gradient-hover text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-purple-900/20 transition"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Yes, Submit &amp; Lock</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
