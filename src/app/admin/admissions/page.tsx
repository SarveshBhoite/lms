"use client";

import { useState, useEffect } from "react";
import { UserCheck, CheckCircle2, XCircle, Eye, Loader2, FileText, X } from "lucide-react";

function AdmissionStepper({ status }: { status: string }) {
  const step1Done = ["TERMS_PENDING", "TERMS_SUBMITTED", "TERMS_REJECTED", "APPROVED"].includes(status);
  const step2Done = ["APPROVED"].includes(status);
  const step2Active = ["TERMS_PENDING", "TERMS_SUBMITTED", "TERMS_REJECTED"].includes(status);
  const step3Done = status === "APPROVED";

  const steps = [
    { label: "1. Form & Payment", done: step1Done, active: status === "PENDING_PAYMENT_REVIEW" || status === "PAYMENT_REJECTED" },
    { label: "2. Terms PDF", done: step2Done, active: step2Active },
    { label: "3. Enrolled", done: step3Done, active: false },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {steps.map((s, i) => (
        <div key={s.label} className="flex items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
              s.done
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : s.active
                ? "bg-purple-50 text-[#7C248C] border-purple-300"
                : "bg-slate-50 text-slate-400 border-slate-200"
            }`}
          >
            {s.done ? "✓ " : ""}{s.label}
          </span>
          {i < steps.length - 1 && <span className="text-slate-300 text-xs">→</span>}
        </div>
      ))}
    </div>
  );
}

export default function AdminAdmissionsPage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [previewFile, setPreviewFile] = useState<{ url: string; title: string } | null>(null);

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
        const list = json.data.applications || [];
        setApplications(list);
        setBatches(json.data.batches || []);
        if (selectedApp) {
          const updated = list.find((a: any) => a.id === selectedApp.id);
          if (updated) setSelectedApp(updated);
        }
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
    setBusyAction(action);
    try {
      const res = await fetch(`/api/admin/admissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rejectionNote,
          ...(action === "APPROVE_FINAL" && selectedBatchId ? { batchId: selectedBatchId } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Action failed");
      showToast("success", json.message || "Updated!");
      fetchApps();
    } catch (err: any) {
      showToast("error", err.message || "Failed to update application");
    } finally {
      setBusyId(null);
      setBusyAction(null);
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
            Click any application row to view full submitted details, payment proof, Terms PDF, and approval actions.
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
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-4">Applicant</th>
                  <th className="p-4">Course &amp; Mode</th>
                  <th className="p-4">Onboarding Progress</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className="hover:bg-purple-50/40 transition cursor-pointer"
                  >
                    <td className="p-4">
                      <div className="font-extrabold text-slate-900">{app.fullName}</div>
                      <div className="text-[11px] text-slate-500">{app.email}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{app.courseTitle}</div>
                      <div className="text-[10px] font-mono text-[#7C248C] font-bold">{app.mode}</div>
                    </td>
                    <td className="p-4">
                      <AdmissionStepper status={app.status} />
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full bg-purple-50 text-[#7C248C] border border-purple-200 font-bold text-[10px] whitespace-nowrap">
                        {app.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedApp(app);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-[#7C248C] hover:text-white text-slate-700 font-bold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Application Details Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 md:pl-72">
          <div className="w-full max-w-3xl max-h-[88vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-xs">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-extrabold">{selectedApp.fullName}</h3>
                <p className="text-[11px] text-slate-300">
                  {selectedApp.email} • {selectedApp.courseTitle} ({selectedApp.mode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700">Current Step:</span>
                <AdmissionStepper status={selectedApp.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-100 text-slate-700">
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Full Name</span><span className="font-semibold text-slate-900">{selectedApp.fullName}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Email</span><span className="font-semibold text-slate-900">{selectedApp.email}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Course &amp; Mode</span><span className="font-semibold text-slate-900">{selectedApp.courseTitle} ({selectedApp.mode})</span></div>
                <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/70">
                  <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Permanent Address</span><span className="text-slate-800">{selectedApp.permanentAddress}</span></div>
                  <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Current Address</span><span className="text-slate-800">{selectedApp.currentAddress}</span></div>
                </div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">Education</span><span className="font-semibold text-slate-900">{selectedApp.education}</span></div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">University</span><span className="font-semibold text-slate-900">{selectedApp.university}</span></div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">Branch / Stream</span><span className="font-semibold text-slate-900">{selectedApp.branchStream}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">10th Percentage</span><span className="font-semibold text-slate-900">{selectedApp.tenthPercentage}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">12th Percentage</span><span className="font-semibold text-slate-900">{selectedApp.twelfthPercentage}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Degree Percentage</span><span className="font-semibold text-slate-900">{selectedApp.degreePercentage}</span></div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">Company Name</span><span className="font-semibold text-slate-900">{selectedApp.companyName || "N/A"}</span></div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">Joining Date</span><span className="font-semibold text-slate-900">{selectedApp.companyJoiningDate ? new Date(selectedApp.companyJoiningDate).toLocaleDateString() : "N/A"}</span></div>
                <div className="pt-2 border-t border-slate-200/70"><span className="text-[10px] font-bold uppercase text-slate-400 block">Expected Package</span><span className="font-semibold text-slate-900">{selectedApp.expectedPackage || "N/A"}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Have PF Account?</span><span className="font-semibold text-slate-900">{selectedApp.hasPfAccount ? "YES" : "NO"}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Have Form 16?</span><span className="font-semibold text-slate-900">{selectedApp.hasForm16 ? "YES" : "NO"}</span></div>
                <div><span className="text-[10px] font-bold uppercase text-slate-400 block">UTR / Reference No.</span><span className="font-mono font-semibold text-slate-900">{selectedApp.utrNumber || "Not provided"}</span></div>
              </div>

              {selectedApp.rejectionNote && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                  <strong>Rejection Note:</strong> {selectedApp.rejectionNote}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewFile({
                      url: selectedApp.paymentProofUrl,
                      title: `${selectedApp.fullName} — Payment Proof`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> View Payment Proof
                </button>
                {selectedApp.signedTermsPdfUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        url: selectedApp.signedTermsPdfUrl,
                        title: `${selectedApp.fullName} — Signed Terms & Conditions PDF`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7C248C] font-bold border border-purple-200 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> View Signed T&amp;C PDF
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
              {selectedApp.status === "PENDING_PAYMENT_REVIEW" && (
                <>
                  <button
                    disabled={busyId === selectedApp.id}
                    onClick={() => handleAction(selectedApp.id, "APPROVE_PAYMENT")}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    {busyId === selectedApp.id && busyAction === "APPROVE_PAYMENT" ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Approving &amp; Sending Email...</>
                    ) : (
                      <><CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Send T&amp;C PDF</>
                    )}
                  </button>
                  <button
                    disabled={busyId === selectedApp.id}
                    onClick={() => handleAction(selectedApp.id, "REJECT_PAYMENT")}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    {busyId === selectedApp.id && busyAction === "REJECT_PAYMENT" ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Rejecting...</>
                    ) : (
                      <><XCircle className="w-3.5 h-3.5" /> Reject</>
                    )}
                  </button>
                </>
              )}
              {selectedApp.status === "TERMS_SUBMITTED" && (
                <>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold mr-auto"
                  >
                    <option value="">No Batch Assigned Yet (Optional)</option>
                    {batches
                      .filter((b) => b.courseId === selectedApp.courseId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          Assign Batch: {b.name}
                        </option>
                      ))}
                  </select>
                  <button
                    disabled={busyId === selectedApp.id}
                    onClick={() => handleAction(selectedApp.id, "APPROVE_FINAL")}
                    className="px-4 py-2 rounded-xl jvm-gradient-bg text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    {busyId === selectedApp.id && busyAction === "APPROVE_FINAL" ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Enrolling &amp; Sending Email...</>
                    ) : (
                      <><CheckCircle2 className="w-3.5 h-3.5" /> Final Approve &amp; Enroll Student</>
                    )}
                  </button>
                  <button
                    disabled={busyId === selectedApp.id}
                    onClick={() => handleAction(selectedApp.id, "REJECT_TERMS")}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    {busyId === selectedApp.id && busyAction === "REJECT_TERMS" ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Rejecting...</>
                    ) : (
                      <><XCircle className="w-3.5 h-3.5" /> Reject PDF</>
                    )}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App File Preview Modal (Payment Proof / Signed PDF) */}
      {previewFile && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 md:pl-72">
          <div className="w-full max-w-4xl h-[86vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <h4 className="font-extrabold text-sm truncate">{previewFile.title}</h4>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-3 overflow-hidden flex items-center justify-center">
              {previewFile.url.toLowerCase().includes(".pdf") ? (
                <iframe
                  src={`${previewFile.url}#toolbar=1&navpanes=0`}
                  title={previewFile.title}
                  className="w-full h-full rounded-2xl bg-white border border-slate-200"
                />
              ) : (
                <img
                  src={previewFile.url}
                  alt={previewFile.title}
                  className="max-h-full max-w-full object-contain rounded-xl shadow-md"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
