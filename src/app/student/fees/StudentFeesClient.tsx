"use client";

import { useState, useEffect } from "react";
import {
  IndianRupee,
  QrCode,
  Maximize2,
  X,
  Upload,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Copy,
  Eye,
} from "lucide-react";

export default function StudentFeesClient() {
  const [loading, setLoading] = useState(true);
  const [feePlans, setFeePlans] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [payModalInst, setPayModalInst] = useState<any>(null);
  const [payProofFile, setPayProofFile] = useState<File | null>(null);
  const [previewProof, setPreviewProof] = useState<{ url: string; title: string } | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [utrInputs, setUtrInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchFees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/fees");
      const json = await res.json();
      if (json.success && json.data) {
        setFeePlans(json.data.feePlans || []);
        setSettings(json.data.settings || null);
      }
    } catch (err) {
      console.error("Failed to fetch student fees:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handleSubmitProof = async (installmentId: string, file: File) => {
    setUploadingId(installmentId);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "fees");
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upJson = await upRes.json();
      if (!upRes.ok || !upJson.success) throw new Error(upJson.error || "Failed to upload proof");

      const subRes = await fetch(`/api/student/fees/installments/${installmentId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofUrl: upJson.url,
          utrNumber: utrInputs[installmentId] || "",
        }),
      });
      const subJson = await subRes.json();
      if (!subRes.ok || !subJson.success) throw new Error(subJson.error || "Failed to submit proof");

      showToast("success", "Payment proof submitted for admin verification!");
      fetchFees();
    } catch (err: any) {
      showToast("error", err.message || "Failed to submit proof");
    } finally {
      setUploadingId(null);
    }
  };

  const totalAmount = feePlans.reduce((s, p) => s + (p.totalAmount || 0), 0);
  const totalPaid = feePlans
    .flatMap((p) => p.installments || [])
    .filter((i: any) => i.status === "APPROVED")
    .reduce((s: number, i: any) => s + (i.amount || 0), 0);

  return (
    <div className="p-6 sm:p-10 max-w-6xl mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[110] px-4 py-3 rounded-2xl shadow-lg text-xs font-bold ${
            toast.type === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Hero Header Banner matching LMS theme */}
      <div className="relative overflow-hidden rounded-3xl jvm-gradient-bg px-6 py-6 sm:px-8 sm:py-7 text-white shadow-lg shadow-purple-900/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-mono font-bold uppercase tracking-wider">
            Student Billing &amp; Payments
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
            <span>My Fees &amp; Installments</span>
          </h1>
          <p className="text-xs text-white/85 max-w-xl">
            View your pending fees, scan the institution UPI QR code, and upload your payment proof for admin verification.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md text-center">
            <div className="text-[10px] font-mono uppercase text-white/80">Total Fee</div>
            <div className="text-lg font-black">₹{totalAmount.toLocaleString()}</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md text-center">
            <div className="text-[10px] font-mono uppercase text-white/80">Pending</div>
            <div className="text-lg font-black">₹{Math.max(0, totalAmount - totalPaid).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Fee</div>
          <div className="text-2xl font-black text-slate-900 mt-1">₹{totalAmount.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-emerald-600">Paid (Approved)</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">₹{totalPaid.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-rose-600">Pending Balance</div>
          <div className="text-2xl font-black text-rose-700 mt-1">
            ₹{Math.max(0, totalAmount - totalPaid).toLocaleString()}
          </div>
        </div>
      </div>

      {/* UPI Payment Details (Respects Admin Visibility Toggles) */}
      {(() => {
        const showQr = Boolean(settings?.showQrCode !== false && settings?.upiQrUrl);
        const showUpi = Boolean(settings?.showUpiId !== false && settings?.upiId);
        const showBank = Boolean(
          settings?.showBankDetails !== false &&
            (settings?.bankName || settings?.accountNumber || settings?.ifscCode)
        );
        if (!showQr && !showUpi && !showBank) return null;
        return (
          <div className="bg-white rounded-3xl border border-purple-200 p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start shadow-xs">
            {showQr && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="group flex flex-col items-center shrink-0 cursor-pointer"
                title="Click to enlarge QR code"
              >
                <img
                  src={settings.upiQrUrl}
                  alt="UPI QR Code"
                  className="w-36 h-36 rounded-2xl border border-slate-200 object-contain bg-white p-1.5 group-hover:border-[#7C248C] transition"
                />
                <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#7C248C]">
                  <Maximize2 className="w-3 h-3" /> Tap to enlarge QR
                </span>
              </button>
            )}
            <div className="space-y-2 text-xs flex-1">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#7C248C]" /> Official Payment Details
              </h3>
              {showUpi && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {settings.upiId}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(settings.upiId);
                      showToast("success", "UPI ID copied!");
                    }}
                    className="text-[#7C248C] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
              )}
              {showBank && (
                <>
                  <p className="text-slate-600">
                    {settings.bankName && <><strong>Bank:</strong> {settings.bankName} • </>}
                    {settings.accountNumber && <><strong>A/C:</strong> {settings.accountNumber} • </>}
                    {settings.ifscCode && <><strong>IFSC:</strong> {settings.ifscCode}</>}
                  </p>
                  {settings.accountHolder && (
                    <p className="text-slate-600">
                      <strong>Account Holder:</strong> {settings.accountHolder}
                    </p>
                  )}
                </>
              )}
              {settings?.instructions && (
                <p className="text-slate-500 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {settings.instructions}
                </p>
              )}
            </div>

            {showQrModal && showQr && (
              <div
                className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setShowQrModal(false)}
              >
                <div
                  className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-slate-900 text-sm">Scan UPI QR to Pay</h4>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(false)}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <img
                    src={settings.upiQrUrl}
                    alt="UPI QR Code Large"
                    className="w-72 h-72 mx-auto object-contain rounded-2xl border border-slate-200 p-2 bg-white"
                  />
                  {showUpi && (
                    <p className="font-mono font-bold text-xs text-slate-800">{settings.upiId}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading your fee schedule...
        </div>
      ) : feePlans.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
          No fee plans have been assigned to your account yet.
        </div>
      ) : (
        feePlans.map((plan) => (
          <div key={plan.id} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">{plan.courseTitle}</h3>
                {plan.notes && <p className="text-[11px] text-slate-500">{plan.notes}</p>}
              </div>
              <div className="text-sm font-black text-[#7C248C]">₹{plan.totalAmount.toLocaleString()}</div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Installment</th>
                    <th className="py-3 px-4">Due / Paid Date</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">UTR / Reference</th>
                    <th className="py-3 px-4 text-right">Action / Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(plan.installments || []).map((inst: any) => (
                    <tr key={inst.id} className="hover:bg-purple-50/30 transition align-middle">
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-slate-900">{inst.title}</div>
                        {inst.adminRemarks && (
                          <div className="text-[11px] text-rose-600 mt-0.5">
                            <strong>Note:</strong> {inst.adminRemarks}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold">
                        {inst.status === "APPROVED" ? (
                          <span className="text-emerald-700">
                            Paid:{" "}
                            {new Date(inst.reviewedAt || inst.submittedAt || inst.dueDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        ) : inst.dueDate ? (
                          <span className="text-slate-600">
                            {new Date(inst.dueDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">
                        ₹{inst.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                            inst.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-700"
                              : inst.status === "UNDER_REVIEW"
                              ? "bg-amber-100 text-amber-800"
                              : inst.status === "REJECTED"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {inst.status === "APPROVED" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : inst.status === "REJECTED" ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {inst.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 min-w-[140px]">
                        <span className="font-mono text-[11px] text-slate-600">
                          {inst.utrNumber || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {inst.proofUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewProof({
                                  url: inst.proofUrl,
                                  title: `${plan.courseTitle} — ${inst.title} Proof`,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-purple-50 text-[#7C248C] font-bold text-[11px] transition cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> Proof
                            </button>
                          )}
                          {(inst.status === "PENDING" || inst.status === "REJECTED") && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayModalInst({ ...inst, courseTitle: plan.courseTitle });
                                setPayProofFile(null);
                              }}
                              className="px-3 py-1.5 rounded-lg jvm-gradient-bg text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95 transition"
                            >
                              <Upload className="w-3 h-3" />{" "}
                              {inst.status === "REJECTED" ? "Resubmit Payment" : "Pay Installment"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {/* Pay Installment Modal */}
      {payModalInst && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPayModalInst(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">Pay {payModalInst.title}</h3>
                <p className="text-[11px] text-white/80">
                  {payModalInst.courseTitle} • ₹{payModalInst.amount.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalInst(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {payModalInst.adminRemarks && payModalInst.status === "REJECTED" && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  <strong>Admin Note:</strong> {payModalInst.adminRemarks}
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  UTR / Transaction Reference No. (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Enter UPI / bank reference number"
                  value={utrInputs[payModalInst.id] || ""}
                  onChange={(e) =>
                    setUtrInputs({ ...utrInputs, [payModalInst.id]: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Payment Proof Screenshot / PDF *
                </label>
                <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/30 cursor-pointer hover:border-[#7C248C] transition text-center">
                  <Upload className="w-5 h-5 text-[#7C248C] mb-1" />
                  <span className="font-bold text-slate-800">
                    {payProofFile ? payProofFile.name : "Choose Payment Proof File *"}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, or PDF (required)</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setPayProofFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayModalInst(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!payProofFile || uploadingId === payModalInst.id}
                  onClick={async () => {
                    if (!payProofFile) return;
                    await handleSubmitProof(payModalInst.id, payProofFile);
                    setPayModalInst(null);
                    setPayProofFile(null);
                  }}
                  className="px-4 py-2 rounded-xl jvm-gradient-bg text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {uploadingId === payModalInst.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Payment Proof"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-App Payment Proof Viewer Modal */}
      {previewProof && (
        <div
          className="fixed inset-0 z-[210] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="w-full max-w-4xl h-[86vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#10162F] text-white flex items-center justify-between shrink-0">
              <span className="font-extrabold text-sm truncate">{previewProof.title}</span>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-3 flex items-center justify-center overflow-hidden">
              {previewProof.url.toLowerCase().includes(".pdf") ? (
                <iframe
                  src={`${previewProof.url}#toolbar=1&navpanes=0`}
                  title={previewProof.title}
                  className="w-full h-full rounded-2xl bg-white border border-slate-200"
                />
              ) : (
                <img
                  src={previewProof.url}
                  alt={previewProof.title}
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
