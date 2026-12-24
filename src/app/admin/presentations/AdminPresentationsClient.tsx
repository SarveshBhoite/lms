"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Presentation,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileText,
  Sparkles,
  Users,
  Briefcase,
  Layers,
  Code2,
  Brain,
  HeartHandshake,
  CalendarCheck,
  Target,
  FolderGit2,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  IndianRupee,
  AlertTriangle,
  Globe,
  X,
  Play,
  RotateCcw,
  Compass,
  Network,
  MessageSquare,
  Mic,
  Infinity as InfinityIcon,
  Rocket,
  GraduationCap,
  ShieldCheck,
  FileCheck,
  ArrowRight,
  Plus,
} from "lucide-react";

interface CourseItem {
  id: string;
  title: string;
  level: string;
  status: string;
  presentationPdfUrl?: string | null;
}

const ALL_COURSES_FEES_ID = "all-courses-fees";
const ALL_COURSES_FEES_PDF_URL = "/presentations/all-courses-fees.pdf";
const FEES_SLIDE_LABELS = [
  "Course Fees & Payment Structure",
  "One-Month Courses & Placement Support",
];

const SLIDE_LABELS = [
  "Welcome & Uniqueness (1–3)",
  "Our Uniqueness (4–6)",
  "Our Uniqueness (7–9)",
  "Classroom Rules",
  "Modules Covered (1–4)",
  "Modules Covered (5–7)",
  "Projects & Final Mock",
  "Career Preparation",
  "Student Support & Career",
  "Fees Structure",
  "Payment Conditions",
];

function isDeWithGenAiCourse(title: string) {
  const t = title.toLowerCase();
  return t.includes("data engineering") && (t.includes("gen ai") || t.includes("genai") || t.includes("generative"));
}

function isDataEngineeringOnlyCourse(title: string) {
  const t = title.toLowerCase();
  return t.includes("data engineering") && !isDeWithGenAiCourse(title);
}

/* Subtle animated network constellation graphic */
function NetworkIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 170"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jvmConstellationGrad" x1="0" y1="0" x2="280" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E2B88" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#7C248C" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#E01E6A" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id="jvmNodeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E01E6A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#E01E6A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="180" cy="60" r="46" fill="url(#jvmNodeGlow)" className="pres-pulse-soft" />
      <g stroke="url(#jvmConstellationGrad)" strokeWidth="1.6" strokeDasharray="4 4" className="pres-dash-flow">
        <line x1="34" y1="44" x2="104" y2="26" />
        <line x1="104" y1="26" x2="180" y2="60" />
        <line x1="180" y1="60" x2="246" y2="30" />
        <line x1="34" y1="44" x2="72" y2="122" />
        <line x1="104" y1="26" x2="132" y2="112" />
        <line x1="180" y1="60" x2="132" y2="112" />
        <line x1="180" y1="60" x2="226" y2="132" />
        <line x1="72" y1="122" x2="132" y2="112" />
        <line x1="132" y1="112" x2="226" y2="132" />
        <line x1="72" y1="122" x2="170" y2="152" />
        <line x1="132" y1="112" x2="170" y2="152" />
      </g>
      <circle cx="34" cy="44" r="6" fill="#7C248C" className="pres-float-node" />
      <circle cx="104" cy="26" r="8" fill="#1E2B88" className="pres-float-node-delay" />
      <circle cx="180" cy="60" r="11" fill="#E01E6A" className="pres-float-node" />
      <circle cx="180" cy="60" r="4" fill="#FFFFFF" className="pres-float-node" />
      <circle cx="246" cy="30" r="5" fill="#7C248C" className="pres-float-node-delay" />
      <circle cx="72" cy="122" r="7" fill="#E01E6A" className="pres-float-node-delay" />
      <circle cx="132" cy="112" r="9" fill="#7C248C" className="pres-float-node" />
      <circle cx="132" cy="112" r="3" fill="#FFFFFF" className="pres-float-node" />
      <circle cx="226" cy="132" r="7" fill="#1E2B88" className="pres-float-node-delay" />
      <circle cx="170" cy="152" r="5" fill="#E01E6A" className="pres-float-node" />
    </svg>
  );
}

/* Kinetic word-by-word spring heading */
function AnimatedTitle({
  text,
  className = "",
  highlightWords = [],
}: {
  text: string;
  className?: string;
  highlightWords?: string[];
}) {
  const words = text.split(" ");
  return (
    <h2 className={className}>
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9+]/g, "").toLowerCase();
        const isHighlighted = highlightWords.some((h) => h.toLowerCase() === clean);
        return (
          <span
            key={`${word}-${idx}`}
            className={`inline-block mr-[0.26em] pres-kinetic-word ${
              isHighlighted
                ? "bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] bg-clip-text text-transparent"
                : ""
            }`}
            style={{ animationDelay: `${idx * 42}ms` }}
          >
            {word}
          </span>
        );
      })}
    </h2>
  );
}

const TOTAL_SLIDES = 11;

