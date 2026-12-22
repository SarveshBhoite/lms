"use client";

import { useState, useEffect, use } from "react";
import { Upload, CheckCircle2, Lock, Loader2, AlertTriangle } from "lucide-react";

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
      <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center text-slate-400 text-xs gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading...
      </div>
    );
  }

  const isLocked = app?.signedTermsPdfUrl && app?.status !== "TERMS_REJECTED";

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-5 text-xs">
        <div className="text-center space-y-2">
          <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-10 mx-auto" />
          <h1 className="text-xl font-black text-slate-900">Terms &amp; Conditions PDF Submission</h1>
          {app && (
            <p className="text-slate-500">
              Applicant: <strong className="text-slate-900">{app.fullName}</strong> ({app.email})
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
            {error}
          </div>
        )}

        {app?.status === "TERMS_REJECTED" && app.rejectionNote && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
            <strong>Previous PDF Rejected:</strong> {app.rejectionNote}
          </div>
        )}

        {isLocked ? (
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
            <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 cursor-pointer hover:border-[#7C248C] transition">
              <Upload className="w-7 h-7 text-[#7C248C] mb-1.5" />
              <span className="font-bold text-slate-800 text-center">
                {file ? file.name : "Select your signed/edited Terms & Conditions PDF"}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">PDF format only</span>
              <input type="file" accept=".pdf,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
            </label>

            <button
              type="button"
              disabled={!file || uploading}
              onClick={() => setShowConfirm(true)}
              className="w-full py-3 rounded-2xl jvm-gradient-bg text-white font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              Submit Signed Terms PDF
            </button>
          </div>
        )}

        {showConfirm && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-3xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-2 text-amber-600 font-extrabold text-sm">
                <AlertTriangle className="w-5 h-5" /> Confirm Final Upload
              </div>
              <p className="text-slate-600 leading-relaxed">
                Are you sure you want to submit <strong>{file?.name}</strong>? Once uploaded, this file will be <strong>permanently locked</strong> — you will <strong>not</strong> be able to re-upload, edit, or delete it.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleConfirmUpload}
                  className="px-5 py-2 rounded-xl jvm-gradient-bg text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Yes, Submit &amp; Lock</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
