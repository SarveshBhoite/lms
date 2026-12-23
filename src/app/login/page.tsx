"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  User,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  X,
} from "lucide-react";

type LoginRole = "ADMIN" | "TRAINER" | "STUDENT";

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<LoginRole>("STUDENT");
  const [email, setEmail] = useState("student@institute.edu");
  const [password, setPassword] = useState("Password123!");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot Password OTP Modal State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState<"email" | "otp" | "done">("email");
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const handleRoleTabChange = (role: LoginRole) => {
    setSelectedRole(role);
    setError(null);
    if (role === "ADMIN") {
      setEmail("rajb81008@gmail.com");
      setPassword("12345678");
    } else if (role === "TRAINER") {
      setEmail("trainer@institute.edu");
      setPassword("Password123!");
    } else {
      setEmail("student@institute.edu");
      setPassword("Password123!");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.redirectUrl) {
          router.push(data.redirectUrl);
          return;
        }
        throw new Error(data.error || "Invalid login credentials");
      }

      if (data.data.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else if (data.data.role === "TRAINER") {
        router.push("/trainer/dashboard");
      } else {
        router.push("/student/dashboard");
      }
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openResetModal = () => {
    setResetEmail(email);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setResetError(null);
    setResetMsg(null);
    setResetStep("email");
    setShowResetModal(true);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetMsg(null);
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to send OTP");
      }
      setResetMsg(data.message || "OTP sent to your email!");
      setResetStep("otp");
    } catch (err: any) {
      setResetError(err.message || "Failed to send OTP");
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (newPassword.length < 6) {
      setResetError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError("Passwords do not match.");
      return;
    }
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to reset password");
      }
      setEmail(resetEmail);
      setPassword(newPassword);
      setResetStep("done");
    } catch (err: any) {
      setResetError(err.message || "Failed to reset password");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen portal-bg-mesh flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-purple-500 selection:text-white">
      {/* Gentle ambient glows matching dashboard */}
      <div className="fixed top-0 right-0 w-[450px] h-[450px] bg-purple-200/20 rounded-full blur-[90px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[450px] h-[450px] bg-pink-200/15 rounded-full blur-[100px] pointer-events-none" />

      {/* Branding Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center px-4">
        <Link href="/" className="inline-flex items-center justify-center">
          <img src="/jvm_logo-bg.png" alt="JVM Institute Logo" className="h-14 w-auto object-contain drop-shadow-sm" />
        </Link>
        <h2 className="mt-4 text-3xl font-black text-[#10162F] tracking-tight">
          JVM <span className="jvm-gradient-text">LMS</span> Portal
        </h2>
        <p className="mt-1.5 text-xs text-slate-500 font-medium">
          Sign in to your JVM LMS account to continue learning
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 space-y-4">
        {/* Role Selector Tabs */}
        <div className="p-1.5 rounded-2xl bg-white border border-slate-200/80 grid grid-cols-3 gap-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => handleRoleTabChange("STUDENT")}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              selectedRole === "STUDENT"
                ? "jvm-gradient-bg text-white shadow-md shadow-purple-900/20 font-black"
                : "text-slate-600 hover:text-slate-900 hover:bg-purple-50/70"
            }`}
          >
            <User className="w-3.5 h-3.5" /> Student
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabChange("TRAINER")}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              selectedRole === "TRAINER"
                ? "jvm-gradient-bg text-white shadow-md shadow-purple-900/20 font-black"
                : "text-slate-600 hover:text-slate-900 hover:bg-purple-50/70"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Trainer
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabChange("ADMIN")}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              selectedRole === "ADMIN"
                ? "jvm-gradient-bg text-white shadow-md shadow-purple-900/20 font-black"
                : "text-slate-600 hover:text-slate-900 hover:bg-purple-50/70"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Admin
          </button>
        </div>

        {/* Login Card */}
        <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-sm border border-slate-200/80 space-y-6">

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                {selectedRole === "ADMIN" ? "Administrator Email" : selectedRole === "TRAINER" ? "Faculty Email" : "Student Email"}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@institute.edu"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7C248C] focus:ring-2 focus:ring-purple-500/20 text-xs font-medium transition shadow-2xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 font-mono">
                  Password
                </label>
                <button
                  type="button"
                  onClick={openResetModal}
                  className="text-xs text-[#7C248C] hover:text-[#E01E6A] font-bold transition cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-11 py-3 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7C248C] focus:ring-2 focus:ring-purple-500/20 text-xs font-medium transition shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#7C248C] transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl jvm-gradient-bg text-white text-xs font-black tracking-wider uppercase transition-all shadow-lg shadow-purple-900/25 hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying Credentials...
                </>
              ) : (
                <>
                  Sign In as {selectedRole === "ADMIN" ? "Super Admin" : selectedRole === "TRAINER" ? "Faculty" : "Student"} <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Instant Preset Details */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-500">
              Active Preset: <strong className="text-slate-900 font-mono">{email}</strong>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          New student?{" "}
          <Link href="/apply" className="font-bold text-[#7C248C] hover:text-[#E01E6A] transition">
            Apply for Admission
          </Link>
        </p>
      </div>

      {/* OTP Forgot Password Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowResetModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-purple-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-black text-sm">Reset Password via OTP</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {resetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetMsg && resetStep === "otp" && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resetMsg}</span>
                </div>
              )}

              {resetStep === "email" && (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <p className="text-slate-600 leading-relaxed">
                    Enter your registered email address. We&apos;ll send you a <strong>6-digit OTP</strong> to reset your password.
                  </p>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Registered Email *</label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="name@institute.edu"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-3 rounded-xl jvm-gradient-bg text-white font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {resetLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Sending OTP...
                      </>
                    ) : (
                      "Send 6-Digit OTP"
                    )}
                  </button>
                </form>
              )}

              {resetStep === "otp" && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">6-Digit OTP *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Enter 6-digit OTP"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 font-mono text-center tracking-[0.4em] font-black text-base focus:outline-none focus:border-[#7C248C]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">New Password *</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((p) => !p)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#7C248C] cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Confirm New Password *</label>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-[#7C248C]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setResetStep("email")}
                      className="text-[#7C248C] font-bold hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="submit"
                      disabled={resetLoading || otp.length !== 6}
                      className="px-5 py-2.5 rounded-xl jvm-gradient-bg text-white font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {resetLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Resetting...
                        </>
                      ) : (
                        "Reset Password"
                      )}
                    </button>
                  </div>
                </form>
              )}

              {resetStep === "done" && (
                <div className="text-center space-y-4 py-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">Password Reset Successful!</h4>
                    <p className="text-slate-500 mt-1">
                      Your new password is ready. We&apos;ve filled it in on the login screen for you.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="w-full py-2.5 rounded-xl jvm-gradient-bg text-white font-black uppercase tracking-wider cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