export default function AdminPresentationsClient({ courses }: { courses: CourseItem[] }) {
  const dbMatch = courses.find((c) => isDeWithGenAiCourse(c.title));
  const [selectedId, setSelectedId] = useState<string>(dbMatch?.id || "de-with-genai-default");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const deckRef = useRef<HTMLDivElement>(null);
  const pdfModalRef = useRef<HTMLDivElement>(null);
  const [isPdfFullscreen, setIsPdfFullscreen] = useState(false);

  const isFeesDeck = selectedId === ALL_COURSES_FEES_ID;
  const activeTotalSlides = isFeesDeck ? 2 : TOTAL_SLIDES;
  const activeSlideLabels = isFeesDeck ? FEES_SLIDE_LABELS : SLIDE_LABELS;

  const selectedCourseObj =
    selectedId === "de-with-genai-default"
      ? {
          id: "de-with-genai-default",
          title: "Data Engineering with Gen AI",
          level: "ADVANCED",
          status: "PUBLISHED",
          presentationPdfUrl: null,
        }
      : courses.find((c) => c.id === selectedId) || null;

  const isDeOnly = selectedCourseObj ? isDataEngineeringOnlyCourse(selectedCourseObj.title) : false;
  const hasInteractiveDeck =
    isFeesDeck ||
    selectedId === "de-with-genai-default" ||
    (selectedCourseObj ? isDeWithGenAiCourse(selectedCourseObj.title) || isDeOnly : false);

  const activePdfUrl = isFeesDeck
    ? ALL_COURSES_FEES_PDF_URL
    : selectedCourseObj?.presentationPdfUrl || null;

  const goToSlide = useCallback(
    (index: number) => {
      if (index < 0 || index >= activeTotalSlides || index === currentSlide) return;
      setDirection(index > currentSlide ? "next" : "prev");
      setCurrentSlide(index);
      setAnimKey((k) => k + 1);
    },
    [currentSlide, activeTotalSlides]
  );

  const nextSlide = useCallback(() => {
    if (currentSlide < activeTotalSlides - 1) goToSlide(currentSlide + 1);
  }, [currentSlide, activeTotalSlides, goToSlide]);

  const prevSlide = useCallback(() => {
    if (currentSlide > 0) goToSlide(currentSlide - 1);
  }, [currentSlide, goToSlide]);

  const replaySlide = () => setAnimKey((k) => k + 1);

  const toggleFullscreen = async () => {
    if (!deckRef.current) return;
    if (!document.fullscreenElement) {
      await deckRef.current.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  const togglePdfFullscreen = async () => {
    if (!pdfModalRef.current) return;
    if (!document.fullscreenElement) {
      await pdfModalRef.current.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement;
      setIsFullscreen(Boolean(fsEl && fsEl === deckRef.current));
      setIsPdfFullscreen(Boolean(fsEl && fsEl === pdfModalRef.current));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!hasInteractiveDeck || showPdfModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasInteractiveDeck, showPdfModal, nextSlide, prevSlide]);

  const progressPct = ((currentSlide + 1) / activeTotalSlides) * 100;

  const renderFeesSlideContent = () => {
    if (currentSlide === 0) {
      return (
        <div className="flex flex-col gap-5 relative z-10 w-full">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                JVM INSTITUTE PVT. LTD. • Baner, Pune | www.jvminstitute.com
              </span>
              <AnimatedTitle
                text="Course Fees & Payment Structure"
                highlightWords={["Fees", "Payment", "Structure"]}
                className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#10162F] mt-1"
              />
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1 pres-fade-up">
                Choose your preferred course and learning mode (Recorded, Live or Offline).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                num: "1",
                name: "DATA ENGINEERING",
                rem: "Remaining: ₹10,000 per month",
                modes: [
                  { label: "RECORDED MODE", total: "₹65,000", first: "1st installment ₹15,000", tint: "bg-slate-50 border-slate-200" },
                  { label: "LIVE MODE", total: "₹85,000", first: "1st installment ₹30,000", tint: "bg-purple-50/70 border-purple-200" },
                  { label: "OFFLINE MODE", total: "₹85,000", first: "1st installment ₹30,000", tint: "bg-pink-50/70 border-pink-200" },
                ],
              },
              {
                num: "2",
                name: "DATA ENGINEERING WITH GENERATIVE AI",
                rem: "Remaining: ₹10,000 per month",
                modes: [
                  { label: "RECORDED MODE", total: "₹80,000", first: "1st installment ₹15,000", tint: "bg-slate-50 border-slate-200" },
                  { label: "LIVE MODE", total: "₹1,00,000", first: "1st installment ₹30,000", tint: "bg-purple-50/70 border-purple-200" },
                  { label: "OFFLINE MODE", total: "₹1,00,000", first: "1st installment ₹30,000", tint: "bg-pink-50/70 border-pink-200" },
                ],
              },
              {
                num: "3",
                name: "DATA ENGINEERING WITH AGENTIC AI",
                rem: "Remaining: ₹10,000 per month",
                modes: [
                  { label: "RECORDED MODE", total: "₹80,000", first: "1st installment ₹15,000", tint: "bg-slate-50 border-slate-200" },
                  { label: "LIVE MODE", total: "₹1,00,000", first: "1st installment ₹30,000", tint: "bg-purple-50/70 border-purple-200" },
                  { label: "OFFLINE MODE", total: "₹1,00,000", first: "1st installment ₹30,000", tint: "bg-pink-50/70 border-pink-200" },
                ],
              },
              {
                num: "4",
                name: "AI ENGINEERING",
                rem: "Remaining: ₹10,000 per month",
                modes: [
                  { label: "RECORDED MODE", total: "₹60,000", first: "1st installment ₹15,000", tint: "bg-slate-50 border-slate-200" },
                  { label: "LIVE MODE", total: "₹75,000", first: "1st installment ₹20,000", tint: "bg-purple-50/70 border-purple-200" },
                  { label: "OFFLINE MODE", total: "₹75,000", first: "1st installment ₹20,000", tint: "bg-pink-50/70 border-pink-200" },
                ],
              },
            ].map((c, idx) => (
              <div
                key={c.num}
                className="pres-card-rise rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_12px_32px_-16px_rgba(16,22,47,0.16)]"
                style={{ animationDelay: `${120 + idx * 100}ms` }}
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A]" />
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl jvm-gradient-bg text-white font-black text-xs flex items-center justify-center shrink-0">
                        {c.num}
                      </span>
                      <h3 className="font-black text-sm text-[#10162F]">{c.name}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[#7C248C] text-[10px] font-bold whitespace-nowrap">
                      {c.rem}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {c.modes.map((m) => (
                      <div key={m.label} className={`rounded-2xl border p-2.5 text-center ${m.tint}`}>
                        <span className="block text-[9px] font-black tracking-wider text-slate-500">
                          {m.label}
                        </span>
                        <span className="block text-base font-black text-[#10162F] mt-0.5 tabular-nums">
                          {m.total}
                        </span>
                        <span className="block text-[10px] font-semibold text-[#7C248C] mt-0.5">
                          {m.first}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5 relative z-10 w-full">
        <div>
          <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
            JVM INSTITUTE PVT. LTD. • Baner, Pune | www.jvminstitute.com
          </span>
          <AnimatedTitle
            text="One-Month Courses & Placement Support"
            highlightWords={["One-Month", "Placement", "Support"]}
            className="text-2xl sm:text-3xl font-black tracking-tight text-[#10162F] mt-1"
          />
        </div>

        {/* One-Month Courses Table */}
        <div className="pres-card-rise rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] text-white flex flex-wrap items-center justify-between gap-2">
            <span className="font-black text-xs uppercase tracking-wider">
              ONE-MONTH COURSES – FULL PAYMENT
            </span>
            <span className="text-[11px] font-medium text-white/90">
              Full payment applies to every one-month course.
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-5">Course</th>
                  <th className="py-2.5 px-5 text-center">Recorded</th>
                  <th className="py-2.5 px-5 text-center">Live</th>
                  <th className="py-2.5 px-5 text-center">Offline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-bold text-slate-800">
                {[
                  "AI / MACHINE LEARNING (AI/ML)",
                  "GENERATIVE AI",
                  "AGENTIC AI",
                  "CLAUDE AI",
                ].map((name) => (
                  <tr key={name} className="hover:bg-purple-50/30">
                    <td className="py-2.5 px-5 font-black text-[#10162F]">{name}</td>
                    <td className="py-2.5 px-5 text-center text-[#7C248C] tabular-nums">₹15,000</td>
                    <td className="py-2.5 px-5 text-center text-[#E01E6A] tabular-nums">₹20,000</td>
                    <td className="py-2.5 px-5 text-center text-[#1E2B88] tabular-nums">₹20,000</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Placement Support Fees */}
        <div className="space-y-3">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#7C248C]">
              PLACEMENT SUPPORT FEES • Applicable to All Courses
            </span>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              At JVM Institute, placement support fees are payable after successful placement. Students can choose either of the following two payment options:
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="pres-card-rise rounded-3xl bg-white border border-purple-200 p-5 shadow-sm space-y-2" style={{ animationDelay: "200ms" }}>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl jvm-gradient-bg text-white font-black text-xs flex items-center justify-center">
                  1
                </span>
                <h4 className="font-black text-sm text-[#10162F]">
                  Option 1: Payment from First Salary
                </h4>
              </div>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                After getting placed, you need to pay an amount equivalent to your first month&apos;s salary.
              </p>
              <div className="text-xs text-slate-600 bg-purple-50/70 rounded-xl p-3 border border-purple-100 space-y-1">
                <div className="font-bold text-[#7C248C]">For example:</div>
                <div>If your first month&apos;s salary is ₹90,000, you need to pay ₹90,000.</div>
                <div>If your first month&apos;s salary is ₹80,000, you need to pay ₹80,000.</div>
              </div>
            </div>
            <div className="pres-card-rise rounded-3xl bg-white border border-pink-200 p-5 shadow-sm space-y-2" style={{ animationDelay: "320ms" }}>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C248C] to-[#E01E6A] text-white font-black text-xs flex items-center justify-center">
                  2
                </span>
                <h4 className="font-black text-sm text-[#10162F]">
                  Option 2: One-Time Payment After Receiving the Offer Letter
                </h4>
              </div>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                If you do not wish to pay from your first salary, you can choose to pay a fixed placement support fee of
              </p>
              <div className="text-3xl font-black text-[#E01E6A] tabular-nums">₹50,000</div>
              <p className="text-xs text-slate-600 font-medium">
                This payment must be made on the first day after receiving your offer letter.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSlideContent = () => {
    switch (currentSlide) {
      /* SLIDE 1 — Hero Welcome + Uniqueness 1–3 */
      case 0:
        return (
          <div className="flex flex-col gap-7 relative z-10 w-full">
            <div className="relative rounded-3xl bg-white/90 backdrop-blur-sm border border-purple-100/90 p-6 sm:p-8 shadow-[0_12px_40px_-18px_rgba(124,36,140,0.22)] overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] pres-shimmer-bar" />
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-3xl">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200/80 text-[#7C248C] text-[11px] font-black uppercase tracking-[0.18em] mb-4 pres-fade-up shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-[#E01E6A]" /> Counselling Presentation
                  </div>
                  <AnimatedTitle
                    text={
                      isDeOnly
                        ? "Welcome to JVM Institute, where we specialize in Data Engineering!"
                        : "Welcome to JVM Institute, where we specialize in Data Engineering with Gen AI!"
                    }
                    highlightWords={
                      isDeOnly
                        ? ["JVM", "Institute,", "Data", "Engineering!"]
                        : ["JVM", "Institute,", "Data", "Engineering", "Gen", "AI!"]
                    }
                    className="text-2xl sm:text-3xl lg:text-[2.3rem] font-black tracking-tight leading-[1.18] text-[#10162F]"
                  />
                  <div className="mt-5 flex items-center gap-3 pres-fade-up" style={{ animationDelay: "420ms" }}>
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] text-white text-xs font-extrabold uppercase tracking-[0.14em] shadow-md shadow-purple-900/20">
                      Our Uniqueness:
                    </span>
                    <span className="hidden sm:block h-px flex-1 max-w-[140px] bg-gradient-to-r from-purple-300 to-transparent" />
                  </div>
                </div>
                <div className="hidden lg:flex items-center justify-center shrink-0 pr-2">
                  <NetworkIllustration className="w-60 h-36" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {[
                {
                  num: "1",
                  wm: "01",
                  title: "Small & Focused Batches",
                  icon: Users,
                  bar: "from-[#1E2B88] to-[#5643B8]",
                  iconBg: "bg-indigo-50 text-[#1E2B88] border-indigo-200/80",
                  dot: "bg-[#1E2B88]",
                  bullets: [
                    "Recorder Batch: Minimum 1 and maximum 5 students per batch.",
                    "Live Batch: Minimum 5 and maximum 15 students per batch.",
                    "Small batches ensure better interaction, doubt-solving, and personalized attention.",
                  ],
                },
                {
                  num: "2",
                  wm: "02",
                  title: "Industry-Experienced Trainers",
                  icon: Briefcase,
                  bar: "from-[#7C248C] to-[#B0217B]",
                  iconBg: "bg-purple-50 text-[#7C248C] border-purple-200/80",
                  dot: "bg-[#7C248C]",
                  bullets: [
                    "Our trainers are working Data Engineering and technology professionals with strong industry and real-world project experience.",
                    "They bring practical knowledge, current industry practices, and real project scenarios into the training.",
                  ],
                },
                {
                  num: "3",
                  wm: "03",
                  title: "Basic to advanced Learning",
                  icon: Layers,
                  bar: "from-[#B0217B] to-[#E01E6A]",
                  iconBg: "bg-pink-50 text-[#E01E6A] border-pink-200/80",
                  dot: "bg-[#E01E6A]",
                  bullets: [
                    isDeOnly
                      ? "Structured learning from fundamentals to advanced Data Engineering concepts."
                      : "Structured learning from fundamentals to advanced Data Engineering and Generative AI concepts.",
                    "Students develop strong fundamentals before moving toward advanced tools, technologies, and real-world applications.",
                  ],
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.num}
                    className="group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-[0_10px_30px_-14px_rgba(16,22,47,0.16)] hover:shadow-[0_22px_45px_-16px_rgba(124,36,140,0.26)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
                    style={{ animationDelay: `${260 + i * 130}ms` }}
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${card.bar}`} />
                    <span className="pointer-events-none select-none absolute right-4 top-3 text-6xl font-black text-slate-900/[0.04] tracking-tighter">
                      {card.wm}
                    </span>
                    <div className="p-6 flex flex-col gap-4 relative z-10">
                      <div className="flex items-center gap-3.5">
                        <div className={`w-11 h-11 rounded-2xl border ${card.iconBg} flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${card.bar} text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0`}>
                          {card.num}
                        </div>
                      </div>
                      <h3 className="text-[17px] font-black tracking-tight text-[#10162F] leading-snug">
                        {card.title}
                      </h3>
                      <ul className="space-y-2.5 text-[13px] leading-relaxed text-slate-600 font-medium">
                        {card.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2.5">
                            <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${card.dot} shrink-0`} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      /* SLIDE 2 — Bento Asymmetric Showcase (Uniqueness 4–6) */
      case 1:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-[#7C248C] text-[10px] font-black uppercase tracking-[0.2em] mb-2 pres-fade-up">
                  JVM Institute
                </span>
                <AnimatedTitle
                  text="Our Uniqueness:"
                  highlightWords={["Uniqueness:"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F]"
                />
              </div>
              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-500 shadow-2xs pres-fade-up">
                Pillars 4 – 6
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Card 5 Featured Highlight */}
              <div
                className="lg:col-span-12 group relative pres-card-rise rounded-3xl bg-gradient-to-br from-white via-[#FAF6FF] to-[#FFF4F8] border border-purple-200/90 p-7 shadow-[0_14px_38px_-16px_rgba(124,36,140,0.22)] hover:shadow-[0_22px_50px_-16px_rgba(224,30,106,0.25)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                style={{ animationDelay: "120ms" }}
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] pres-shimmer-bar" />
                <span className="pointer-events-none select-none absolute right-7 -top-2 text-8xl font-black text-[#7C248C]/[0.06] tracking-tighter">
                  05
                </span>
                <div className="flex flex-col md:flex-row md:items-center gap-6 relative z-10">
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-16 h-16 rounded-2xl jvm-gradient-bg text-white flex items-center justify-center shadow-lg shadow-purple-900/20 group-hover:scale-105 transition-transform">
                      <Brain className="w-8 h-8" />
                    </div>
                  </div>
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#7C248C] to-[#E01E6A] text-white text-xs font-black">
                        5
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black tracking-tight text-[#10162F]">
                        {isDeOnly ? "Modern Data Engineering" : "Data Engineering + GenAI Integration"}
                      </h3>
                    </div>
                    {isDeOnly ? (
                      <div className="text-sm leading-relaxed text-slate-700 font-medium">
                        <div className="flex items-start gap-2.5 bg-white/80 rounded-2xl p-4 border border-purple-100">
                          <CheckCircle2 className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                          <span>
                            Learn modern Data Engineering concepts and their practical applications in data-related workflows.
                          </span>
                        </div>
                      </div>
                    ) : (
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm leading-relaxed text-slate-700 font-medium">
                        <li className="flex items-start gap-2.5 bg-white/80 rounded-2xl p-3.5 border border-purple-100">
                          <CheckCircle2 className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                          <span>
                            Learn modern Data Engineering along with Generative AI concepts and their practical applications in data-related workflows.
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5 bg-white/80 rounded-2xl p-3.5 border border-pink-100">
                          <CheckCircle2 className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                          <span>
                            Understand how GenAI can be used for SQL, Python, data analysis, automation, documentation, RAG, and AI-powered data applications.
                          </span>
                        </li>
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Card 4 */}
              <div
                className="lg:col-span-6 group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(16,22,47,0.14)] hover:shadow-[0_20px_42px_-16px_rgba(30,43,136,0.22)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                style={{ animationDelay: "260ms" }}
              >
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#1E2B88] to-[#7C248C]" />
                <span className="pointer-events-none select-none absolute right-5 top-3 text-7xl font-black text-[#1E2B88]/[0.05]">
                  04
                </span>
                <div className="flex items-center gap-3.5 mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200/70 text-[#1E2B88] flex items-center justify-center group-hover:rotate-3 transition-transform">
                    <Code2 className="w-6 h-6" />
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[#1E2B88] text-white font-black text-xs flex items-center justify-center">
                    4
                  </div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight text-[#10162F]">
                    Practical &amp; Project-Based Learning
                  </h3>
                </div>
                <ul className="space-y-3 text-sm leading-relaxed text-slate-600 font-medium relative z-10">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1E2B88] shrink-0" />
                    <span>
                      Learning is supported with practical assignments, mock exams, hands-on exercises, and real-world projects.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#7C248C] shrink-0" />
                    <span>
                      {isDeOnly
                        ? "Students get opportunities to apply Data Engineering and Cloud concepts in practical scenarios."
                        : "Students get opportunities to apply Data Engineering, Cloud, and GenAI concepts in practical scenarios."}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Card 6 */}
              <div
                className="lg:col-span-6 group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(16,22,47,0.14)] hover:shadow-[0_20px_42px_-16px_rgba(224,30,106,0.22)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                style={{ animationDelay: "380ms" }}
              >
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#7C248C] to-[#E01E6A]" />
                <span className="pointer-events-none select-none absolute right-5 top-3 text-7xl font-black text-[#E01E6A]/[0.05]">
                  06
                </span>
                <div className="flex items-center gap-3.5 mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-200/70 text-[#E01E6A] flex items-center justify-center group-hover:-rotate-3 transition-transform">
                    <HeartHandshake className="w-6 h-6" />
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[#E01E6A] text-white font-black text-xs flex items-center justify-center">
                    6
                  </div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight text-[#10162F]">
                    Personalized Learning &amp; Mentoring
                  </h3>
                </div>
                <ul className="space-y-3 text-sm leading-relaxed text-slate-600 font-medium relative z-10">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#7C248C] shrink-0" />
                    <span>
                      Regular progress tracking, doubt-solving, one-on-one mentoring, and personalized guidance.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E01E6A] shrink-0" />
                    <span>
                      Continuous support helps students identify and improve their weak areas.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        );

      /* SLIDE 3 — Executive Split + Full Banner (Uniqueness 7–9) */
      case 2:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 border border-pink-200/80 text-[#E01E6A] text-[10px] font-black uppercase tracking-[0.2em] mb-2 pres-fade-up">
                  JVM Institute
                </span>
                <AnimatedTitle
                  text="Our Uniqueness:"
                  highlightWords={["Uniqueness:"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F]"
                />
              </div>
              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-500 shadow-2xs pres-fade-up">
                Pillars 7 – 9
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              <div
                className="group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 p-7 shadow-[0_12px_32px_-16px_rgba(16,22,47,0.16)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                style={{ animationDelay: "140ms" }}
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1E2B88] to-[#7C248C]" />
                <span className="pointer-events-none select-none absolute right-5 top-3 text-7xl font-black text-[#1E2B88]/[0.05]">
                  07
                </span>
                <div className="flex items-center gap-3.5 mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200/80 text-[#1E2B88] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <CalendarCheck className="w-6 h-6" />
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[#1E2B88] text-white font-black text-xs flex items-center justify-center">
                    7
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-[#10162F]">Mocks schedule</h3>
                </div>
                <ul className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-600 font-medium relative z-10">
                  <li className="flex items-start gap-2.5 bg-slate-50/90 rounded-2xl p-3.5 border border-slate-100">
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#1E2B88] shrink-0" />
                    <span>Weekly surprise mocks on the ongoing to module.</span>
                  </li>
                  <li className="flex items-start gap-2.5 bg-slate-50/90 rounded-2xl p-3.5 border border-slate-100">
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#7C248C] shrink-0" />
                    <span>Every month interview level mocks on each module is conducted.</span>
                  </li>
                </ul>
              </div>

              <div
                className="group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 p-7 shadow-[0_12px_32px_-16px_rgba(16,22,47,0.16)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                style={{ animationDelay: "260ms" }}
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#7C248C] to-[#E01E6A]" />
                <span className="pointer-events-none select-none absolute right-5 top-3 text-7xl font-black text-[#E01E6A]/[0.05]">
                  08
                </span>
                <div className="flex items-center gap-3.5 mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-200/80 text-[#E01E6A] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Target className="w-6 h-6" />
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-[#E01E6A] text-white font-black text-xs flex items-center justify-center">
                    8
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-[#10162F]">
                    Interview &amp; Career-Focused Training
                  </h3>
                </div>
                <ul className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-600 font-medium relative z-10">
                  <li className="flex items-start gap-2.5 bg-slate-50/90 rounded-2xl p-3.5 border border-slate-100">
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#7C248C] shrink-0" />
                    <span>Training is designed with industry requirements and interview expectations in mind.</span>
                  </li>
                  <li className="flex items-start gap-2.5 bg-slate-50/90 rounded-2xl p-3.5 border border-slate-100">
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#E01E6A] shrink-0" />
                    <span>
                      Includes mock interviews, interview preparation, communication guidance, resume building, and professional profile development.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div
              className="group relative pres-card-rise rounded-3xl bg-gradient-to-r from-[#F6F2FF] via-white to-[#FFF2F7] border border-purple-200/90 p-7 sm:p-8 shadow-[0_14px_38px_-16px_rgba(124,36,140,0.22)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
              style={{ animationDelay: "380ms" }}
            >
              <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b from-[#1E2B88] via-[#7C248C] to-[#E01E6A]" />
              <span className="pointer-events-none select-none absolute right-6 bottom-0 text-8xl font-black text-[#7C248C]/[0.06] leading-none">
                09
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 relative z-10 pl-2">
                <div className="w-14 h-14 rounded-2xl jvm-gradient-bg text-white flex items-center justify-center shadow-lg shadow-purple-900/20 shrink-0 group-hover:scale-105 transition-transform">
                  <FolderGit2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-md jvm-gradient-bg text-white text-xs font-black">9</span>
                    <h3 className="text-xl sm:text-2xl font-black tracking-tight text-[#10162F]">Use cases</h3>
                  </div>
                  <p className="text-sm sm:text-base leading-relaxed text-slate-700 font-medium max-w-4xl">
                    {isDeOnly
                      ? "JVM Institute will cover real-time use cases across all modules of Data Engineering, based on real-world projects, industry practices, and practical scenarios that you are likely to encounter when you join a company as a Data Engineer."
                      : "JVM Institute will cover real-time use cases across all modules of Data Engineering with GenAI, based on real-world projects, industry practices, and practical scenarios that you are likely to encounter when you join a company as a Data Engineer."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 4 — 2-Column Editorial Header + Animated Vertical Timeline */
      case 3:
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10 w-full">
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div className="rounded-3xl bg-white/90 border border-purple-100 p-7 shadow-[0_14px_38px_-18px_rgba(124,36,140,0.2)] relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] pres-shimmer-bar" />
                <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                  JVM INSTITUTE
                </span>
                <AnimatedTitle
                  text="Course Details:"
                  highlightWords={["Details:"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-2"
                />
                <p
                  className="text-lg font-extrabold text-[#7C248C] mt-2 pres-fade-up"
                  style={{ animationDelay: "180ms" }}
                >
                  Classroom Rules to follow:
                </p>
                <div className="mt-6 flex items-center gap-4 pres-fade-up" style={{ animationDelay: "300ms" }}>
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F4EEFF] to-[#FFEAF2] border border-purple-200 flex items-center justify-center shadow-inner">
                    <span className="text-3xl font-black bg-gradient-to-br from-[#1E2B88] to-[#E01E6A] bg-clip-text text-transparent">
                      5
                    </span>
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 leading-relaxed">
                    Essential Daily
                    <br />
                    Discipline Standards
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative space-y-3.5 pl-3">
              {/* Vertical connector line */}
              <div className="hidden sm:block absolute left-[2.35rem] top-6 bottom-6 w-0.5 bg-gradient-to-b from-[#1E2B88] via-[#7C248C] to-[#E01E6A] opacity-30 rounded-full" />
              {[
                { num: "1.", label: "Daily Attendance:", text: "Attendance in class is mandatory.", color: "from-[#1E2B88] to-[#4B39A8]" },
                { num: "2.", label: "Leave Policy:", text: "Notify us in advance if you need to take leave.", color: "from-[#4B39A8] to-[#7C248C]" },
                {
                  num: "3.",
                  label: "Daily Homework:",
                  text: "Complete and submit 10 homework questions daily in your respective group by 10 PM.",
                  color: "from-[#7C248C] to-[#A7217F]",
                },
                {
                  num: "4.",
                  label: "Progress Graph:",
                  text: "After every mock exam, you will receive a progress graph via email.",
                  color: "from-[#A7217F] to-[#C81F73]",
                },
                {
                  num: "5.",
                  label: "Group Discussion:",
                  text: "Participate in weekly group discussion sessions.",
                  color: "from-[#C81F73] to-[#E01E6A]",
                },
              ].map((rule, i) => (
                <div
                  key={rule.num}
                  className="pres-slide-right relative flex items-center gap-4 rounded-2xl bg-white border border-slate-200/80 px-5 py-4 shadow-[0_8px_24px_-12px_rgba(16,22,47,0.14)] hover:border-purple-300 hover:shadow-[0_14px_30px_-14px_rgba(124,36,140,0.25)] hover:translate-x-1 transition-all duration-300"
                  style={{ animationDelay: `${160 + i * 110}ms` }}
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${rule.color} text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md z-10`}>
                    {rule.num}
                  </div>
                  <p className="text-sm sm:text-[15px] text-slate-700 font-medium leading-snug">
                    <strong className="text-[#10162F] font-black">{rule.label}</strong> {rule.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      /* SLIDE 5 — Curriculum Roadmap (Modules 1–4) */
      case 4:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                  COURSE DETAILS
                </span>
                <AnimatedTitle
                  text="Module Covered:"
                  highlightWords={["Covered:"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-1"
                />
              </div>

              {/* Animated Roadmap Ribbon */}
              <div className="hidden md:flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-purple-100 shadow-xs pres-fade-up">
                {["SQL", "Python", "Big Data", "PySpark"].map((step, i) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="text-[11px] font-black text-[#10162F] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#7C248C] to-[#E01E6A]" />
                      {step}
                    </span>
                    {i < 3 && <ArrowRight className="w-3 h-3 text-purple-300" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
              {[
                {
                  num: "1",
                  wm: "01",
                  name: "SQL",
                  duration: "30 days",
                  method: "1 Video daily with 10 daily questions",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#1E2B88] to-[#4B39A8]",
                  pill: "bg-indigo-50 text-[#1E2B88] border-indigo-200/80",
                },
                {
                  num: "2",
                  wm: "02",
                  name: "Python",
                  duration: "30 days",
                  method: "1 video daily with 10 daily questions + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#4B39A8] to-[#7C248C]",
                  pill: "bg-purple-50 text-[#7C248C] border-purple-200/80",
                },
                {
                  num: "3",
                  wm: "03",
                  name: "Big Data (Hadoop, Hive, Sqoop)",
                  duration: "20 days",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#7C248C] to-[#B1207B]",
                  pill: "bg-fuchsia-50 text-[#9B1E7E] border-fuchsia-200/80",
                },
                {
                  num: "4",
                  wm: "04",
                  name: "PySpark",
                  duration: "20 days",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#B1207B] to-[#E01E6A]",
                  pill: "bg-pink-50 text-[#E01E6A] border-pink-200/80",
                },
              ].map((m, i) => (
                <div
                  key={m.num}
                  className="group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-[0_12px_32px_-16px_rgba(16,22,47,0.16)] hover:shadow-[0_20px_44px_-16px_rgba(124,36,140,0.24)] hover:-translate-y-1 transition-all duration-300"
                  style={{ animationDelay: `${140 + i * 110}ms` }}
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${m.color}`} />
                  <span className="pointer-events-none select-none absolute right-5 top-2 text-6xl font-black text-slate-900/[0.04]">
                    {m.wm}
                  </span>
                  <div className="p-6 flex flex-col gap-4 relative z-10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${m.color} text-white font-black text-base flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform`}>
                          {m.num}
                        </div>
                        <h3 className="text-lg sm:text-xl font-black tracking-tight text-[#10162F]">
                          {m.name}
                        </h3>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black border shrink-0 whitespace-nowrap ${m.pill}`}>
                        Duration: {m.duration}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50/90 border border-slate-100 p-3 text-[13px] sm:text-sm text-slate-700 font-medium">
                        <BookOpen className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#10162F]">Learning Method:</strong> {m.method}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-2xl bg-purple-50/50 border border-purple-100/80 p-3 text-[13px] sm:text-sm text-slate-700 font-medium">
                        <Clock className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#10162F]">{m.gapLabel}</strong> {m.gap}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      /* SLIDE 6 — Advanced Specialization Pillars (Modules 5–7) */
      case 5:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                  COURSE DETAILS
                </span>
                <AnimatedTitle
                  text="Module Covered:"
                  highlightWords={["Covered:"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-1"
                />
              </div>

              <div className="hidden md:flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-purple-100 shadow-xs pres-fade-up">
                {(isDeOnly ? ["Cloud (Azure)", "Cloud (GCP)"] : ["Cloud (Azure)", "Cloud (GCP)", "Gen AI"]).map((step, i, arr) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="text-[11px] font-black text-[#10162F] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#1E2B88] to-[#E01E6A]" />
                      {step}
                    </span>
                    {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-purple-300" />}
                  </div>
                ))}
              </div>
            </div>

            <div className={`grid grid-cols-1 ${isDeOnly ? "md:grid-cols-2" : "md:grid-cols-3"} gap-5 items-stretch`}>
              {[
                {
                  num: "5",
                  wm: "05",
                  name: "Cloud Technology (A)",
                  duration: "20 days for Azure",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#1E2B88] to-[#5643B8]",
                  pill: "bg-indigo-50 text-[#1E2B88] border-indigo-200/80",
                },
                {
                  num: "6",
                  wm: "06",
                  name: "Cloud Technology (B)",
                  duration: "30 days for GCP",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2 extra",
                  gapLabel: "Gaps:",
                  gap: "2 days before mock exam",
                  color: "from-[#7C248C] to-[#B0217B]",
                  pill: "bg-purple-50 text-[#7C248C] border-purple-200/80",
                },
                ...(isDeOnly
                  ? []
                  : [
                      {
                        num: "7",
                        wm: "07",
                        name: "Generative AI (Gen AI)",
                        duration: "20 days",
                        method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2 extra",
                        gapLabel: "Gaps:",
                        gap: "2 days before mock exam",
                        color: "from-[#B0217B] to-[#E01E6A]",
                        pill: "bg-pink-50 text-[#E01E6A] border-pink-200/80",
                      },
                    ]),
              ].map((m, i) => (
                <div
                  key={m.num}
                  className="group relative pres-card-rise rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-[0_12px_34px_-16px_rgba(16,22,47,0.16)] hover:shadow-[0_22px_48px_-16px_rgba(124,36,140,0.26)] hover:-translate-y-1.5 transition-all duration-300"
                  style={{ animationDelay: `${150 + i * 130}ms` }}
                >
                  <div className={`h-2 w-full bg-gradient-to-r ${m.color}`} />
                  <span className="pointer-events-none select-none absolute right-5 top-3 text-7xl font-black text-slate-900/[0.04]">
                    {m.wm}
                  </span>
                  <div className="p-6 flex flex-col gap-5 relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${m.color} text-white font-black text-lg flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                        {m.num}
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black border ${m.pill}`}>
                        {m.duration}
                      </span>
                    </div>

                    <h3 className="text-xl font-black tracking-tight text-[#10162F]">
                      {m.name}
                    </h3>

                    <div className="space-y-3 text-sm text-slate-700 font-medium">
                      <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50/90 border border-slate-100 p-3.5">
                        <Clock className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#10162F]">Duration:</strong> {m.duration}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50/90 border border-slate-100 p-3.5">
                        <BookOpen className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#10162F]">Learning Method:</strong> {m.method}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-2xl bg-purple-50/60 border border-purple-100/80 p-3.5">
                        <CheckCircle2 className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#10162F]">{m.gapLabel}</strong> {m.gap}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      /* SLIDE 7 — Dual Capstone Spotlight (Projects & Final Mock) */
      case 6:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <AnimatedTitle
                text="Projects & Final Mock"
                highlightWords={["Projects", "Final", "Mock"]}
                className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-1"
              />
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Floating connector badge between cards on desktop */}
              <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full jvm-gradient-bg text-white items-center justify-center shadow-xl shadow-purple-900/30 ring-4 ring-white pres-pulse-soft">
                <Plus className="w-6 h-6" />
              </div>

              {/* Projects Card */}
              <div
                className="group relative pres-card-rise rounded-3xl bg-white border border-purple-200/80 overflow-hidden shadow-[0_16px_42px_-18px_rgba(30,43,136,0.22)] hover:-translate-y-1 transition-all duration-300"
                style={{ animationDelay: "160ms" }}
              >
                <div className="px-7 py-5 bg-gradient-to-r from-[#1E2B88] to-[#7C248C] text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                      <FolderGit2 className="w-5 h-5" />
                    </div>
                    <h3 className="text-2xl font-black tracking-tight">Projects:</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200 block">
                      No. of Projects
                    </span>
                    <span className="text-3xl font-black leading-none">2</span>
                  </div>
                </div>

                <div className="p-7 space-y-4">
                  <div className="p-4 rounded-2xl bg-[#F8F5FF] border border-purple-100">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7C248C] block mb-1">
                      Duration
                    </span>
                    <span className="text-xl font-black text-[#10162F]">15 days</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F8F5FF] border border-purple-100">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7C248C] block mb-1">
                      Projects
                    </span>
                    <span className="text-xl font-black text-[#10162F]">
                      AWS/Azure and GCP/Snowflake
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/70 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-[0.16em] text-[#1E2B88]">
                      No. of Projects
                    </span>
                    <span className="text-2xl font-black text-[#E01E6A]">2</span>
                  </div>
                </div>
              </div>

              {/* Final Mock Card */}
              <div
                className="group relative pres-card-rise rounded-3xl bg-white border border-pink-200/80 overflow-hidden shadow-[0_16px_42px_-18px_rgba(224,30,106,0.22)] hover:-translate-y-1 transition-all duration-300"
                style={{ animationDelay: "300ms" }}
              >
                <div className="px-7 py-5 bg-gradient-to-r from-[#7C248C] to-[#E01E6A] text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                      <Award className="w-5 h-5" />
                    </div>
                    <h3 className="text-2xl font-black tracking-tight">Final Mock:</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-pink-100 block">
                      No. of Mocks
                    </span>
                    <span className="text-xl font-black leading-none">5 to 6 mocks</span>
                  </div>
                </div>

                <div className="p-7 space-y-4">
                  <div className="p-4 rounded-2xl bg-[#FFF6F9] border border-pink-100">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#E01E6A] block mb-1">
                      Covering
                    </span>
                    <span className="text-lg font-black text-[#10162F]">
                      Mock exams covering all subjects and projects
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFF6F9] border border-pink-100">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#E01E6A] block mb-1">
                      Duration
                    </span>
                    <span className="text-xl font-black text-[#10162F]">
                      10 days after projects
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-pink-50 border border-pink-200/70 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-[0.16em] text-[#7C248C]">
                      No. of Mocks
                    </span>
                    <span className="text-2xl font-black text-[#7C248C]">5 to 6 mocks</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 8 — 4-Step Launchpad + Dual Support Panels (Career Preparation) */
      case 7:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <div className="flex flex-wrap items-baseline gap-3 mt-1">
                <AnimatedTitle
                  text="Career Preparation"
                  highlightWords={["Preparation"]}
                  className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F]"
                />
                <span className="px-3 py-1 rounded-full bg-purple-100 text-[#7C248C] text-xs font-black uppercase tracking-wider pres-fade-up">
                  Final Steps:
                </span>
              </div>
            </div>

            {/* 4-Step Horizontal Launchpad */}
            <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="hidden lg:block absolute left-10 right-10 top-9 h-0.5 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] opacity-25" />
              {[
                { step: "1", icon: FileCheck, text: "Resume building", color: "from-[#1E2B88] to-[#4B39A8]" },
                { step: "2", icon: Compass, text: "Naukri profile building", color: "from-[#4B39A8] to-[#7C248C]" },
                { step: "3", icon: Users, text: "LinkedIn profile building", color: "from-[#7C248C] to-[#B1207B]" },
                {
                  step: "4",
                  icon: Mic,
                  text: "Interview preparation, including communication skills and interview etiquette guidance",
                  color: "from-[#B1207B] to-[#E01E6A]",
                },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="group pres-card-rise relative rounded-2xl bg-white border border-slate-200/80 p-5 shadow-[0_10px_28px_-14px_rgba(16,22,47,0.16)] hover:-translate-y-1 transition-all duration-300"
                    style={{ animationDelay: `${140 + i * 100}ms` }}
                  >
                    <div className="flex items-center justify-between mb-3 relative z-10">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                        {s.step}
                      </div>
                      <Icon className="w-5 h-5 text-slate-300 group-hover:text-[#7C248C] transition-colors" />
                    </div>
                    <p className="text-sm font-bold text-[#10162F] leading-snug">{s.text}</p>
                  </div>
                );
              })}
            </div>

            {/* Dual Light-Theme Executive Support Panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              <div
                className="pres-card-rise rounded-3xl bg-gradient-to-br from-[#F4F6FF] to-white border border-indigo-200/80 p-6 sm:p-7 shadow-[0_12px_32px_-16px_rgba(30,43,136,0.18)]"
                style={{ animationDelay: "460ms" }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1E2B88] to-[#7C248C] text-white flex items-center justify-center shadow-md">
                    <Target className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-[#10162F]">Interview Support:</h3>
                </div>
                <ul className="space-y-3 text-sm text-slate-700 font-medium">
                  <li className="flex items-start gap-2.5 bg-white rounded-2xl p-3.5 border border-indigo-100 shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-[#1E2B88] shrink-0 mt-0.5" />
                    <span>Daily updates required for call schedules</span>
                  </li>
                  <li className="flex items-start gap-2.5 bg-white rounded-2xl p-3.5 border border-indigo-100 shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                    <span>Online and offline support provided</span>
                  </li>
                </ul>
              </div>

              <div
                className="pres-card-rise rounded-3xl bg-gradient-to-br from-[#FFF3F8] to-white border border-pink-200/80 p-6 sm:p-7 shadow-[0_12px_32px_-16px_rgba(224,30,106,0.18)]"
                style={{ animationDelay: "560ms" }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C248C] to-[#E01E6A] text-white flex items-center justify-center shadow-md">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-[#10162F]">
                    Client Interaction &amp; Support:
                  </h3>
                </div>
                <ul className="space-y-3 text-sm text-slate-700 font-medium">
                  <li className="flex items-start gap-2.5 bg-white rounded-2xl p-3.5 border border-pink-100 shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#10162F]">Personalized Progress Report:</strong> Receive detailed feedback on your progress &amp; areas for improvement regularly.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 bg-white rounded-2xl p-3.5 border border-pink-100 shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#10162F]">One-on-One Mentoring:</strong> Scheduled sessions with instructors for personalize guidance.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        );

      /* SLIDE 9 — Vibrant Light-Theme Bento Grid (Student Support & Career Assistance) */
      case 8:
        return (
          <div className="flex flex-col gap-5 relative z-10 w-full">
            <div className="flex items-center justify-between gap-6">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                  JVM INSTITUTE
                </span>
                <AnimatedTitle
                  text="Student Support & Career Assistance"
                  highlightWords={["Support", "Career", "Assistance"]}
                  className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#10162F] mt-1"
                />
              </div>
              <NetworkIllustration className="hidden lg:block w-48 h-28 shrink-0 opacity-95" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  icon: Compass,
                  tint: "bg-indigo-50 text-[#1E2B88] border-indigo-200/80",
                  title: "Career Path Guidance:",
                  text: "Assistance in choosing the right career path in Data Engineering.",
                },
                {
                  icon: Network,
                  tint: "bg-purple-50 text-[#7C248C] border-purple-200/80",
                  title: "Networking Opportunities:",
                  text: "Connect with industry professionals through workshops and seminars.",
                },
                {
                  icon: MessageSquare,
                  tint: "bg-sky-50 text-sky-700 border-sky-200/80",
                  title: "24/7 Online Forum:",
                  text: "Access to a dedicated forum for discussion and problem-solving.",
                },
                {
                  icon: Mic,
                  tint: "bg-pink-50 text-[#E01E6A] border-pink-200/80",
                  title: "Interview Preparation Workshops:",
                  text: "Practical sessions on interview techniques and mock interviews.",
                },
                {
                  icon: InfinityIcon,
                  tint: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
                  title: "Lifetime Access to Course Materials:",
                  text: "Access course videos, notes, and updates even after course completion.",
                },
                {
                  icon: Rocket,
                  tint: "bg-amber-50 text-amber-700 border-amber-200/80",
                  title: "100% Job Placement Assistance:",
                  text: "Support in finding job opportunities and preparing for interview.",
                },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="group pres-card-rise rounded-2xl bg-white border border-slate-200/80 p-5 shadow-[0_8px_24px_-12px_rgba(16,22,47,0.14)] hover:shadow-[0_18px_36px_-14px_rgba(124,36,140,0.22)] hover:-translate-y-1 transition-all duration-300 flex flex-col gap-3"
                    style={{ animationDelay: `${120 + i * 80}ms` }}
                  >
                    <div className={`w-10 h-10 rounded-xl border ${item.tint} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-slate-600 font-medium">
                      <strong className="text-[#10162F] font-black block mb-0.5">{item.title}</strong>
                      {item.text}
                    </p>
                  </div>
                );
              })}

              {/* 7th Spotlight Strip */}
              <div
                className="sm:col-span-2 lg:col-span-3 pres-card-rise rounded-2xl bg-gradient-to-r from-[#F6F2FF] via-white to-[#FFF2F7] border border-purple-200/90 p-5 shadow-[0_10px_28px_-14px_rgba(124,36,140,0.2)] flex items-center gap-4"
                style={{ animationDelay: "620ms" }}
              >
                <div className="w-12 h-12 rounded-2xl jvm-gradient-bg text-white flex items-center justify-center shadow-md shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <p className="text-sm sm:text-base text-slate-700 font-medium">
                  <strong className="text-[#10162F] font-black">Alumni Network:</strong> Join a growing network of JVM Institute graduates for ongoing support and collaboration.
                </p>
              </div>
            </div>
          </div>
        );

      /* SLIDE 10 — Crisp Light-Theme Executive Pricing Cards (Fees Structure) */
      case 9:
        return (
          <div className="flex flex-col gap-7 relative z-10 w-full">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                JVM INSTITUTE
              </span>
              <AnimatedTitle
                text="Fees Structure:"
                highlightWords={["Structure:"]}
                className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Live classes */}
              <div
                className="group pres-card-rise rounded-3xl bg-white border-2 border-purple-200/80 overflow-hidden shadow-[0_18px_46px_-20px_rgba(30,43,136,0.26)] hover:shadow-[0_24px_56px_-18px_rgba(124,36,140,0.3)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
                style={{ animationDelay: "160ms" }}
              >
                <div className="h-2 w-full bg-gradient-to-r from-[#10162F] via-[#1E2B88] to-[#7C248C] pres-shimmer-bar" />
                <div className="p-7 sm:p-8 flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-[#1E2B88] text-xs font-black uppercase tracking-wider">
                      <IndianRupee className="w-3.5 h-3.5" /> Live classes:
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#1E2B88] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-[#10162F] to-[#7C248C] bg-clip-text text-transparent tabular-nums">
                      {isDeOnly ? "85,000/-" : "1,00,000/-"}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#F8F6FF] border border-purple-100 p-5">
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 font-medium">
                      and after placement, if your first salary is 90,000/- , you need to pay 90,000/-. If your salary is 80,000/- , you need to pay whatever you earn. If you don’t want to pay from your first salary, you need to pay 50,000/- on the first day after receiving the offer.
                    </p>
                  </div>
                </div>
              </div>

              {/* Recorded classes */}
              <div
                className="group pres-card-rise rounded-3xl bg-white border-2 border-pink-200/80 overflow-hidden shadow-[0_18px_46px_-20px_rgba(224,30,106,0.24)] hover:shadow-[0_24px_56px_-18px_rgba(224,30,106,0.3)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
                style={{ animationDelay: "300ms" }}
              >
                <div className="h-2 w-full bg-gradient-to-r from-[#7C248C] to-[#E01E6A] pres-shimmer-bar" />
                <div className="p-7 sm:p-8 flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-pink-50 border border-pink-200 text-[#E01E6A] text-xs font-black uppercase tracking-wider">
                      <IndianRupee className="w-3.5 h-3.5" /> Recorded classes:
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-pink-50 text-[#E01E6A] flex items-center justify-center">
                      <Play className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-[#7C248C] to-[#E01E6A] bg-clip-text text-transparent tabular-nums">
                      {isDeOnly ? "65,000/-" : "80,000/-"}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#FFF6F9] border border-pink-100 p-5">
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 font-medium">
                      and after placement, if your first salary is 90,000/- , you need to pay 90,000/-. If your salary is 80,000/- , you need to pay whatever you earn. If you don’t want to pay from your first salary, you need to pay 50,000/- on the first day after receiving the offer.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      /* SLIDE 11 — Executive Payment Conditions & Policy Cards */
      case 10:
      default:
        return (
          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#E01E6A] pres-fade-up block">
                PAYMENT CONDITIONS
              </span>
              <AnimatedTitle
                text="Fees Structure:"
                highlightWords={["Structure:"]}
                className="text-3xl sm:text-4xl font-black tracking-tight text-[#10162F] mt-1"
              />
            </div>

            {/* Hero Monthly Card */}
            <div
              className="pres-card-rise rounded-3xl bg-white border border-purple-200/90 overflow-hidden shadow-[0_14px_38px_-16px_rgba(124,36,140,0.22)]"
              style={{ animationDelay: "140ms" }}
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] pres-shimmer-bar" />
              <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-16 h-16 rounded-2xl jvm-gradient-bg text-white flex items-center justify-center shadow-lg shadow-purple-900/20 shrink-0 pres-pulse-soft">
                  <IndianRupee className="w-8 h-8" />
                </div>
                <p className="text-xl sm:text-2xl font-black tracking-tight text-[#10162F]">
                  Every month you have to pay 10,000/-.
                </p>
              </div>
            </div>

            {/* Two Policy Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              <div
                className="pres-slide-right rounded-3xl bg-gradient-to-br from-amber-50/90 to-white border border-amber-200/90 p-6 sm:p-7 shadow-[0_10px_28px_-14px_rgba(217,119,6,0.18)] flex flex-col gap-4"
                style={{ animationDelay: "280ms" }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-black uppercase tracking-[0.18em] text-amber-800">
                    Late Payment Policy
                  </span>
                </div>
                <p className="text-sm sm:text-[15px] font-medium text-slate-700 leading-relaxed">
                  If the candidate fails to pay the fee within 5 days of the due date, a fine of 100/- per day will be added to the total amount until the full fee or instalment is paid off. Delayed payments, including fines, must be cleared promptly to avoid further penalties or suspension of services.
                </p>
              </div>

              <div
                className="pres-slide-right rounded-3xl bg-gradient-to-br from-rose-50/90 to-white border border-rose-200/90 p-6 sm:p-7 shadow-[0_10px_28px_-14px_rgba(225,29,72,0.18)] flex flex-col gap-4"
                style={{ animationDelay: "400ms" }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-black uppercase tracking-[0.18em] text-rose-700">
                    Refund Policy
                  </span>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-rose-950 leading-relaxed my-auto">
                  Fees will not be refunded for classes if you leave midway of course.
                </p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-5">
      <style>{`
        @keyframes presKineticWord {
          0% { opacity: 0; transform: translateY(18px) scale(0.92); filter: blur(3px); }
          65% { opacity: 1; transform: translateY(-3px) scale(1.02); filter: blur(0); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes presCardRise {
          0% { opacity: 0; transform: translateY(26px) scale(0.96); }
          70% { opacity: 1; transform: translateY(-2px) scale(1.006); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes presSlideRight {
          0% { opacity: 0; transform: translateX(-22px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presFadeUp {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes presStageNext {
          0% { opacity: 0.25; transform: translateX(30px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presStagePrev {
          0% { opacity: 0.25; transform: translateX(-30px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presFloatNode {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes presPulseSoft {
          0%, 100% { transform: scale(1); opacity: 0.92; }
          50% { transform: scale(1.06); opacity: 1; }
        }
        @keyframes presDashFlow {
          to { stroke-dashoffset: -16; }
        }
        @keyframes presShimmerBar {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes presOrbDrift {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(18px, -14px) scale(1.08); }
        }
        .pres-kinetic-word {
          opacity: 0;
          animation: presKineticWord 0.58s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-card-rise {
          opacity: 0;
          animation: presCardRise 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-slide-right {
          opacity: 0;
          animation: presSlideRight 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-fade-up {
          opacity: 0;
          animation: presFadeUp 0.45s ease-out forwards;
        }
        .pres-stage-next {
          animation: presStageNext 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .pres-stage-prev {
          animation: presStagePrev 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .pres-float-node {
          animation: presFloatNode 3.6s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .pres-float-node-delay {
          animation: presFloatNode 4.2s ease-in-out 0.9s infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .pres-pulse-soft {
          animation: presPulseSoft 3s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .pres-dash-flow {
          animation: presDashFlow 2.2s linear infinite;
        }
        .pres-shimmer-bar {
          background-size: 200% 200%;
          animation: presShimmerBar 5s ease infinite;
        }
        .pres-orb-drift {
          animation: presOrbDrift 10s ease-in-out infinite;
        }
        .pres-dot-grid {
          background-image: radial-gradient(rgba(124, 36, 140, 0.11) 1px, transparent 1px);
          background-size: 24px 24px;
        }
      `}</style>

      {/* Top Header & Course Selector */}
      <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
            <Presentation className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
              Admin Counselling Deck
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Course Presentations
            </h1>
            <p className="text-xs text-slate-500">
              Select a course to present complete verbatim details with executive light-theme slides and smooth animations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setCurrentSlide(0);
              setAnimKey((k) => k + 1);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30 min-w-[240px]"
          >
            {!dbMatch && (
              <option value="de-with-genai-default">Data Engineering with Gen AI (Interactive Deck)</option>
            )}
            <option value={ALL_COURSES_FEES_ID}>
              All Courses Fees &amp; Payment Structure — (Interactive Deck)
            </option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}{" "}
                {isDeWithGenAiCourse(c.title) || isDataEngineeringOnlyCourse(c.title)
                  ? "— (Interactive Deck)"
                  : c.presentationPdfUrl
                  ? "— (PDF Available)"
                  : "— (PDF Pending)"}
              </option>
            ))}
          </select>

          {(hasInteractiveDeck || activePdfUrl) && (
            <>
              {activePdfUrl ? (
                <button
                  type="button"
                  onClick={() => setShowPdfModal(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 hover:border-purple-200 text-slate-700 hover:text-[#7C248C] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4" /> Open Original PDF
                </button>
              ) : (
                <span className="px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4" /> No PDF Uploaded
                </span>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-4 py-2.5 rounded-xl jvm-gradient-bg text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md shadow-purple-900/20 hover:opacity-95 transition cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" /> Present Fullscreen
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Deck Stage (Light Theme Executive Chrome) */}
      {hasInteractiveDeck ? (
        <div
          ref={deckRef}
          className={`flex flex-col bg-white rounded-3xl overflow-hidden shadow-[0_24px_60px_-22px_rgba(16,22,47,0.22)] border border-slate-200/90 ${
            isFullscreen ? "fixed inset-0 z-[200] rounded-none border-none h-screen w-screen" : ""
          }`}
        >
          {/* Sleek Light Top Bar */}
          <div className="px-5 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-4 shrink-0 relative">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-6 w-auto object-contain shrink-0" />
              <div className="h-5 w-px bg-slate-200 hidden sm:block" />
              <div className="truncate">
                <span className="text-xs font-black text-[#10162F] block truncate">
                  {isFeesDeck
                    ? "All Courses Fees & Payment Structure"
                    : selectedCourseObj?.title || "Data Engineering with Gen AI"}
                </span>
                <span className="text-[10px] text-[#7C248C] font-mono font-bold">
                  Slide {currentSlide + 1} of {activeTotalSlides} • {activeSlideLabels[currentSlide]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={replaySlide}
                title="Replay slide animation"
                className="p-2 rounded-xl bg-slate-100 hover:bg-purple-100 text-slate-600 hover:text-[#7C248C] transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              {activePdfUrl ? (
                <button
                  type="button"
                  onClick={() => setShowPdfModal(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-[#7C248C] text-[11px] font-bold border border-transparent hover:border-purple-200 transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> PDF View
                </button>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 text-slate-400 text-[11px] font-bold border border-slate-200/70">
                  <FileText className="w-3.5 h-3.5" /> No PDF Uploaded
                </span>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
                className="p-2 rounded-xl bg-slate-900 hover:bg-[#7C248C] text-white transition cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Razor-thin animated gradient progress line */}
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-slate-100">
              <div
                className="h-full bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Slide Canvas — Refined Light Mesh + Dot Grid Texture */}
          <div className="flex-1 overflow-y-auto bg-gradient-to-br from-[#F9F8FF] via-white to-[#FFF6FA] p-6 sm:p-10 relative min-h-[540px] flex flex-col">
            <div className="absolute inset-0 pres-dot-grid opacity-60 pointer-events-none" />
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-purple-200/35 blur-3xl pointer-events-none pres-orb-drift" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl pointer-events-none pres-orb-drift" style={{ animationDelay: "-4s" }} />

            <div
              key={`${currentSlide}-${animKey}`}
              className={`w-full max-w-6xl mx-auto my-auto ${
                direction === "next" ? "pres-stage-next" : "pres-stage-prev"
              }`}
            >
              {isFeesDeck ? renderFeesSlideContent() : renderSlideContent()}
            </div>

            {/* Verbatim PDF Footer on every slide */}
            <div className="w-full max-w-6xl mx-auto mt-auto pt-5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-semibold relative z-10">
              {isFeesDeck ? (
                <>
                  <span>Learn Today. Lead Tomorrow. Build Your Career with JVM.</span>
                  <span>+91 84462 84162 | infojvminstitute@gmail.com | www.jvminstitute.com</span>
                </>
              ) : (
                <>
                  <span>© 2026 JVM Institute Pvt Ltd. All rights reserved.</span>
                  <span className="inline-flex items-center gap-1.5 text-[#7C248C] font-bold">
                    <Globe className="w-3.5 h-3.5" /> Website: https://www.jvminstitute.com
                  </span>
                </>
              )}
              <span className="font-mono font-bold text-[#10162F]">
                {currentSlide + 1} / {activeTotalSlides}
              </span>
            </div>
          </div>

          {/* Clean Light Bottom Navigation Bar */}
          <div className="px-5 py-3.5 bg-white border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={prevSlide}
              disabled={currentSlide === 0}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-purple-50 hover:text-[#7C248C] disabled:opacity-40 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 border border-slate-200/80 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {Array.from({ length: activeTotalSlides }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  title={`${idx + 1}. ${activeSlideLabels[idx]}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === currentSlide
                      ? "w-9 bg-gradient-to-r from-[#1E2B88] via-[#7C248C] to-[#E01E6A] shadow-sm"
                      : "w-2.5 bg-slate-200 hover:bg-purple-300"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={nextSlide}
              disabled={currentSlide === activeTotalSlides - 1}
              className="px-4 py-2 rounded-xl jvm-gradient-bg disabled:opacity-40 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md shadow-purple-900/20 hover:opacity-95 transition cursor-pointer disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : activePdfUrl ? (
        <div
          ref={deckRef}
          className={`flex flex-col bg-white rounded-3xl overflow-hidden shadow-[0_24px_60px_-22px_rgba(16,22,47,0.22)] border border-slate-200/90 ${
            isFullscreen ? "fixed inset-0 z-[200] rounded-none border-none h-screen w-screen" : ""
          }`}
        >
          <div className="px-5 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-6 w-auto object-contain shrink-0" />
              <div className="h-5 w-px bg-slate-200 hidden sm:block" />
              <div className="truncate">
                <span className="text-xs font-black text-[#10162F] block truncate">
                  {selectedCourseObj?.title}
                </span>
                <span className="text-[10px] text-[#7C248C] font-mono font-bold">
                  Course Brochure / Presentation PDF
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
              className="p-2 rounded-xl bg-slate-900 hover:bg-[#7C248C] text-white transition cursor-pointer shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
          <iframe
            src={`${activePdfUrl}#toolbar=1&navpanes=0`}
            title={`${selectedCourseObj?.title} Presentation PDF`}
            className={`w-full bg-slate-100 ${isFullscreen ? "flex-1" : "h-[72vh]"}`}
          />
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-purple-50 text-[#7C248C] flex items-center justify-center mx-auto">
            <Play className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black text-slate-900">
            Presentation PDF not added yet for “{selectedCourseObj?.title}”
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Currently, the interactive animated presentation deck is ready for <strong>Data Engineering with Gen AI</strong>. Share the PDF for this course whenever you&apos;re ready and it can be added right here.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedId(dbMatch?.id || "de-with-genai-default");
              setCurrentSlide(0);
            }}
            className="px-5 py-2.5 rounded-xl jvm-gradient-bg text-white text-xs font-black shadow-md cursor-pointer"
          >
            Open Data Engineering with Gen AI Deck
          </button>
        </div>
      )}

      {/* Original PDF Viewer Modal (Supports Fullscreen!) */}
      {showPdfModal && activePdfUrl && (
        <div className="fixed inset-0 z-[220] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
          <div
            ref={pdfModalRef}
            className={`bg-white overflow-hidden shadow-2xl flex flex-col ${
              isPdfFullscreen ? "w-screen h-screen rounded-none" : "w-full max-w-5xl h-[90vh] rounded-3xl"
            }`}
          >
            <div className="px-5 py-3.5 bg-[#10162F] text-white flex items-center justify-between shrink-0 gap-3">
              <div className="flex items-center gap-2.5 truncate">
                <FileText className="w-4 h-4 text-pink-400 shrink-0" />
                <span className="font-extrabold text-sm truncate">
                  {isFeesDeck
                    ? "All Courses Fees & Payment Structure — Original PDF"
                    : `${selectedCourseObj?.title || "Course"} — Original Counselling PDF`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={togglePdfFullscreen}
                  title={isPdfFullscreen ? "Exit Fullscreen" : "Present Fullscreen"}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-[#E01E6A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isPdfFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {isPdfFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (document.fullscreenElement) await document.exitFullscreen?.();
                    setShowPdfModal(false);
                  }}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={`${activePdfUrl}#toolbar=1&navpanes=1`}
              title={isFeesDeck ? "All Courses Fees PDF" : `${selectedCourseObj?.title || "Course"} Presentation PDF`}
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
