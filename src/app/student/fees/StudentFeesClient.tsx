"use client";

import { useState, useEffect } from "react";
import {
  IndianRupee,
  QrCode,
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

      {/* UPI Payment Details */}
      {settings && (settings.upiQrUrl || settings.upiId || settings.accountNumber) && (
        <div className="bg-white rounded-3xl border border-purple-200 p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start shadow-xs">
          {settings.upiQrUrl && (
            <img
              src={settings.upiQrUrl}
              alt="UPI QR Code"
              className="w-36 h-36 rounded-2xl border border-slate-200 object-contain bg-white p-1.5 shrink-0"
            />
          )}
          <div className="space-y-2 text-xs flex-1">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-[#7C248C]" /> Official Payment Details
            </h3>
            {settings.upiId && (
              <div className="flex items-center gap-2">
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
            {settings.bankName && (
              <p className="text-slate-600">
                <strong>Bank:</strong> {settings.bankName} • <strong>A/C:</strong> {settings.accountNumber} •{" "}
                <strong>IFSC:</strong> {settings.ifscCode}
              </p>
            )}
            {settings.accountHolder && (
              <p className="text-slate-600">
                <strong>Account Holder:</strong> {settings.accountHolder}
              </p>
            )}
            {settings.instructions && (
              <p className="text-slate-500 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                {settings.instructions}
              </p>
            )}
          </div>
        </div>
      )}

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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(plan.installments || []).map((inst: any) => (
                <div key={inst.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">{inst.title}</span>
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
                  </div>

                  <div className="text-lg font-black text-slate-900">₹{inst.amount.toLocaleString()}</div>

                  {inst.adminRemarks && (
                    <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                      <strong>Admin Note:</strong> {inst.adminRemarks}
                    </div>
                  )}

                  {inst.proofUrl && (
                    <a
                      href={inst.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C248C] hover:underline"
                    >
                      <Eye className="w-3 h-3" /> View Uploaded Proof
                    </a>
                  )}

                  {(inst.status === "PENDING" || inst.status === "REJECTED") && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <input
                        type="text"
                        placeholder="UTR / Transaction Reference No. (optional)"
                        value={utrInputs[inst.id] || ""}
                        onChange={(e) => setUtrInputs({ ...utrInputs, [inst.id]: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs"
                      />
                      <label className="w-full py-2 rounded-xl jvm-gradient-bg text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                        {uploadingId === inst.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" /> Upload Payment Proof
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          disabled={uploadingId === inst.id}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleSubmitProof(inst.id, f);
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
