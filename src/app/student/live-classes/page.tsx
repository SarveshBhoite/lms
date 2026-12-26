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

  // Find all batches & effective modes for the student (batch.mode takes precedence!)
  const [batchStudents, enrollments] = await Promise.all([
    prisma.batchStudent.findMany({
      where: { userId: studentId },
      select: { batchId: true, batch: { select: { mode: true } } },
    }),
    prisma.enrollment.findMany({
      where: { userId: studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
      select: { batchId: true, mode: true, batch: { select: { mode: true } } },
    }),
  ]);
  const studentBatchIds = Array.from(
    new Set([
      ...batchStudents.map((b) => b.batchId),
      ...(enrollments.map((e) => e.batchId).filter(Boolean) as string[]),
    ])
  );
  const effectiveModes = [
    ...batchStudents.map((b) => b.batch?.mode),
    ...enrollments.map((e) => e.batch?.mode || e.mode),
  ].filter(Boolean);
  const hasOnlineMode =
    session.role === "ADMIN" ||
    effectiveModes.length === 0 ||
    effectiveModes.some((m) => m === "ONLINE");

  // Fetch live classes assigned to the student's batches (primary OR merged batchIds) or explicit extraStudentIds override.
  // RECORDED & PHYSICAL students see all non-LECTURE sessions (ORIENTATION, GD, COMMON_MOCK, PD, INDIVIDUAL_MOCK, MEETING)
  // plus any LECTURE where they were explicitly granted access via extraStudentIds.
  const liveClasses = await prisma.liveClass.findMany({
    where: hasOnlineMode
      ? {
          OR: [
            { batchId: { in: studentBatchIds } },
            { batchIds: { hasSome: studentBatchIds } },
            { extraStudentIds: { has: studentId } },
          ],
        }
      : {
          OR: [
            {
              AND: [
                {
                  OR: [
                    { batchId: { in: studentBatchIds } },
                    { batchIds: { hasSome: studentBatchIds } },
                  ],
                },
                {
                  sessionType: {
                    in: ["MEETING", "ORIENTATION", "GD", "COMMON_MOCK", "PD", "INDIVIDUAL_MOCK"],
                  },
                },
              ],
            },
            { extraStudentIds: { has: studentId } },
          ],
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
