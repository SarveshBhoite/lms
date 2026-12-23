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
} from "lucide-react";

interface CourseItem {
  id: string;
  title: string;
  level: string;
  status: string;
}

const TOTAL_SLIDES = 11;
const DE_GENAI_PDF_URL = "/presentations/de-with-genai-presentation.pdf";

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

/* Subtle animated network node illustration matching JVM PDF style */
function NetworkIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 160"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jvmLineGrad" x1="0" y1="0" x2="260" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C248C" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E01E6A" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <g stroke="url(#jvmLineGrad)" strokeWidth="1.5">
        <line x1="30" y1="40" x2="95" y2="25" className="pres-pulse-line" />
        <line x1="95" y1="25" x2="175" y2="55" className="pres-pulse-line" />
        <line x1="175" y1="55" x2="230" y2="30" className="pres-pulse-line" />
        <line x1="30" y1="40" x2="65" y2="115" className="pres-pulse-line" />
        <line x1="95" y1="25" x2="120" y2="105" className="pres-pulse-line" />
        <line x1="175" y1="55" x2="120" y2="105" className="pres-pulse-line" />
        <line x1="175" y1="55" x2="215" y2="125" className="pres-pulse-line" />
        <line x1="65" y1="115" x2="120" y2="105" className="pres-pulse-line" />
        <line x1="120" y1="105" x2="215" y2="125" className="pres-pulse-line" />
        <line x1="65" y1="115" x2="165" y2="145" className="pres-pulse-line" />
        <line x1="120" y1="105" x2="165" y2="145" className="pres-pulse-line" />
      </g>
      <circle cx="30" cy="40" r="6" fill="#7C248C" className="pres-float-node" />
      <circle cx="95" cy="25" r="8" fill="#1E2B88" className="pres-float-node-delay" />
      <circle cx="175" cy="55" r="10" fill="#E01E6A" className="pres-float-node" />
      <circle cx="230" cy="30" r="5" fill="#7C248C" className="pres-float-node-delay" />
      <circle cx="65" cy="115" r="7" fill="#E01E6A" className="pres-float-node-delay" />
      <circle cx="120" cy="105" r="9" fill="#7C248C" className="pres-float-node" />
      <circle cx="215" cy="125" r="7" fill="#1E2B88" className="pres-float-node-delay" />
      <circle cx="165" cy="145" r="5" fill="#E01E6A" className="pres-float-node" />
    </svg>
  );
}

/* Word-by-word bouncing title component */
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
            className={`inline-block mr-[0.28em] pres-bounce-word ${
              isHighlighted
                ? "bg-gradient-to-r from-[#7C248C] to-[#E01E6A] bg-clip-text text-transparent"
                : ""
            }`}
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            {word}
          </span>
        );
      })}
    </h2>
  );
}

