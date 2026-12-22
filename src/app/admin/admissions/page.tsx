"use client";

import { useState, useEffect } from "react";
import { UserCheck, CheckCircle2, XCircle, Eye, Loader2, FileText } from "lucide-react";

export default function AdminAdmissionsPage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<any[]>([]);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchApps = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/admissions");
      const json = await res.json();
      if (json.success && json.data) {
        setApplications(json.data.applications || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const handleAction = async (id: string, action: string) => {
    let rejectionNote = "";
    if (action.startsWith("REJECT")) {
      const input = prompt("Enter rejection reason/note (sent to student via email):");
      if (input === null) return;
      rejectionNote = input;
    }

    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/admissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, rejectionNote }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Action failed");
      showToast("success", json.message || "Updated!");
      fetchApps();
    } catch (err: any) {
      showToast("error", err.message || "Failed to update application");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[110] px-4 py-3 rounded-2xl shadow-lg text-xs font-bold ${
            toast.type === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 px-6 py-6 sm:px-8 sm:py-7 shadow-xs flex items-center gap-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
          <UserCheck className="w-6 h-6" />
        </div>
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
            Onboarding Automation
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
            Student Admissions &amp; Approvals
          </h1>
          <p className="text-xs text-slate-500">
            Review payment proofs, send Terms &amp; Conditions PDF via Brevo, and approve final student onboarding.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
          No student applications yet. Share <strong>/apply</strong> with prospective students!
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-xs text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="font-extrabold text-slate-900 text-sm">{app.fullName}</div>
                  <div className="text-slate-500">
                    {app.email} • <strong>{app.courseTitle}</strong> ({app.mode})
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-50 text-[#7C248C] border border-purple-200 font-bold text-[10px]">
                  {app.status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-600">
                <div><strong>Education:</strong> {app.education} ({app.branchStream})</div>
                <div><strong>University:</strong> {app.university}</div>
                <div><strong>Marks:</strong> 10th {app.tenthPercentage} | 12th {app.twelfthPercentage} | Deg {app.degreePercentage}</div>
                <div><strong>PF Account:</strong> {app.hasPfAccount ? "YES" : "NO"}</div>
                <div><strong>Form 16:</strong> {app.hasForm16 ? "YES" : "NO"}</div>
                {app.companyName && <div><strong>Company:</strong> {app.companyName}</div>}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                <a href={app.paymentProofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold">
                  <Eye className="w-3.5 h-3.5" /> View Payment Proof
                </a>
                {app.signedTermsPdfUrl && (
                  <a href={app.signedTermsPdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7C248C] font-bold border border-purple-200">
                    <FileText className="w-3.5 h-3.5" /> View Signed T&amp;C PDF
                  </a>
                )}

                {app.status === "PENDING_PAYMENT_REVIEW" && (
                  <div className="flex items-center gap-2 ml-auto">
                    <button disabled={busyId === app.id} onClick={() => handleAction(app.id, "APPROVE_PAYMENT")} className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Send T&amp;C PDF
                    </button>
                    <button disabled={busyId === app.id} onClick={() => handleAction(app.id, "REJECT_PAYMENT")} className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1 cursor-pointer">
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}

                {app.status === "TERMS_SUBMITTED" && (
                  <div className="flex items-center gap-2 ml-auto">
                    <button disabled={busyId === app.id} onClick={() => handleAction(app.id, "APPROVE_FINAL")} className="px-3.5 py-1.5 rounded-xl jvm-gradient-bg text-white font-bold flex items-center gap-1 cursor-pointer">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Final Approve &amp; Enroll Student
                    </button>
                    <button disabled={busyId === app.id} onClick={() => handleAction(app.id, "REJECT_TERMS")} className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1 cursor-pointer">
                      <XCircle className="w-3.5 h-3.5" /> Reject PDF
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
