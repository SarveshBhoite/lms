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
  Download,
} from "lucide-react";

export default function StudentFeesClient() {
  const [loading, setLoading] = useState(true);
  const [feePlans, setFeePlans] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [studentInfo, setStudentInfo] = useState<{ name: string; email: string } | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [payModalInst, setPayModalInst] = useState<any>(null);
  const [payProofFile, setPayProofFile] = useState<File | null>(null);
  const [previewProof, setPreviewProof] = useState<{ url: string; title: string } | null>(null);
  const [invoiceData, setInvoiceData] = useState<any>(null);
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
        setStudentInfo(json.data.student || null);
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

      {/* Placement Support Fees (After Placement Rule) */}
      <div className="bg-gradient-to-r from-[#F8F5FF] via-white to-[#FFF4F8] rounded-3xl border border-purple-200/80 p-5 space-y-2.5 text-xs shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-900">
          Placement Support Fees <span className="text-[#7C248C] font-semibold">(After Placement)</span>
        </h3>
        <p className="text-slate-600 leading-relaxed">
          At JVM Institute, placement support fees are payable after successful placement. You can choose either option:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-white border border-purple-100">
            <div className="font-extrabold text-[#10162F]">Option 1: Payment from First Salary</div>
            <p className="text-slate-600 mt-1">
              Pay an amount equivalent to your first month&apos;s salary (e.g., if ₹90,000 pay ₹90,000; if ₹80,000 pay ₹80,000).
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-pink-100">
            <div className="font-extrabold text-[#10162F]">Option 2: One-Time After Offer Letter</div>
            <p className="text-slate-600 mt-1">
              Pay a fixed one-time placement support fee of <strong className="text-[#E01E6A]">₹50,000</strong> on the first day after receiving your offer letter.
            </p>
          </div>
        </div>
      </div>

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
                          {inst.status === "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => {
                                const approvedList = (plan.installments || [])
                                  .filter((i: any) => i.status === "APPROVED")
                                  .map((i: any) => ({
                                    title: i.title,
                                    amount: i.amount,
                                    paidDate: i.reviewedAt || i.submittedAt || i.dueDate,
                                  }));
                                const paidSoFar = approvedList.reduce((s: number, i: any) => s + (i.amount || 0), 0);
                                setInvoiceData({
                                  invoiceNumber: inst.invoiceNumber
                                    ? `JVM-INV-${String(inst.invoiceNumber).padStart(4, "0")}`
                                    : `JVM-INV-${String(inst.id).slice(-6).toUpperCase()}`,
                                  studentName: studentInfo?.name || "Student",
                                  studentEmail: studentInfo?.email || "",
                                  courseTitle: plan.courseTitle,
                                  mode: plan.mode || "ONLINE",
                                  installmentTitle: inst.title,
                                  amountPaid: inst.amount,
                                  totalFee: plan.totalAmount,
                                  totalPaidSoFar: paidSoFar,
                                  remainingBalance: Math.max(0, plan.totalAmount - paidSoFar),
                                  paidDate: inst.reviewedAt || inst.submittedAt || inst.dueDate,
                                  utrNumber: inst.utrNumber,
                                  allPaidRows: approvedList,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-[11px] transition cursor-pointer"
                            >
                              Invoice
                            </button>
                          )}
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
      {/* Official Printable Invoice Modal */}
      {invoiceData && (
        <div
          className="fixed inset-0 z-[220] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInvoiceData(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] p-6 text-white flex items-center justify-between gap-4">
              <div>
                <div className="bg-white rounded-xl px-2.5 py-1 inline-block mb-2">
                  <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-7 w-auto object-contain" />
                </div>
                <div className="text-[11px] opacity-90">JVM Institute Pvt. Ltd. • Baner, Pune</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-widest opacity-80">Official Receipt</div>
                <div className="text-sm font-black font-mono mt-0.5">{invoiceData.invoiceNumber}</div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Course</span>
                  <span className="font-bold text-slate-900">{invoiceData.courseTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Installment</span>
                  <span className="font-bold text-slate-900">{invoiceData.installmentTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Date</span>
                  <span className="font-semibold text-slate-800">
                    {invoiceData.paidDate
                      ? new Date(invoiceData.paidDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "—"}
                  </span>
                </div>
                {invoiceData.utrNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">UTR / Reference</span>
                    <span className="font-mono font-semibold text-slate-800">{invoiceData.utrNumber}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="font-extrabold text-slate-900 text-sm">Amount Paid</span>
                <span className="text-xl font-black text-emerald-700">
                  ₹{Math.round(invoiceData.amountPaid).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="space-y-1.5 bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Course Fee</span>
                  <span className="font-bold text-slate-900">
                    ₹{Math.round(invoiceData.totalFee).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid So Far</span>
                  <span className="font-bold text-emerald-700">
                    ₹{Math.round(invoiceData.totalPaidSoFar).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200">
                  <span className="font-extrabold text-slate-900">Remaining Fee Balance</span>
                  <span
                    className={`font-black text-sm ${
                      invoiceData.remainingBalance === 0 ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {invoiceData.remainingBalance === 0
                      ? "₹0 (Fully Paid)"
                      : `₹${Math.round(invoiceData.remainingBalance).toLocaleString("en-IN")}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    const paidDateStr = invoiceData.paidDate
                      ? new Date(invoiceData.paidDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "—";
                    const remaining = Math.max(0, Number(invoiceData.remainingBalance) || 0);

                    const container = document.createElement("div");
                    container.style.position = "fixed";
                    container.style.left = "-9999px";
                    container.style.top = "0";
                    container.style.width = "794px";
                    container.style.background = "#ffffff";
                    container.style.padding = "48px";
                    container.style.fontFamily = "Arial, Helvetica, sans-serif";
                    container.style.color = "#111827";
                    container.style.overflow = "hidden";
                    container.innerHTML = `
                      <img src="${window.location.origin}/jvm_logo-bg.png" alt="" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-24deg);width:420px;opacity:0.055;pointer-events:none;z-index:0;" />
                      <div style="position:relative;z-index:1;">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:18px;border-bottom:2px solid #111827;">
                        <div>
                          <img src="${window.location.origin}/jvm_logo-bg.png" alt="JVM Institute Pvt. Ltd." style="height:42px;display:block;margin-bottom:4px;" />
                          <div style="font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#7C248C;margin-bottom:6px;">Learn . Build . Get Placed</div>
                          <div style="font-size:11px;color:#4b5563;line-height:1.5;">
                            <strong>JVM Institute Pvt. Ltd.</strong><br/>
                            Baner, Pune, Maharashtra, India<br/>
                            Phone: +91 84462 84162 | Email: infojvminstitute@gmail.com<br/>
                            Website: www.jvminstitute.com
                          </div>
                        </div>
                        <div style="text-align:right;">
                          <div style="font-size:22px;font-weight:700;letter-spacing:0.08em;color:#111827;">PAYMENT RECEIPT</div>
                          <div style="margin-top:8px;font-size:11.5px;color:#374151;line-height:1.6;">
                            <strong>Receipt No.:</strong> ${invoiceData.invoiceNumber}<br/>
                            <strong>Date:</strong> ${paidDateStr}<br/>
                            <strong>Status:</strong> <strong style="color:#059669;">PAID</strong>
                          </div>
                        </div>
                      </div>
                      <div style="display:flex;justify-content:space-between;gap:24px;margin:24px 0;font-size:12px;">
                        <div style="flex:1;">
                          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6b7280;border-bottom:1px solid #e5e7eb;padding-bottom:4px;margin-bottom:8px;">Received From</div>
                          <div>Name: <strong>${invoiceData.studentName || "Student"}</strong></div>
                          ${invoiceData.studentEmail ? `<div>Email: ${invoiceData.studentEmail}</div>` : ""}
                          <div style="margin-top:4px;">Course: <strong>${invoiceData.courseTitle}</strong></div>
                          <div>Mode: <strong>${invoiceData.mode || "ONLINE"}</strong></div>
                        </div>
                        <div style="flex:1;text-align:right;">
                          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6b7280;border-bottom:1px solid #e5e7eb;padding-bottom:4px;margin-bottom:8px;">Payment Reference</div>
                          <div>Paid On: ${paidDateStr}</div>
                          <div>Installment: ${invoiceData.installmentTitle}</div>
                          <div>${invoiceData.utrNumber ? `UTR / Ref No.: ${invoiceData.utrNumber}` : "Payment Mode: Manual / UPI Verification"}</div>
                        </div>
                      </div>
                      <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:12.5px;">
                        <thead>
                          <tr style="background:#f3f4f6;">
                            <th style="padding:10px 12px;border-top:1px solid #d1d5db;border-bottom:1px solid #d1d5db;text-align:left;font-size:11px;text-transform:uppercase;">Description</th>
                            <th style="padding:10px 12px;border-top:1px solid #d1d5db;border-bottom:1px solid #d1d5db;text-align:left;font-size:11px;text-transform:uppercase;">Payment Date</th>
                            <th style="padding:10px 12px;border-top:1px solid #d1d5db;border-bottom:1px solid #d1d5db;text-align:left;font-size:11px;text-transform:uppercase;">Status</th>
                            <th style="padding:10px 12px;border-top:1px solid #d1d5db;border-bottom:1px solid #d1d5db;text-align:right;font-size:11px;text-transform:uppercase;">Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${(invoiceData.allPaidRows && invoiceData.allPaidRows.length > 0
                            ? invoiceData.allPaidRows
                            : [{ title: invoiceData.installmentTitle, amount: invoiceData.amountPaid, paidDate: invoiceData.paidDate }]
                          )
                            .map((row: any) => {
                              const rDate = row.paidDate
                                ? new Date(row.paidDate).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  })
                                : "—";
                              return `
                                <tr>
                                  <td style="padding:12px;border-bottom:1px solid #e5e7eb;">
                                    <strong>${invoiceData.courseTitle}</strong><br/>
                                    <span style="color:#4b5563;font-size:11.5px;">${row.title}</span>
                                  </td>
                                  <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${rDate}</td>
                                  <td style="padding:12px;border-bottom:1px solid #e5e7eb;">Verified</td>
                                  <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;"><strong>₹${Math.round(row.amount).toLocaleString("en-IN")}</strong></td>
                                </tr>
                              `;
                            })
                            .join("")}
                        </tbody>
                      </table>
                      <div style="display:flex;justify-content:flex-end;margin-top:20px;">
                        <table style="width:290px;border-collapse:collapse;font-size:12.5px;">
                          <tr>
                            <td style="padding:7px 4px;color:#4b5563;">Total Course Fee</td>
                            <td style="padding:7px 4px;text-align:right;font-weight:600;">₹${Math.round(invoiceData.totalFee).toLocaleString("en-IN")}</td>
                          </tr>
                          <tr>
                            <td style="padding:7px 4px;color:#4b5563;">Amount Paid (This Receipt)</td>
                            <td style="padding:7px 4px;text-align:right;font-weight:600;">₹${Math.round(invoiceData.amountPaid).toLocaleString("en-IN")}</td>
                          </tr>
                          <tr>
                            <td style="padding:7px 4px;border-top:1px solid #d1d5db;font-weight:700;">Total Paid to Date</td>
                            <td style="padding:7px 4px;border-top:1px solid #d1d5db;text-align:right;font-weight:700;">₹${Math.round(invoiceData.totalPaidSoFar).toLocaleString("en-IN")}</td>
                          </tr>
                          <tr>
                            <td style="padding:10px 4px;border-top:2px solid #111827;border-bottom:2px solid #111827;font-weight:700;font-size:13.5px;">Balance Due</td>
                            <td style="padding:10px 4px;border-top:2px solid #111827;border-bottom:2px solid #111827;text-align:right;font-weight:700;font-size:13.5px;">${remaining === 0 ? "₹0 (Paid in Full)" : "₹" + Math.round(remaining).toLocaleString("en-IN")}</td>
                          </tr>
                        </table>
                      </div>
                      ${
                        remaining === 0
                          ? `<div style="margin-top:22px;padding:14px 16px;border:1px solid #d1d5db;background:#f9fafb;font-size:11px;color:#374151;line-height:1.55;">
                              <strong style="color:#111827;display:block;margin-bottom:4px;">Placement Support Fees (Applicable to All Courses):</strong>
                              At JVM Institute, placement support fees are payable after successful placement. Students can choose either of the following two payment options:<br/>
                              <strong>• Option 1: Payment from First Salary</strong> — After getting placed, you need to pay an amount equivalent to your first month's salary (e.g., if your first month's salary is ₹90,000, you need to pay ₹90,000; if ₹80,000, you need to pay ₹80,000).<br/>
                              <strong>• Option 2: One-Time Payment After Receiving the Offer Letter</strong> — Pay a fixed placement support fee of <strong>₹50,000</strong> on the first day after receiving your offer letter.
                            </div>`
                          : ""
                      }
                      <div style="margin-top:36px;padding-top:14px;border-top:1px solid #e5e7eb;font-size:11px;color:#6b7280;display:flex;justify-content:space-between;align-items:flex-end;gap:20px;">
                        <div style="max-width:360px;">
                          <strong>Note:</strong> This is a computer-generated payment receipt issued by JVM Institute Pvt. Ltd. Please retain this receipt for your records.
                        </div>
                        <div style="display:flex;align-items:center;gap:22px;justify-content:flex-end;">
                          <div style="text-align:center;">
                            <div style="font-size:11px;font-weight:700;color:#111827;margin-bottom:6px;">For JVM Institute Pvt. Ltd.</div>
                            <svg width="136" height="50" viewBox="0 0 180 68" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto;">
                              <path d="M46 42 C34 42, 34 10, 56 10 C68 10, 62 32, 48 44 C36 55, 28 58, 34 46 C40 34, 58 26, 62 36 C65 44, 72 34, 76 28 C80 22, 78 40, 86 34 C94 28, 98 22, 102 32 C106 40, 112 24, 118 28 C124 32, 128 20, 136 28 C142 34, 148 18, 156 20" stroke="#1E3A8A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                              <path d="M42 54 L148 28" stroke="#1E3A8A" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                            <div style="border-top:1.5px solid #1E3A8A;margin-top:2px;padding-top:4px;font-size:10.5px;color:#111827;font-weight:600;min-width:142px;">Authorised Signature</div>
                          </div>
                          <div style="position:relative;width:108px;height:108px;flex-shrink:0;transform:rotate(-5deg);">
                            <svg width="108" height="108" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" style="display:block;">
                              <defs>
                                <path id="stampTopArc" d="M 22,76 A 48,48 0 1,1 118,76" />
                                <path id="stampBotArc" d="M 22,70 A 48,48 0 1,0 118,70" />
                              </defs>
                              <circle cx="70" cy="70" r="65" fill="none" stroke="#1E3A8A" stroke-width="3"/>
                              <circle cx="70" cy="70" r="59" fill="none" stroke="#1E3A8A" stroke-width="1"/>
                              <circle cx="70" cy="70" r="38" fill="none" stroke="#1E3A8A" stroke-width="1.2"/>
                              <text font-family="Arial, Helvetica, sans-serif" font-size="8.0" font-weight="800" fill="#1E3A8A" letter-spacing="0.6">
                                <textPath href="#stampTopArc" startOffset="50%" text-anchor="middle">JVM INSTITUTE PVT. LTD.</textPath>
                              </text>
                              <text font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="700" fill="#1E3A8A" letter-spacing="2.2">
                                <textPath href="#stampBotArc" startOffset="50%" text-anchor="middle">★  BANER, PUNE  ★</textPath>
                              </text>
                            </svg>
                            <img src="${window.location.origin}/jvm_logo-bg.png" alt="JVM" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:48px;height:auto;pointer-events:none;" />
                          </div>
                        </div>
                      </div>
                      </div>
                    `;
                    document.body.appendChild(container);
                    try {
                      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
                        import("html2canvas"),
                        import("jspdf"),
                      ]);
                      const canvas = await html2canvas(container, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
                      const imgData = canvas.toDataURL("image/png");
                      const pdf = new jsPDF("p", "mm", "a4");
                      const pdfWidth = pdf.internal.pageSize.getWidth();
                      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                      pdf.save(`${invoiceData.invoiceNumber}.pdf`);
                    } finally {
                      document.body.removeChild(container);
                    }
                  }}
                  className="px-4 py-2 rounded-xl jvm-gradient-bg text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceData(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
