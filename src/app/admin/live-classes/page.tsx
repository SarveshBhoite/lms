import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { applyRecurringOccurrence } from "@/lib/recurringClass";
import { Video, Calendar, Users, Clock, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminLiveClassesPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  const classes = await prisma.liveClass.findMany({
    include: {
      batch: { select: { name: true, mode: true } },
      course: { select: { title: true } },
      trainer: { select: { name: true, email: true } },
    },
    orderBy: { scheduledDate: "desc" },
    take: 150,
  });

  const formatDate = (d: Date) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const formatTime = (d: Date) =>
    new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-r from-white via-pink-50/40 to-purple-50/30 px-6 py-6 sm:px-8 sm:py-7 shadow-xs flex items-center gap-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl jvm-gradient-bg flex items-center justify-center text-white shadow-md shadow-purple-900/20 shrink-0">
          <Video className="w-6 h-6" />
        </div>
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
            System-Wide Schedule
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
            All Live Classes &amp; Meetings
          </h1>
          <p className="text-xs text-slate-500">
            View every lecture live class, orientation, GD, common mock, PD, and individual meeting across all batches and trainers.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        {classes.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No live classes or meetings scheduled yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Session</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Batch &amp; Course</th>
                  <th className="py-3.5 px-4">Trainer</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Join</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.map((rawLc) => {
                  const lc = applyRecurringOccurrence(rawLc as any) as typeof rawLc;
                  return (
                  <tr key={lc.id} className="hover:bg-purple-50/30 transition">
                    <td className="py-3.5 px-4 font-extrabold text-slate-900">
                      <div>{lc.title}</div>
                      {rawLc.isRecurring && rawLc.isRecurringActive !== false && (
                        <span className="inline-flex items-center px-2 py-0.5 mt-0.5 rounded-full bg-purple-50 text-[#7C248C] border border-purple-200 text-[9px] font-bold">
                          ↻ Daily Recurring
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-[#7C248C] text-[10px] font-bold">
                        {lc.sessionType.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 inline-flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-400" /> {lc.batch?.name || "Batch"}
                      </div>
                      <div className="text-[11px] text-slate-500">{lc.course?.title || "—"}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-semibold">{lc.trainer?.name || "—"}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                      <div className="font-semibold inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> {formatDate(lc.scheduledDate)}
                      </div>
                      <div className="text-[11px] inline-flex items-center gap-1 ml-2">
                        <Clock className="w-3 h-3 text-slate-400" /> {formatTime(lc.startTime)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          lc.status === "LIVE"
                            ? "bg-rose-100 text-rose-700"
                            : lc.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {lc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {lc.status === "COMPLETED" ? (
                        <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-bold">
                          Ended
                        </span>
                      ) : lc.status === "CANCELLED" ? (
                        <span className="px-3 py-1 rounded-xl bg-rose-50 text-rose-600 text-[11px] font-bold">
                          Cancelled
                        </span>
                      ) : lc.meetUrl ? (
                        <a
                          href={lc.meetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl jvm-gradient-bg text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Join
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