export default function AdminPresentationsClient({ courses }: { courses: CourseItem[] }) {
  // Always ensure Data Engineering with Gen AI presentation is selectable
  const dbMatch = courses.find((c) => isDeWithGenAiCourse(c.title));
  const [selectedId, setSelectedId] = useState<string>(dbMatch?.id || "de-with-genai-default");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const deckRef = useRef<HTMLDivElement>(null);

  const selectedCourseObj =
    selectedId === "de-with-genai-default"
      ? { id: "de-with-genai-default", title: "Data Engineering with Gen AI", level: "ADVANCED", status: "PUBLISHED" }
      : courses.find((c) => c.id === selectedId) || null;

  const hasInteractiveDeck =
    selectedId === "de-with-genai-default" ||
    (selectedCourseObj ? isDeWithGenAiCourse(selectedCourseObj.title) : false);

  const goToSlide = useCallback(
    (index: number) => {
      if (index < 0 || index >= TOTAL_SLIDES || index === currentSlide) return;
      setDirection(index > currentSlide ? "next" : "prev");
      setCurrentSlide(index);
      setAnimKey((k) => k + 1);
    },
    [currentSlide]
  );

  const nextSlide = useCallback(() => {
    if (currentSlide < TOTAL_SLIDES - 1) goToSlide(currentSlide + 1);
  }, [currentSlide, goToSlide]);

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

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!hasInteractiveDeck || showPdfModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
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

  const renderSlideContent = () => {
    switch (currentSlide) {
      case 0:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div className="flex items-start justify-between gap-6">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-[#7C248C] text-[11px] font-black uppercase tracking-wider mb-3 pres-fade-up">
                  <Sparkles className="w-3.5 h-3.5" /> Counselling Presentation
                </div>
                <AnimatedTitle
                  text="Welcome to JVM Institute, where we specialize in Data Engineering with Gen AI!"
                  highlightWords={["JVM", "Institute,", "Data", "Engineering", "Gen", "AI!"]}
                  className="text-2xl sm:text-3xl lg:text-[2.1rem] font-black leading-tight text-[#10162F]"
                />
                <p
                  className="mt-3 inline-block px-3.5 py-1 rounded-xl bg-gradient-to-r from-[#1E2B88] to-[#7C248C] text-white text-sm font-extrabold tracking-wide shadow-sm pres-fade-up"
                  style={{ animationDelay: "380ms" }}
                >
                  Our Uniqueness:
                </p>
              </div>
              <NetworkIllustration className="hidden lg:block w-52 h-32 shrink-0 opacity-90" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 items-stretch">
              {[
                {
                  num: "1",
                  title: "Small & Focused Batches",
                  icon: Users,
                  accent: "from-[#1E2B88] to-[#7C248C]",
                  bullets: [
                    "Recorder Batch: Minimum 1 and maximum 5 students per batch.",
                    "Live Batch: Minimum 5 and maximum 15 students per batch.",
                    "Small batches ensure better interaction, doubt-solving, and personalized attention.",
                  ],
                },
                {
                  num: "2",
                  title: "Industry-Experienced Trainers",
                  icon: Briefcase,
                  accent: "from-[#7C248C] to-[#E01E6A]",
                  bullets: [
                    "Our trainers are working Data Engineering and technology professionals with strong industry and real-world project experience.",
                    "They bring practical knowledge, current industry practices, and real project scenarios into the training.",
                  ],
                },
                {
                  num: "3",
                  title: "Basic to advanced Learning",
                  icon: Layers,
                  accent: "from-[#E01E6A] to-[#7C248C]",
                  bullets: [
                    "Structured learning from fundamentals to advanced Data Engineering and Generative AI concepts.",
                    "Students develop strong fundamentals before moving toward advanced tools, technologies, and real-world applications.",
                  ],
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.num}
                    className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                    style={{ animationDelay: `${260 + i * 140}ms` }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.accent} text-white font-black text-base flex items-center justify-center shadow-md`}>
                        {card.num}
                      </div>
                      <Icon className="w-5 h-5 text-[#7C248C]/70" />
                    </div>
                    <h3 className="text-base font-black text-[#10162F] mb-2.5">{card.title}</h3>
                    <ul className="space-y-2 text-[13px] leading-relaxed text-slate-700 font-medium">
                      {card.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#E01E6A] shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 1:
        return (
          <div className="h-full flex flex-col justify-between gap-5 relative z-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-[#E01E6A] text-[11px] font-black uppercase tracking-wider mb-2 pres-fade-up">
                JVM Institute
              </span>
              <AnimatedTitle
                text="Our Uniqueness:"
                highlightWords={["Uniqueness:"]}
                className="text-2xl sm:text-3xl font-black text-[#10162F]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 flex-1 items-stretch">
              {[
                {
                  num: "4",
                  title: "Practical & Project-Based Learning",
                  icon: Code2,
                  accent: "from-[#1E2B88] to-[#7C248C]",
                  bullets: [
                    "Learning is supported with practical assignments, mock exams, hands-on exercises, and real-world projects.",
                    "Students get opportunities to apply Data Engineering, Cloud, and GenAI concepts in practical scenarios.",
                  ],
                },
                {
                  num: "5",
                  title: "Data Engineering + GenAI Integration",
                  icon: Brain,
                  accent: "from-[#7C248C] to-[#E01E6A]",
                  bullets: [
                    "Learn modern Data Engineering along with Generative AI concepts and their practical applications in data-related workflows.",
                    "Understand how GenAI can be used for SQL, Python, data analysis, automation, documentation, RAG, and AI-powered data applications.",
                  ],
                },
                {
                  num: "6",
                  title: "Personalized Learning & Mentoring",
                  icon: HeartHandshake,
                  accent: "from-[#E01E6A] to-[#7C248C]",
                  bullets: [
                    "Regular progress tracking, doubt-solving, one-on-one mentoring, and personalized guidance.",
                    "Continuous support helps students identify and improve their weak areas.",
                  ],
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.num}
                    className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                    style={{ animationDelay: `${160 + i * 150}ms` }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.accent} text-white font-black text-lg flex items-center justify-center shadow-md`}>
                        {card.num}
                      </div>
                      <Icon className="w-6 h-6 text-[#7C248C]/70" />
                    </div>
                    <h3 className="text-lg font-black text-[#10162F] mb-3">{card.title}</h3>
                    <ul className="space-y-3 text-sm leading-relaxed text-slate-700 font-medium">
                      {card.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E01E6A] shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="h-full flex flex-col justify-between gap-5 relative z-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-[#7C248C] text-[11px] font-black uppercase tracking-wider mb-2 pres-fade-up">
                JVM Institute
              </span>
              <AnimatedTitle
                text="Our Uniqueness:"
                highlightWords={["Uniqueness:"]}
                className="text-2xl sm:text-3xl font-black text-[#10162F]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 flex-1 items-stretch">
              {[
                {
                  num: "7",
                  title: "Mocks schedule",
                  icon: CalendarCheck,
                  accent: "from-[#1E2B88] to-[#7C248C]",
                  bullets: [
                    "Weekly surprise mocks on the ongoing to module.",
                    "Every month interview level mocks on each module is conducted.",
                  ],
                },
                {
                  num: "8",
                  title: "Interview & Career-Focused Training",
                  icon: Target,
                  accent: "from-[#7C248C] to-[#E01E6A]",
                  bullets: [
                    "Training is designed with industry requirements and interview expectations in mind.",
                    "Includes mock interviews, interview preparation, communication guidance, resume building, and professional profile development.",
                  ],
                },
                {
                  num: "9",
                  title: "Use cases",
                  icon: FolderGit2,
                  accent: "from-[#E01E6A] to-[#7C248C]",
                  bullets: [
                    "JVM Institute will cover real-time use cases across all modules of Data Engineering with GenAI, based on real-world projects, industry practices, and practical scenarios that you are likely to encounter when you join a company as a Data Engineer.",
                  ],
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.num}
                    className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                    style={{ animationDelay: `${160 + i * 150}ms` }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.accent} text-white font-black text-lg flex items-center justify-center shadow-md`}>
                        {card.num}
                      </div>
                      <Icon className="w-6 h-6 text-[#7C248C]/70" />
                    </div>
                    <h3 className="text-lg font-black text-[#10162F] mb-3">{card.title}</h3>
                    <ul className="space-y-3 text-sm leading-relaxed text-slate-700 font-medium">
                      {card.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E01E6A] shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                JVM INSTITUTE
              </span>
              <AnimatedTitle
                text="Course Details:"
                highlightWords={["Details:"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
              <p className="text-base font-extrabold text-[#7C248C] mt-1 pres-fade-up" style={{ animationDelay: "180ms" }}>
                Classroom Rules to follow:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 flex-1 content-center">
              {[
                { num: "1.", label: "Daily Attendance:", text: "Attendance in class is mandatory." },
                { num: "2.", label: "Leave Policy:", text: "Notify us in advance if you need to take leave." },
                {
                  num: "3.",
                  label: "Daily Homework:",
                  text: "Complete and submit 10 homework questions daily in your respective group by 10 PM.",
                },
                {
                  num: "4.",
                  label: "Progress Graph:",
                  text: "After every mock exam, you will receive a progress graph via email.",
                },
                {
                  num: "5.",
                  label: "Group Discussion:",
                  text: "Participate in weekly group discussion sessions.",
                },
              ].map((rule, i) => (
                <div
                  key={rule.num}
                  className="pres-slide-row flex items-center gap-4 rounded-2xl bg-[#F8F5FF] border border-purple-200/80 px-5 py-3.5 shadow-xs hover:border-[#7C248C]/50 transition"
                  style={{ animationDelay: `${200 + i * 110}ms` }}
                >
                  <div className="w-10 h-10 rounded-xl jvm-gradient-bg text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                    {rule.num}
                  </div>
                  <p className="text-sm sm:text-base text-slate-800 font-medium">
                    <strong className="text-[#10162F] font-black">{rule.label}</strong> {rule.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <AnimatedTitle
                text="Module Covered:"
                highlightWords={["Covered:"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 items-stretch">
              {[
                {
                  num: "1",
                  name: "SQL",
                  duration: "30 days",
                  method: "1 Video daily with 10 daily questions",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#1E2B88] to-[#4B39A8]",
                },
                {
                  num: "2",
                  name: "Python",
                  duration: "30 days",
                  method: "1 video daily with 10 daily questions + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#4B39A8] to-[#7C248C]",
                },
                {
                  num: "3",
                  name: "Big Data (Hadoop, Hive, Sqoop)",
                  duration: "20 days",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#7C248C] to-[#B1207B]",
                },
                {
                  num: "4",
                  name: "PySpark",
                  duration: "20 days",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#B1207B] to-[#E01E6A]",
                },
              ].map((m, i) => (
                <div
                  key={m.num}
                  className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-5 shadow-sm flex flex-col justify-between"
                  style={{ animationDelay: `${160 + i * 120}ms` }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${m.color} text-white font-black text-base flex items-center justify-center shrink-0 shadow-md`}>
                      {m.num}
                    </div>
                    <h3 className="text-lg font-black text-[#10162F]">{m.name}</h3>
                  </div>
                  <div className="space-y-2 text-[13px] sm:text-sm text-slate-700 font-medium">
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">Duration:</strong> {m.duration}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">Learning Method:</strong> {m.method}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">{m.gapLabel}</strong> {m.gap}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <AnimatedTitle
                text="Module Covered:"
                highlightWords={["Covered:"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 flex-1 items-stretch">
              {[
                {
                  num: "5",
                  name: "Cloud Technology (A)",
                  duration: "20 days for Azure",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2extra",
                  gapLabel: "Gap:",
                  gap: "2 days before mock exam",
                  color: "from-[#1E2B88] to-[#7C248C]",
                },
                {
                  num: "6",
                  name: "Cloud Technology (B)",
                  duration: "30 days for GCP",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2 extra",
                  gapLabel: "Gaps:",
                  gap: "2 days before mock exam",
                  color: "from-[#7C248C] to-[#E01E6A]",
                },
                {
                  num: "7",
                  name: "Generative AI (Gen AI)",
                  duration: "20 days",
                  method: "1 video daily with 10 daily questions + 2 extra + 2 extra + 2 extra + 2 extra",
                  gapLabel: "Gaps:",
                  gap: "2 days before mock exam",
                  color: "from-[#E01E6A] to-[#7C248C]",
                },
              ].map((m, i) => (
                <div
                  key={m.num}
                  className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-6 shadow-sm flex flex-col justify-between"
                  style={{ animationDelay: `${160 + i * 140}ms` }}
                >
                  <div>
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${m.color} text-white font-black text-lg flex items-center justify-center shadow-md mb-4`}>
                      {m.num}
                    </div>
                    <h3 className="text-xl font-black text-[#10162F] mb-4">{m.name}</h3>
                  </div>
                  <div className="space-y-3 text-sm text-slate-700 font-medium">
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">Duration:</strong> {m.duration}</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#7C248C] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">Learning Method:</strong> {m.method}</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#E01E6A] shrink-0 mt-0.5" />
                      <span><strong className="text-[#10162F]">{m.gapLabel}</strong> {m.gap}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 6:
        return (
          <div className="h-full flex flex-col justify-between gap-6 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <AnimatedTitle
                text="Projects & Final Mock"
                highlightWords={["Projects", "Final", "Mock"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 items-center">
              <div
                className="pres-card-pop rounded-3xl bg-gradient-to-br from-[#F8F5FF] to-purple-50/70 border border-purple-200 p-7 shadow-md h-full flex flex-col justify-center"
                style={{ animationDelay: "180ms" }}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1E2B88] to-[#7C248C] text-white flex items-center justify-center mb-4 shadow-md">
                  <FolderGit2 className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-[#10162F] mb-5">Projects:</h3>
                <div className="space-y-4 text-base text-slate-700 font-medium">
                  <div className="p-3.5 rounded-2xl bg-white border border-purple-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7C248C] block">Duration</span>
                    <span className="text-lg font-extrabold text-[#10162F]">15 days</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-purple-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7C248C] block">Projects</span>
                    <span className="text-lg font-extrabold text-[#10162F]">AWS/Azure and GCP/Snowflake</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-purple-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7C248C] block">No. of Projects</span>
                    <span className="text-2xl font-black text-[#E01E6A]">2</span>
                  </div>
                </div>
              </div>

              <div
                className="pres-card-pop rounded-3xl bg-gradient-to-br from-[#FFF5F9] to-pink-50/70 border border-pink-200 p-7 shadow-md h-full flex flex-col justify-center"
                style={{ animationDelay: "320ms" }}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7C248C] to-[#E01E6A] text-white flex items-center justify-center mb-4 shadow-md">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-[#10162F] mb-5">Final Mock:</h3>
                <div className="space-y-4 text-base text-slate-700 font-medium">
                  <div className="p-3.5 rounded-2xl bg-white border border-pink-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#E01E6A] block">Covering</span>
                    <span className="text-lg font-extrabold text-[#10162F]">Mock exams covering all subjects and projects</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-pink-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#E01E6A] block">Duration</span>
                    <span className="text-lg font-extrabold text-[#10162F]">10 days after projects</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-pink-100">
                    <span className="text-xs font-black uppercase tracking-wider text-[#E01E6A] block">No. of Mocks</span>
                    <span className="text-2xl font-black text-[#7C248C]">5 to 6 mocks</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 7:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                COURSE DETAILS
              </span>
              <AnimatedTitle
                text="Career Preparation"
                highlightWords={["Preparation"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
              <p className="text-base font-extrabold text-[#7C248C] mt-1 pres-fade-up" style={{ animationDelay: "160ms" }}>
                Final Steps:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                { step: "1", text: "Resume building" },
                { step: "2", text: "Naukri profile building" },
                { step: "3", text: "LinkedIn profile building" },
                {
                  step: "4",
                  text: "Interview preparation, including communication skills and interview etiquette guidance",
                },
              ].map((s, i) => (
                <div
                  key={s.step}
                  className="pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-4 shadow-xs"
                  style={{ animationDelay: `${180 + i * 100}ms` }}
                >
                  <div className="w-8 h-8 rounded-lg jvm-gradient-bg text-white font-black text-xs flex items-center justify-center mb-2.5 shadow-sm">
                    {s.step}
                  </div>
                  <p className="text-sm font-bold text-[#10162F] leading-snug">{s.text}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 items-stretch">
              <div
                className="pres-card-pop rounded-2xl bg-gradient-to-br from-[#10162F] to-[#1E2B88] text-white p-6 shadow-md flex flex-col justify-center"
                style={{ animationDelay: "460ms" }}
              >
                <h3 className="text-lg font-black mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-pink-300" /> Interview Support:
                </h3>
                <ul className="space-y-2.5 text-sm text-purple-100 font-medium">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                    <span>Daily updates required for call schedules</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                    <span>Online and offline support provided</span>
                  </li>
                </ul>
              </div>

              <div
                className="pres-card-pop rounded-2xl bg-gradient-to-br from-[#7C248C] to-[#E01E6A] text-white p-6 shadow-md flex flex-col justify-center"
                style={{ animationDelay: "580ms" }}
              >
                <h3 className="text-lg font-black mb-3 flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-purple-100" /> Client Interaction &amp; Support:
                </h3>
                <ul className="space-y-2.5 text-sm text-pink-50 font-medium">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
                    <span>
                      <strong>Personalized Progress Report:</strong> Receive detailed feedback on your progress &amp; areas for improvement regularly.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
                    <span>
                      <strong>One-on-One Mentoring:</strong> Scheduled sessions with instructors for personalize guidance.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        );

      case 8:
        return (
          <div className="h-full flex flex-col justify-between gap-4 relative z-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                  JVM INSTITUTE
                </span>
                <AnimatedTitle
                  text="Student Support & Career Assistance"
                  highlightWords={["Support", "Career", "Assistance"]}
                  className="text-2xl sm:text-3xl font-black text-[#10162F] mt-1"
                />
              </div>
              <NetworkIllustration className="hidden lg:block w-44 h-28 shrink-0 opacity-85" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 flex-1 content-center">
              {[
                { title: "Career Path Guidance:", text: "Assistance in choosing the right career path in Data Engineering." },
                { title: "Networking Opportunities:", text: "Connect with industry professionals through workshops and seminars." },
                { title: "24/7 Online Forum:", text: "Access to a dedicated forum for discussion and problem-solving." },
                { title: "Interview Preparation Workshops:", text: "Practical sessions on interview techniques and mock interviews." },
                { title: "Lifetime Access to Course Materials:", text: "Access course videos, notes, and updates even after course completion." },
                { title: "100% Job Placement Assistance:", text: "Support in finding job opportunities and preparing for interview." },
                {
                  title: "Alumni Network:",
                  text: "Join a growing network of JVM Institute graduates for ongoing support and collaboration.",
                  wide: true,
                },
              ].map((item, i) => (
                <div
                  key={item.title}
                  className={`pres-card-pop rounded-2xl bg-[#F8F5FF] border border-purple-200/80 p-4 shadow-xs flex items-start gap-3 ${
                    item.wide ? "sm:col-span-2 lg:col-span-3" : ""
                  }`}
                  style={{ animationDelay: `${140 + i * 85}ms` }}
                >
                  <div className="w-7 h-7 rounded-lg jvm-gradient-bg text-white flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <p className="text-[13px] sm:text-sm text-slate-700 font-medium leading-relaxed">
                    <strong className="text-[#10162F] font-black">{item.title}</strong> {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 9:
        return (
          <div className="h-full flex flex-col justify-between gap-6 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                JVM INSTITUTE
              </span>
              <AnimatedTitle
                text="Fees Structure:"
                highlightWords={["Structure:"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 items-center">
              <div
                className="pres-card-pop rounded-3xl bg-gradient-to-br from-[#10162F] via-[#1E2B88] to-[#7C248C] text-white p-7 shadow-xl flex flex-col justify-between h-full"
                style={{ animationDelay: "180ms" }}
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-pink-200 text-xs font-black uppercase tracking-wider mb-3">
                    <IndianRupee className="w-3.5 h-3.5" /> Live classes:
                  </span>
                  <div className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-4">
                    1,00,000/-
                  </div>
                </div>
                <p className="text-sm sm:text-base leading-relaxed text-purple-100 font-medium">
                  and after placement, if your first salary is 90,000/- , you need to pay 90,000/-. If your salary is 80,000/- , you need to pay whatever you earn. If you don’t want to pay from your first salary, you need to pay 50,000/- on the first day after receiving the offer.
                </p>
              </div>

              <div
                className="pres-card-pop rounded-3xl bg-gradient-to-br from-[#7C248C] to-[#E01E6A] text-white p-7 shadow-xl flex flex-col justify-between h-full"
                style={{ animationDelay: "320ms" }}
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-purple-100 text-xs font-black uppercase tracking-wider mb-3">
                    <IndianRupee className="w-3.5 h-3.5" /> Recorded classes:
                  </span>
                  <div className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-4">
                    80,000/-
                  </div>
                </div>
                <p className="text-sm sm:text-base leading-relaxed text-pink-50 font-medium">
                  and after placement, if your first salary is 90,000/- , you need to pay 90,000/-. If your salary is 80,000/- , you need to pay whatever you earn. If you don’t want to pay from your first salary, you need to pay 50,000/- on the first day after receiving the offer.
                </p>
              </div>
            </div>
          </div>
        );

      case 10:
      default:
        return (
          <div className="h-full flex flex-col justify-between gap-6 relative z-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#E01E6A] pres-fade-up block">
                PAYMENT CONDITIONS
              </span>
              <AnimatedTitle
                text="Fees Structure:"
                highlightWords={["Structure:"]}
                className="text-3xl sm:text-4xl font-black text-[#10162F] mt-1"
              />
            </div>

            <div className="space-y-4 flex-1 flex flex-col justify-center">
              <div
                className="pres-slide-row rounded-2xl bg-[#F8F5FF] border-l-4 border-[#7C248C] p-6 shadow-sm flex items-start gap-4"
                style={{ animationDelay: "180ms" }}
              >
                <div className="w-11 h-11 rounded-xl bg-purple-100 text-[#7C248C] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <p className="text-lg sm:text-xl font-extrabold text-[#10162F] self-center">
                  Every month you have to pay 10,000/-.
                </p>
              </div>

              <div
                className="pres-slide-row rounded-2xl bg-amber-50/80 border-l-4 border-amber-500 p-6 shadow-sm flex items-start gap-4"
                style={{ animationDelay: "340ms" }}
              >
                <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-800 leading-relaxed">
                  If the candidate fails to pay the fee within 5 days of the due date, a fine of 100/- per day will be added to the total amount until the full fee or instalment is paid off. Delayed payments, including fines, must be cleared promptly to avoid further penalties or suspension of services.
                </p>
              </div>

              <div
                className="pres-slide-row rounded-2xl bg-rose-50/90 border-l-4 border-rose-500 p-6 shadow-sm flex items-start gap-4"
                style={{ animationDelay: "500ms" }}
              >
                <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <p className="text-base sm:text-lg font-extrabold text-rose-900 self-center">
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
        @keyframes presBounceWord {
          0% { opacity: 0; transform: translateY(16px) scale(0.92); }
          60% { opacity: 1; transform: translateY(-4px) scale(1.03); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes presCardPop {
          0% { opacity: 0; transform: translateY(22px) scale(0.95); }
          70% { opacity: 1; transform: translateY(-3px) scale(1.01); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes presSlideRow {
          0% { opacity: 0; transform: translateX(-24px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presFadeUp {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes presSlideInNext {
          0% { opacity: 0.2; transform: translateX(28px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presSlideInPrev {
          0% { opacity: 0.2; transform: translateX(-28px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes presFloatNode {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        .pres-bounce-word {
          opacity: 0;
          animation: presBounceWord 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-card-pop {
          opacity: 0;
          animation: presCardPop 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-slide-row {
          opacity: 0;
          animation: presSlideRow 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pres-fade-up {
          opacity: 0;
          animation: presFadeUp 0.45s ease-out forwards;
        }
        .pres-stage-next {
          animation: presSlideInNext 0.38s ease-out;
        }
        .pres-stage-prev {
          animation: presSlideInPrev 0.38s ease-out;
        }
        .pres-float-node {
          animation: presFloatNode 3.6s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .pres-float-node-delay {
          animation: presFloatNode 4.2s ease-in-out 0.8s infinite;
          transform-box: fill-box;
          transform-origin: center;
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
              Select a course to present complete verbatim details with interactive slide animations.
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
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} {isDeWithGenAiCourse(c.title) ? "— (Interactive Deck)" : "— (PDF Pending)"}
              </option>
            ))}
          </select>

          {hasInteractiveDeck && (
            <>
              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 hover:border-purple-200 text-slate-700 hover:text-[#7C248C] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <FileText className="w-4 h-4" /> Open Original PDF
              </button>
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

      {/* Main Deck Stage */}
      {hasInteractiveDeck ? (
        <div
          ref={deckRef}
          className={`flex flex-col bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 ${
            isFullscreen ? "fixed inset-0 z-[200] rounded-none border-none h-screen w-screen" : ""
          }`}
        >
          {/* Top Mini Bar inside deck */}
          <div className="px-5 py-3 bg-[#10162F] border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="bg-white rounded-lg px-2 py-1 shrink-0">
                <img src="/jvm_logo-bg.png" alt="JVM Institute" className="h-5 w-auto object-contain" />
              </div>
              <div className="truncate">
                <span className="text-xs font-extrabold text-white block truncate">
                  {selectedCourseObj?.title || "Data Engineering with Gen AI"}
                </span>
                <span className="text-[10px] text-purple-300 font-mono">
                  Slide {currentSlide + 1} of {TOTAL_SLIDES} • {SLIDE_LABELS[currentSlide]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={replaySlide}
                title="Replay slide animation"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> PDF View
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
                className="p-2 rounded-xl bg-white/10 hover:bg-[#E01E6A] text-white transition cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Slide Canvas */}
          <div className="flex-1 overflow-y-auto bg-gradient-to-br from-[#FBF9FF] via-white to-[#FFF7FA] p-6 sm:p-10 relative min-h-[520px] flex flex-col justify-between">
            {/* Ambient subtle corner glows */}
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-purple-200/30 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-pink-200/25 blur-3xl pointer-events-none" />

            <div
              key={`${currentSlide}-${animKey}`}
              className={`flex-1 flex flex-col justify-center ${
                direction === "next" ? "pres-stage-next" : "pres-stage-prev"
              }`}
            >
              {renderSlideContent()}
            </div>

            {/* Verbatim PDF Footer on every slide */}
            <div className="mt-6 pt-3 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-medium relative z-10">
              <span>© 2026 JVM Institute Pvt Ltd. All rights reserved.</span>
              <span className="inline-flex items-center gap-1.5 text-[#7C248C] font-semibold">
                <Globe className="w-3.5 h-3.5" /> Website: https://www.jvminstitute.com
              </span>
              <span className="font-mono font-bold text-[#10162F]">
                {currentSlide + 1} / {TOTAL_SLIDES}
              </span>
            </div>
          </div>

          {/* Bottom Controls Bar */}
          <div className="px-5 py-3.5 bg-[#10162F] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={prevSlide}
              disabled={currentSlide === 0}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  title={`${idx + 1}. ${SLIDE_LABELS[idx]}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === currentSlide
                      ? "w-8 bg-gradient-to-r from-[#7C248C] to-[#E01E6A]"
                      : "w-2.5 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={nextSlide}
              disabled={currentSlide === TOTAL_SLIDES - 1}
              className="px-4 py-2 rounded-xl jvm-gradient-bg disabled:opacity-35 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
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

      {/* Original PDF Viewer Modal */}
      {showPdfModal && (
        <div className="fixed inset-0 z-[220] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-5 py-3.5 bg-[#10162F] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-pink-400" />
                <span className="font-extrabold text-sm">
                  Data Engineering with Gen AI — Original Counselling PDF
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              src={`${DE_GENAI_PDF_URL}#toolbar=1&navpanes=1`}
              title="Data Engineering with Gen AI Presentation PDF"
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
