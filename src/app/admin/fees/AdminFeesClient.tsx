"use client";

import React, { useState, useEffect } from "react";
import {
  IndianRupee,
  QrCode,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Upload,
  Loader2,
  Eye,
  Trash2,
  ShieldCheck,
  X,
} from "lucide-react";

export default function AdminFeesClient() {
  const [activeTab, setActiveTab] = useState<"plans" | "settings">("plans");
  const [loading, setLoading] = useState(true);
  const [feePlans, setFeePlans] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [settings, setSettings] = useState({
    upiId: "",
    upiQrUrl: "",
    accountHolder: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    instructions: "",
    showUpiId: true,
    showQrCode: true,
    showBankDetails: true,
  });

  const [savingSettings, setSavingSettings] = useState(false);
  const [previewProof, setPreviewProof] = useState<{ url: string; title: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ id: string; title: string } | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [courseFilter, setCourseFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Fee Plan Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [planForm, setPlanForm] = useState({
    userId: "",
    courseId: "",
    totalAmount: "",
    notes: "",
    installments: [{ title: "Installment 1", amount: "", dueDate: "" }],
  });
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/fees");
      const json = await res.json();
      if (json.success && json.data) {
        setFeePlans(json.data.feePlans || []);
        setStudents(json.data.students || []);
        setCourses(json.data.courses || []);
        if (json.data.settings) {
          setSettings({
            upiId: json.data.settings.upiId || "",
            upiQrUrl: json.data.settings.upiQrUrl || "",
            accountHolder: json.data.settings.accountHolder || "",
            bankName: json.data.settings.bankName || "",
            accountNumber: json.data.settings.accountNumber || "",
            ifscCode: json.data.settings.ifscCode || "",
            instructions: json.data.settings.instructions || "",
            showUpiId: json.data.settings.showUpiId !== false,
            showQrCode: json.data.settings.showQrCode !== false,
            showBankDetails: json.data.settings.showBankDetails !== false,
          });
        }
      }
    } catch (err) {
      console.error("Failed to fetch fees:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/image", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "QR upload failed");
      setSettings((prev) => ({ ...prev, upiQrUrl: json.url }));
      showToast("success", "UPI QR code uploaded!");
    } catch (err: any) {
      showToast("error", err.message || "Failed to upload QR");
    } finally {
      setUploadingQr(false);
      e.target.value = "";
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/fees/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save settings");
      showToast("success", "Payment & UPI settings saved!");
    } catch (err: any) {
      showToast("error", err.message || "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingPlan(true);
    try {
      const res = await fetch("/api/admin/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: planForm.userId,
          courseId: planForm.courseId,
          totalAmount: Number(planForm.totalAmount),
          notes: planForm.notes,
          installments: planForm.installments.filter((i) => i.title && i.amount),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to create fee plan");
      showToast("success", "Student fee plan saved!");
      setShowCreateModal(false);
      setPlanForm({
        userId: "",
        courseId: "",
        totalAmount: "",
        notes: "",
        installments: [{ title: "Installment 1", amount: "", dueDate: "" }],
      });
      fetchData();
    } catch (err: any) {
      showToast("error", err.message || "Failed to create fee plan");
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleReviewInstallment = async (id: string, status: "APPROVED" | "REJECTED", customRemarks?: string) => {
    const remarks =
      status === "REJECTED" ? customRemarks || "Please re-upload valid payment proof." : "Payment verified";
    try {
      const res = await fetch(`/api/admin/fees/installments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminRemarks: remarks }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to update installment");
      showToast("success", `Payment ${status === "APPROVED" ? "approved" : "rejected"}!`);
      fetchData();
    } catch (err: any) {
      showToast("error", err.message || "Failed to update status");
    }
  };

  const getMonthKey = (dateStr?: string | null) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  const formatMonthLabel = (key: string) => {
    const [y, m] = key.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  };

  const formatDueDate = (dateStr?: string | null) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const getEffectiveDate = (inst: any) =>
    inst?.status === "APPROVED"
      ? inst.reviewedAt || inst.submittedAt || inst.dueDate
      : inst?.dueDate;

  const allInstallments = feePlans.flatMap((p) => p.installments || []);
  const monthOptions = Array.from(
    new Set(
      allInstallments
        .map((i: any) => getMonthKey(getEffectiveDate(i)))
        .filter((k): k is string => Boolean(k))
    )
  ).sort();

  const filteredInstallments =
    monthFilter === "ALL"
      ? allInstallments
      : allInstallments.filter((i: any) => getMonthKey(getEffectiveDate(i)) === monthFilter);

  const totalAssigned =
    monthFilter === "ALL"
      ? feePlans.reduce((sum, p) => sum + (p.totalAmount || 0), 0)
      : filteredInstallments.reduce((sum: number, i: any) => sum + (i.amount || 0), 0);

  const totalCollected = filteredInstallments
    .filter((i: any) => i.status === "APPROVED")
    .reduce((sum: number, i: any) => sum + (i.amount || 0), 0);
  const pendingApprovalCount = filteredInstallments.filter((i: any) => i.status === "UNDER_REVIEW").length;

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

      {/* Hero Header Banner matching LMS theme */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 px-6 py-6 sm:px-8 sm:py-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-56 h-56 rounded-full bg-gradient-to-br from-pink-400/10 to-purple-500/10 blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
              Admin Finance Hub
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Fees &amp; Payment Approvals
            </h1>
            <p className="text-xs text-slate-500">
              Manage course fees, manual UPI QR &amp; bank details, student fee overrides, and verify payment proofs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="relative z-10 px-5 py-2.5 rounded-2xl jvm-gradient-bg jvm-gradient-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-purple-900/20 cursor-pointer shrink-0 transition"
        >
          <Plus className="w-4 h-4" /> Override / Assign Fee
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Assigned</div>
          <div className="text-xl font-black text-slate-900 mt-1">₹{totalAssigned.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-emerald-600">Total Collected</div>
          <div className="text-xl font-black text-emerald-700 mt-1">₹{totalCollected.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-rose-600">Total Pending</div>
          <div className="text-xl font-black text-rose-700 mt-1">
            ₹{Math.max(0, totalAssigned - totalCollected).toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-amber-600">Proofs to Review</div>
          <div className="text-xl font-black text-amber-700 mt-1">{pendingApprovalCount}</div>
        </div>
      </div>

      {/* Tabs + Month Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("plans")}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
              activeTab === "plans"
                ? "border-[#7C248C] text-[#7C248C]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            Student Fee Plans &amp; Approvals
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "settings"
                ? "border-[#7C248C] text-[#7C248C]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> UPI QR &amp; Bank Details
          </button>
        </div>

        {activeTab === "plans" && (
          <div className="pb-2 flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500">Month:</span>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 shadow-2xs focus:outline-none focus:border-[#7C248C]"
            >
              <option value="ALL">All Months</option>
              {monthOptions.map((key) => (
                <option key={key} value={key}>
                  {formatMonthLabel(key)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading fees data...
        </div>
      ) : activeTab === "plans" ? (
        <div className="space-y-4">
          {/* Search & Course Filters */}
          <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <input
              type="text"
              placeholder="Search student by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-[#7C248C]"
            />
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7C248C]"
            >
              <option value="ALL">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7C248C]"
            >
              <option value="ALL">All Months</option>
              {monthOptions.map((key) => (
                <option key={key} value={key}>
                  {formatMonthLabel(key)}
                </option>
              ))}
            </select>
          </div>

          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const visiblePlans = feePlans.filter((plan) => {
              if (courseFilter !== "ALL" && plan.courseId !== courseFilter) return false;
              if (q) {
                const nameMatch = (plan.student?.name || "").toLowerCase().includes(q);
                const emailMatch = (plan.student?.email || "").toLowerCase().includes(q);
                if (!nameMatch && !emailMatch) return false;
              }
              if (monthFilter !== "ALL") {
                const hasMonthInst = (plan.installments || []).some(
                  (i: any) => getMonthKey(getEffectiveDate(i)) === monthFilter
                );
                if (!hasMonthInst) return false;
              }
              return true;
            });

            if (visiblePlans.length === 0) {
              return (
                <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
                  No matching student fee plans found.
                </div>
              );
            }

            return (
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4">Course</th>
                        <th className="py-3.5 px-4">Total Fee</th>
                        <th className="py-3.5 px-4">Paid</th>
                        <th className="py-3.5 px-4">Pending</th>
                        <th className="py-3.5 px-4">Review Status</th>
                        <th className="py-3.5 px-4 text-right">Installments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visiblePlans.map((plan) => {
                        const isExpanded = expandedPlanId === plan.id;
                        const planInstallments = (plan.installments || []).filter(
                          (i: any) => monthFilter === "ALL" || getMonthKey(getEffectiveDate(i)) === monthFilter
                        );
                        const paid = (plan.installments || [])
                          .filter((i: any) => i.status === "APPROVED")
                          .reduce((s: number, i: any) => s + (i.amount || 0), 0);
                        const reviewCount = (plan.installments || []).filter(
                          (i: any) => i.status === "UNDER_REVIEW"
                        ).length;
                        const pending = Math.max(0, plan.totalAmount - paid);

                        return (
                          <React.Fragment key={plan.id}>
                            <tr
                              onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                              className={`cursor-pointer transition ${
                                isExpanded ? "bg-purple-50/50" : "hover:bg-slate-50/80"
                              }`}
                            >
                              <td className="py-3.5 px-4">
                                <div className="font-extrabold text-slate-900">{plan.student?.name}</div>
                                <div className="text-[11px] text-slate-500">{plan.student?.email}</div>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-800">
                                {plan.course?.title}
                              </td>
                              <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                                ₹{plan.totalAmount.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-emerald-700 whitespace-nowrap">
                                ₹{paid.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-rose-600 whitespace-nowrap">
                                ₹{pending.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {reviewCount > 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                    {reviewCount} to review
                                  </span>
                                ) : pending === 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                    Fully Paid
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#7C248C] hover:text-white text-slate-700 text-[11px] font-bold transition cursor-pointer"
                                >
                                  {isExpanded ? "Hide" : `View (${planInstallments.length})`}
                                </button>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-slate-50/70">
                                <td colSpan={7} className="p-4">
                                  <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                        <tr>
                                          <th className="py-2.5 px-4">Installment</th>
                                          <th className="py-2.5 px-4">Due / Paid Date</th>
                                          <th className="py-2.5 px-4">Amount</th>
                                          <th className="py-2.5 px-4">Status</th>
                                          <th className="py-2.5 px-4">UTR</th>
                                          <th className="py-2.5 px-4 text-right">Proof &amp; Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {planInstallments.map((inst: any) => (
                                          <tr key={inst.id} className="hover:bg-purple-50/20">
                                            <td className="py-2.5 px-4 font-bold text-slate-900">
                                              {inst.title}
                                            </td>
                                            <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                                              {inst.status === "APPROVED" ? (
                                                <span className="text-emerald-700">
                                                  Paid: {formatDueDate(getEffectiveDate(inst)) || "—"}
                                                </span>
                                              ) : (
                                                <span className="text-slate-600">
                                                  {formatDueDate(inst.dueDate) || "—"}
                                                </span>
                                              )}
                                            </td>
                                            <td className="py-2.5 px-4 font-black text-slate-900 whitespace-nowrap">
                                              ₹{inst.amount.toLocaleString()}
                                            </td>
                                            <td className="py-2.5 px-4 whitespace-nowrap">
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
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                                              {inst.utrNumber || "—"}
                                            </td>
                                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                              <div className="inline-flex items-center justify-end gap-2">
                                                {inst.proofUrl && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setPreviewProof({
                                                        url: inst.proofUrl,
                                                        title: `${plan.student?.name || "Student"} — ${inst.title} Proof`,
                                                      })
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-50 text-[#7C248C] text-[11px] font-bold cursor-pointer"
                                                  >
                                                    <Eye className="w-3 h-3" /> Proof
                                                  </button>
                                                )}
                                                {inst.status === "UNDER_REVIEW" && (
                                                  <>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleReviewInstallment(inst.id, "APPROVED")}
                                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                      <CheckCircle2 className="w-3 h-3" /> Approve
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setRejectNote("");
                                                        setRejectTarget({
                                                          id: inst.id,
                                                          title: `${plan.student?.name || "Student"} — ${inst.title}`,
                                                        });
                                                      }}
                                                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                      <XCircle className="w-3 h-3" /> Reject
                                                    </button>
                                                  </>
                                                )}
                                              </div>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-3xl border border-slate-200 p-6 max-w-2xl space-y-4 text-xs shadow-xs">
          {/* Visibility Toggles */}
          <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 space-y-2.5">
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs">Payment Methods Visibility</h4>
              <p className="text-[11px] text-slate-500">
                Choose which payment methods are shown to students on <strong>/apply</strong> (Sign-Up) and <strong>/student/fees</strong> (My Fees).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { key: "showUpiId", label: "Show UPI ID" },
                { key: "showQrCode", label: "Show QR Code" },
                { key: "showBankDetails", label: "Show Bank Details" },
              ].map((t) => (
                <label
                  key={t.key}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-purple-300 transition"
                >
                  <input
                    type="checkbox"
                    checked={Boolean((settings as any)[t.key])}
                    onChange={(e) => setSettings((prev) => ({ ...prev, [t.key]: e.target.checked }))}
                    className="w-4 h-4 accent-[#7C248C] rounded cursor-pointer"
                  />
                  <span className="font-bold text-slate-800 text-xs">{t.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-[#7C248C]" />
            <span>Institution UPI QR &amp; Bank Details</span>
          </div>

          <div className="space-y-2">
            <label className="font-bold text-slate-700 block">UPI QR Code Image</label>
            <div className="flex items-center gap-4">
              {settings.upiQrUrl ? (
                <img
                  src={settings.upiQrUrl}
                  alt="UPI QR"
                  className="w-28 h-28 rounded-2xl border border-slate-200 object-contain bg-white p-1"
                />
              ) : (
                <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                  <QrCode className="w-8 h-8" />
                </div>
              )}
              <label className="px-4 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7C248C] font-bold cursor-pointer inline-flex items-center gap-1.5 border border-purple-200">
                {uploadingQr ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingQr ? "Uploading..." : "Upload QR Code"}</span>
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">UPI ID</label>
              <input
                type="text"
                value={settings.upiId}
                onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                placeholder="e.g. jvminstitute@upi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Account Holder Name</label>
              <input
                type="text"
                value={settings.accountHolder}
                onChange={(e) => setSettings({ ...settings, accountHolder: e.target.value })}
                placeholder="JVM Institute"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Bank Name</label>
              <input
                type="text"
                value={settings.bankName}
                onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                placeholder="HDFC Bank"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Account Number</label>
              <input
                type="text"
                value={settings.accountNumber}
                onChange={(e) => setSettings({ ...settings, accountNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">IFSC Code</label>
              <input
                type="text"
                value={settings.ifscCode}
                onChange={(e) => setSettings({ ...settings, ifscCode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Payment Instructions</label>
            <textarea
              rows={3}
              value={settings.instructions}
              onChange={(e) => setSettings({ ...settings, instructions: e.target.value })}
              placeholder="Scan the QR code, complete payment, and upload the screenshot with UTR number..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 rounded-xl jvm-gradient-bg text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {savingSettings ? "Saving..." : "Save Payment Settings"}
          </button>
        </form>
      )}

      {/* Create Fee Plan Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePlan}
            className="w-full max-w-lg bg-white rounded-3xl p-6 space-y-4 shadow-2xl text-xs max-h-[85vh] overflow-y-auto"
          >
            <h3 className="text-base font-extrabold text-slate-900">Assign Student Fee Plan</h3>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block">Student *</label>
              <input
                type="text"
                placeholder="Search student by name or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:border-[#7C248C]"
              />
              <select
                required
                value={planForm.userId}
                onChange={(e) => setPlanForm({ ...planForm, userId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <option value="">-- Select Student --</option>
                {students
                  .filter(
                    (s) =>
                      !studentSearch.trim() ||
                      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                      s.email.toLowerCase().includes(studentSearch.toLowerCase())
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.email})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Course *</label>
              <select
                required
                value={planForm.courseId}
                onChange={(e) => setPlanForm({ ...planForm, courseId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <option value="">-- Select Course --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Total Fee Amount (₹) *</label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={planForm.totalAmount}
                onChange={(e) => setPlanForm({ ...planForm, totalAmount: e.target.value.replace(/\D/g, "") })}
                placeholder="e.g. 25000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700">Installments</label>
                <button
                  type="button"
                  onClick={() =>
                    setPlanForm((prev) => ({
                      ...prev,
                      installments: [
                        ...prev.installments,
                        { title: `${(() => { const n = prev.installments.length + 1; const s = ["th","st","nd","rd"]; const v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); })()} Installment`, amount: "", dueDate: "" },
                      ],
                    }))
                  }
                  className="text-[11px] font-bold text-[#7C248C] hover:underline cursor-pointer"
                >
                  + Add Installment
                </button>
              </div>
              {planForm.installments.map((inst, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Title"
                    value={inst.title}
                    onChange={(e) => {
                      const copy = [...planForm.installments];
                      copy[idx].title = e.target.value;
                      setPlanForm({ ...planForm, installments: copy });
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Amount ₹"
                    value={inst.amount}
                    onChange={(e) => {
                      const copy = [...planForm.installments];
                      copy[idx].amount = e.target.value.replace(/\D/g, "");
                      setPlanForm({ ...planForm, installments: copy });
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                  <input
                    type="date"
                    value={inst.dueDate}
                    onChange={(e) => {
                      const copy = [...planForm.installments];
                      copy[idx].dueDate = e.target.value;
                      setPlanForm({ ...planForm, installments: copy });
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingPlan}
                className="px-5 py-2 rounded-xl jvm-gradient-bg text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {creatingPlan ? "Saving..." : "Save Fee Plan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* In-App Payment Proof Viewer Modal */}
      {previewProof && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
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

      {/* Reject Installment with Note Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[210] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-rose-600 text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm">Reject Payment Proof</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Rejecting <strong className="text-slate-900">{rejectTarget.title}</strong>. Add a note so the student knows why and can re-submit their proof.
              </p>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Enter rejection reason / note..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-rose-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleReviewInstallment(rejectTarget.id, "REJECTED", rejectNote.trim());
                    setRejectTarget(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Confirm Reject &amp; Send Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
