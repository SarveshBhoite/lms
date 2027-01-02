import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import StudentCoursesClient from "./StudentCoursesClient";

export default async function StudentCoursesPage() {
  const session = await getSession();
  if (!session || (session.role !== "STUDENT" && session.role !== "ADMIN")) {
    redirect("/login");
  }

  const studentId = session.userId;

  // Auto-start UPCOMING batches whose startDate has arrived
  await prisma.batch.updateMany({
    where: { status: "UPCOMING", startDate: { lte: new Date() } },
    data: { status: "ONGOING" },
  });

  const [enrollments, courseProgresses, completedLessonProgress] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: studentId, status: { in: ["ACTIVE", "COMPLETED"] }, course: { status: "PUBLISHED" } },
      include: {
        course: {
          include: {
            trainer: { select: { name: true, email: true } },
            modules: {
              select: { id: true, lessons: { select: { id: true } } },
            },
          },
        },
        batch: { select: { id: true, name: true, mode: true, sourceCourseId: true } },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.courseProgress.findMany({
      where: { userId: studentId },
    }),
    prisma.lessonProgress.findMany({
      where: { userId: studentId, isCompleted: true },
      select: { lessonId: true },
    }),
  ]);

  const sourceCourseIds = Array.from(
    new Set(
      enrollments
        .filter((en) => en.batch?.mode === "RECORDED" && en.batch?.sourceCourseId)
        .map((en) => en.batch!.sourceCourseId!)
    )
  );
  const sourceCourses =
    sourceCourseIds.length > 0
      ? await prisma.course.findMany({
          where: { id: { in: sourceCourseIds } },
          select: {
            id: true,
            modules: { select: { id: true, lessons: { select: { id: true } } } },
          },
        })
      : [];
  const sourceLessonsMap = new Map<string, string[]>(
    sourceCourses.map((sc) => [
      sc.id,
      sc.modules.flatMap((m: any) => (m.lessons || []).map((l: any) => l.id)),
    ])
  );

  const completedLessonIdSet = new Set(completedLessonProgress.map((lp) => lp.lessonId));

  const serialized = enrollments.map((en) => {
    const cp = courseProgresses.find((p) => p.courseId === en.courseId);
    const sourceLessonIds =
      en.batch?.mode === "RECORDED" && en.batch?.sourceCourseId
        ? sourceLessonsMap.get(en.batch.sourceCourseId)
        : undefined;
    const allCourseLessonIds =
      sourceLessonIds && sourceLessonIds.length > 0
        ? sourceLessonIds
        : en.course.modules.flatMap((m: any) => (m.lessons || []).map((l: any) => l.id));
    const totalLessons = allCourseLessonIds.length;
    const liveCompletedCount = allCourseLessonIds.filter((id: string) => completedLessonIdSet.has(id)).length;
    const completedCount = Math.max(liveCompletedCount, cp ? cp.completedLessonsCount : 0);
    const progPct =
      totalLessons > 0
        ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
        : cp
        ? cp.progressPercent
        : 0;

    return {
      id: en.id,
      courseId: en.courseId,
      enrolledAt: en.enrolledAt.toISOString(),
      batch: en.batch,
      course: {
        id: en.course.id,
        title: en.course.title,
        description: en.course.description,
        level: en.course.level,
        durationHours: en.course.durationHours,
        trainer: en.course.trainer,
        totalLessons,
      },
      progressPercent: progPct,
      completedLessonsCount: completedCount,
    };
  });

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
      {/* Compact Header Banner (~10% vh) */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-purple-50/40 to-indigo-50/30 px-6 py-4 sm:px-8 sm:py-5 shadow-2xs flex items-center justify-between">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#7C248C] text-[10px] font-mono font-bold uppercase tracking-wider">
            <BookOpen className="w-3 h-3 text-[#7C248C]" /> Academic Programs
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            My Enrolled <span className="jvm-gradient-text">Courses</span>
          </h1>
          <p className="text-slate-500 text-xs font-medium">
            Access curriculum modules, video lessons, resources, quizzes, and live classes for your cohorts.
          </p>
        </div>
      </div>

      <StudentCoursesClient initialEnrollments={serialized} />
    </div>
  );
}

