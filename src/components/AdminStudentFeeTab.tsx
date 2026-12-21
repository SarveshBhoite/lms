"use client";

import { useState, useEffect } from "react";
import { IndianRupee, CheckCircle2, XCircle, Eye, Loader2 } from "lucide-react";

export default function AdminStudentFeeTab({ studentId }: { studentId: string }) {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const fetchStudentFees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/fees");
      const json = await res.json();
      if (json.success && json.data?.feePlans) {
        setPlans(json.data.feePlans.filter((p: any) => p.userId === studentId));
      }
    } catch (err) {
      console.error("Failed to fetch student fees:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentFees();
  }, [studentId]);

  const handleReview = async (instId: string, status: "APPROVED" | "REJECTED") => {
    const remarks =
      status === "REJECTED" ? prompt("Reason for rejection (optional):") || "" : "Payment verified";
    try {
      const res = await fetch(`/api/admin/fees/installments/${instId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminRemarks: remarks }),
      });
      const json = await res.json();
      if (json.success) {
        setToast(`Payment ${status.toLowerCase()}!`);
        setTimeout(() => setToast(null), 3000);
        fetchStudentFees();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-10 rounded-3xl border border-slate-200 flex items-center justify-center text-slate-400 text-xs gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading student fee details...
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-xs space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-emerald-600" /> Student Fee Details
        </h2>
        {toast && (
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            {toast}
          </span>
        )}
      </div>

      {plans.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-xs">
          No fee plan assigned to this student yet.
        </div>
      ) : (
        plans.map((plan) => {
          const paid = (plan.installments || [])
            .filter((i: any) => i.status === "APPROVED")
            .reduce((s: number, i: any) => s + (i.amount || 0), 0);
          return (
            <div key={plan.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="font-extrabold text-slate-900 text-sm">{plan.course?.title}</div>
                  {plan.notes && <div className="text-[11px] text-slate-500">{plan.notes}</div>}
                </div>
                <div className="text-right text-xs">
                  <div className="font-black text-slate-900">
                    ₹{paid.toLocaleString()} / ₹{plan.totalAmount.toLocaleString()} Paid
                  </div>
                  <div className="text-[11px] font-bold text-rose-600">
                    Pending: ₹{Math.max(0, plan.totalAmount - paid).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(plan.installments || []).map((inst: any) => (
                  <div key={inst.id} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{inst.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inst.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-700"
                            : inst.status === "UNDER_REVIEW"
                            ? "bg-amber-100 text-amber-800"
                            : inst.status === "REJECTED"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {inst.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-900">₹{inst.amount.toLocaleString()}</div>
                    {inst.utrNumber && (
                      <div className="text-[10px] font-mono text-slate-500">UTR: {inst.utrNumber}</div>
                    )}
                    {inst.proofUrl && (
                      <a
                        href={inst.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C248C] hover:underline"
                      >
                        <Eye className="w-3 h-3" /> View Proof
                      </a>
                    )}
                    {inst.status === "UNDER_REVIEW" && (
                      <div className="flex gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleReview(inst.id, "APPROVED")}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(inst.id, "REJECTED")}
                          className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
