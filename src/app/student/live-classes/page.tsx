import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import StudentLiveClassesClient from "./StudentLiveClassesClient";

export default async function StudentLiveClassesPage() {
  const session = await getSession();
  if (!session || (session.role !== "STUDENT" && session.role !== "ADMIN")) {
    redirect("/login");
  }

  const studentId = session.userId;

  // Find all batches & enrollment modes for the student
  const [batchStudents, enrollments] = await Promise.all([
    prisma.batchStudent.findMany({
      where: { userId: studentId },
      select: { batchId: true },
    }),
    prisma.enrollment.findMany({
      where: { userId: studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
      select: { batchId: true, mode: true },
    }),
  ]);
  const studentBatchIds = Array.from(
    new Set([
      ...batchStudents.map((b) => b.batchId),
      ...(enrollments.map((e) => e.batchId).filter(Boolean) as string[]),
    ])
  );
  const hasOnlineMode =
    session.role === "ADMIN" ||
    enrollments.some((e: any) => !e.mode || e.mode === "ONLINE");

  // Fetch live classes assigned to the student's batches
  // RECORDED & PHYSICAL mode students only see MEETING sessions (batch/1-on-1), not regular LECTURE classes
  const liveClasses = await prisma.liveClass.findMany({
    where: {
      batchId: { in: studentBatchIds },
      ...(hasOnlineMode ? {} : { sessionType: "MEETING" }),
    },
    include: {
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, course: { select: { title: true } } } },
      trainer: { select: { id: true, name: true, email: true } },
      attendances: {
        where: { userId: studentId },
        select: {
          id: true,
          status: true,
          isApproved: true,
          joinClickTime: true,
          excuseReason: true,
        },
      },
    },
    orderBy: [
      { scheduledDate: "desc" },
      { startTime: "desc" },
    ],
  });

  const serialized = liveClasses.map((lc) => ({
    ...lc,
    scheduledDate: lc.scheduledDate.toISOString(),
    startTime: lc.startTime.toISOString(),
    endTime: lc.endTime.toISOString(),
    attendances: lc.attendances.map((a) => ({
      ...a,
      joinClickTime: a.joinClickTime ? a.joinClickTime.toISOString() : null,
    })),
  }));

  return <StudentLiveClassesClient initialClasses={serialized as any} />;
}
