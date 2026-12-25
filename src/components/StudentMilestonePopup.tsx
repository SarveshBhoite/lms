"use client";

import { useState } from "react";
import { CalendarClock, X, Sparkles } from "lucide-react";

interface UpcomingAlert {
  batchName: string;
  label: string;
  dueDate: string;
  daysFromNow: number;
  statusLabel: string;
  type: string;
}

export default function StudentMilestonePopup({ alerts }: { alerts: UpcomingAlert[] }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !alerts || alerts.length === 0) return null;

  const primary = alerts[0];
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mb-6 rounded-3xl border border-purple-200/90 bg-gradient-to-r from-[#F8F5FF] via-white to-[#FFF4F8] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-2xl jvm-gradient-bg text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-900/20">
          <CalendarClock className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-[#E01E6A]" /> Upcoming Milestone • {primary.statusLabel}
          </div>
          <h3 className="text-sm font-black text-slate-900">
            {primary.label}
          </h3>
          <p className="text-slate-600 font-medium">
            Estimated around <strong>{formatDate(primary.dueDate)}</strong> for your batch{" "}
            <strong>{primary.batchName}</strong>. You will receive the exact meeting link and email once it is scheduled.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="self-end sm:self-center p-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-500 hover:text-rose-600 transition cursor-pointer shrink-0"
        title="Dismiss alert"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
