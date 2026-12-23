"use client";

import { useState, useEffect } from "react";
import { Upload, QrCode, CheckCircle2, Loader2, ShieldCheck, Copy } from "lucide-react";

export default function StudentApplyPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    courseId: "",
    mode: "ONLINE",
    permanentAddress: "",
    currentAddress: "",
    education: "",
    university: "",
    branchStream: "",
    companyName: "",
    companyJoiningDate: "",
    hasPfAccount: "NO",
    hasForm16: "NO",
    expectedPackage: "",
    tenthPercentage: "",
    twelfthPercentage: "",
    degreePercentage: "",
    utrNumber: "",
  });

  useEffect(() => {
    fetch("/api/apply")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          setCourses(json.data.courses || []);
          setSettings(json.data.settings || null);
          if (json.data.courses?.[0]?.id) {
            setForm((p) => ({ ...p, courseId: json.data.courses[0].id }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const selectedCourse = courses.find((c) => c.id === form.courseId);
  const selectedFee = selectedCourse
    ? form.mode === "RECORDED"
      ? selectedCourse.recordedFee
      : form.mode === "PHYSICAL"
      ? selectedCourse.physicalFee
      : selectedCourse.onlineFee
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile) {
      setError("Please upload your initial fee payment proof before submitting.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append("paymentProof", proofFile);

      const res = await fetch("/api/apply", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Submission failed");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-emerald-200 p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Application Submitted!</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your admission details and payment proof have been sent for Admin verification. Once approved, you will receive an email from <strong>JVM Institute</strong> with your <strong>Terms &amp; Conditions PDF</strong> and upload link.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-[#FAFAFC] to-pink-50 py-10 px-4 relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-purple-300/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-pink-300/20 blur-3xl pointer-events-none" />
      <div className="max-w-3xl mx-auto space-y-6 relative z-10">
        <div className="rounded-3xl jvm-gradient-bg p-6 sm:p-8 text-white shadow-lg shadow-purple-900/20 flex items-center gap-4">
          <img src="/jvm_logo-bg.png" alt="JVM Logo" className="h-12 w-auto bg-white p-1.5 rounded-xl shrink-0" />
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full font-bold">
              Student Admission Form
            </span>
            <h1 className="text-xl sm:text-2xl font-black mt-1">Apply to JVM Institute LMS</h1>
            <p className="text-xs text-white/85">
              Complete all details and upload your initial fee payment proof to submit your application.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 bg-white rounded-3xl border border-slate-200 flex items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading form...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5 shadow-xs text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Email *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Mobile Number *</label>
                <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. +91 9876543210" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Create Password *</label>
                <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Select Course *</label>
                <select required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900">
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Learning Mode *</label>
                <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900">
                  <option value="ONLINE">Online (Live Classes + Recordings)</option>
                  <option value="RECORDED">Recorded Mode (Recordings + Content)</option>
                  <option value="PHYSICAL">Physical Mode (Offline + Recordings)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Permanent Address *</label>
                <textarea required rows={2} value={form.permanentAddress} onChange={(e) => setForm({ ...form, permanentAddress: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Current Address *</label>
                <textarea required rows={2} value={form.currentAddress} onChange={(e) => setForm({ ...form, currentAddress: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Education *</label>
                <input required value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} placeholder="e.g. B.E. / B.Tech / BCA" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">University *</label>
                <input required value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Branch / Stream *</label>
                <input required value={form.branchStream} onChange={(e) => setForm({ ...form, branchStream: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Expected Package</label>
                <input value={form.expectedPackage} onChange={(e) => setForm({ ...form, expectedPackage: e.target.value })} placeholder="e.g. 6 LPA" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">10th Percentage *</label>
                <input required value={form.tenthPercentage} onChange={(e) => setForm({ ...form, tenthPercentage: e.target.value })} placeholder="e.g. 85%" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">12th Percentage *</label>
                <input required value={form.twelfthPercentage} onChange={(e) => setForm({ ...form, twelfthPercentage: e.target.value })} placeholder="e.g. 82%" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Degree Percentage *</label>
                <input required value={form.degreePercentage} onChange={(e) => setForm({ ...form, degreePercentage: e.target.value })} placeholder="e.g. 78%" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Company Name (If Working)</label>
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Company Joining Date (If Working)</label>
                <input type="date" value={form.companyJoiningDate} onChange={(e) => setForm({ ...form, companyJoiningDate: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Have any PF Account? *</label>
                <select value={form.hasPfAccount} onChange={(e) => setForm({ ...form, hasPfAccount: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900">
                  <option value="NO">NO</option>
                  <option value="YES">YES</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Do you have Form 16? *</label>
                <select value={form.hasForm16} onChange={(e) => setForm({ ...form, hasForm16: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900">
                  <option value="NO">NO</option>
                  <option value="YES">YES</option>
                </select>
              </div>
            </div>

            {/* Payment & Mandatory Proof Section */}
            <div className="p-5 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#7C248C]" /> Initial Fee Payment &amp; Proof (Mandatory)
                </h3>
                {selectedFee > 0 && (
                  <span className="px-3 py-1 rounded-full bg-white border border-purple-200 font-black text-[#7C248C]">
                    Mode Fee: ₹{selectedFee.toLocaleString()}
                  </span>
                )}
              </div>

              {settings && (settings.upiQrUrl || settings.upiId) && (
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start bg-white p-4 rounded-xl border border-slate-200">
                  {settings.upiQrUrl && (
                    <img src={settings.upiQrUrl} alt="UPI QR" className="w-32 h-32 object-contain border border-slate-200 rounded-xl p-1" />
                  )}
                  <div className="space-y-1.5">
                    {settings.upiId && (
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{settings.upiId}</span>
                        <button type="button" onClick={() => navigator.clipboard.writeText(settings.upiId)} className="text-[#7C248C] font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </div>
                    )}
                    {settings.bankName && (
                      <p className="text-slate-600">{settings.bankName} • A/C: {settings.accountNumber} • IFSC: {settings.ifscCode}</p>
                    )}
                    {settings.instructions && <p className="text-slate-500 text-[11px]">{settings.instructions}</p>}
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">UTR / Transaction Reference No. (Optional)</label>
                <input value={form.utrNumber} onChange={(e) => setForm({ ...form, utrNumber: e.target.value })} placeholder="Enter UPI / bank reference number" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900" />
              </div>

              <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-purple-300 bg-white cursor-pointer hover:border-[#7C248C] transition">
                <Upload className="w-6 h-6 text-[#7C248C] mb-1" />
                <span className="font-bold text-slate-800">
                  {proofFile ? `Selected: ${proofFile.name}` : "Upload Payment Proof Screenshot / PDF *"}
                </span>
                <span className="text-[11px] text-slate-400">Required to enable Submit button</span>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setProofFile(e.target.files?.[0] || null)} className="hidden" />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !proofFile}
              className="w-full py-3.5 rounded-2xl jvm-gradient-bg text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-md shadow-purple-900/20"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{submitting ? "Submitting Application..." : "Submit Admission Application"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
