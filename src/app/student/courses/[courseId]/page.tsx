import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import StudentCourseClient from "./StudentCourseClient";

export default async function StudentCourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "STUDENT" && session.role !== "ADMIN")) {
    redirect("/login");
  }

  const { courseId } = await params;
  const studentId = session.userId;

  const enrollment = await prisma.enrollment.findFirst({
    where: { userId: studentId, courseId, status: { in: ["ACTIVE", "COMPLETED"] } },
    include: {
      batch: { select: { id: true, name: true, startDate: true, endDate: true, mode: true, sourceCourseId: true } },
    },
  });

  if (!enrollment && session.role !== "ADMIN") {
    redirect("/unauthorized");
  }

  // For RECORDED batches linked to a previous/source course, serve modules/lessons/recordings from sourceCourseId
  const effectiveContentCourseId =
    enrollment?.batch?.mode === "RECORDED" && enrollment?.batch?.sourceCourseId
      ? enrollment.batch.sourceCourseId
      : courseId;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      trainer: {
        select: {
          id: true,
          name: true,
          email: true,
          profile: { select: { designation: true, bio: true, avatarUrl: true } },
        },
      },
      modules: {
        orderBy: { orderIndex: "asc" },
        include: {
          lessons: {
            orderBy: { orderIndex: "asc" },
            include: {
              resources: true,
              quiz: {
                select: {
                  id: true,
                  title: true,
                  passingMarks: true,
                  timeLimitMinutes: true,
                  questions: {
                    select: {
                      id: true,
                      question: true,
                      type: true,
                      marks: true,
                      options: { select: { id: true, text: true, orderIndex: true } },
                    },
                  },
                  quizAttempts: {
                    where: { userId: studentId },
                    orderBy: { startedAt: "desc" },
                    take: 1,
                  },
                },
              },
              assignment: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  deadline: true,
                  totalMarks: true,
                  submissions: {
                    where: { userId: studentId },
                    orderBy: { submittedAt: "desc" },
                    take: 1,
                    include: {
                      feedback: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      quizzes: {
        where: {
          status: "PUBLISHED",
          lessonId: null, // ONLY standalone quizzes, not lesson quizzes
          ...(enrollment?.batchId
            ? {
                OR: [
                  { batchIds: { isEmpty: true } },
                  { batchIds: { has: enrollment.batchId } },
                ],
              }
            : {}),
        },
        select: { id: true, title: true, description: true, passingMarks: true, timeLimitMinutes: true, lessonId: true },
      },
      assignments: {
        where: {
          lessonId: null, // ONLY standalone assignments, not lesson tasks
          ...(enrollment?.batchId
            ? {
                OR: [
                  { batchIds: { isEmpty: true } },
                  { batchIds: { has: enrollment.batchId } },
                ],
              }
            : {}),
        },
        select: { id: true, title: true, description: true, deadline: true, totalMarks: true, lessonId: true },
      },
      liveClasses: {
        where: {
          status: { in: ["SCHEDULED", "LIVE", "COMPLETED"] },
          ...(enrollment?.batchId
            ? {
                batchId: enrollment.batchId,
              }
            : {}),
        },
        include: {
          trainer: { select: { id: true, name: true, email: true } },
          attendances: {
            where: { userId: studentId },
            select: { id: true, status: true, isApproved: true, joinClickTime: true, excuseReason: true },
          },
        },
        orderBy: { startTime: "asc" },
      },
    },
  });

  if (!course || (course.status !== "PUBLISHED" && session.role !== "ADMIN")) {
    notFound();
  }

  // If this RECORDED batch links to a previous/source course, swap in its modules/lessons/recordings
  if (effectiveContentCourseId !== courseId) {
    const sourceModules = await prisma.courseModule.findMany({
      where: { courseId: effectiveContentCourseId },
      orderBy: { orderIndex: "asc" },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          include: {
            resources: true,
            quiz: {
              select: {
                id: true,
                title: true,
                passingMarks: true,
                timeLimitMinutes: true,
                questions: {
                  select: {
                    id: true,
                    question: true,
                    type: true,
                    marks: true,
                    options: { select: { id: true, text: true, orderIndex: true } },
                  },
                },
                quizAttempts: {
                  where: { userId: studentId },
                  orderBy: { startedAt: "desc" },
                  take: 1,
                },
              },
            },
            assignment: {
              select: {
                id: true,
                title: true,
                description: true,
                deadline: true,
                totalMarks: true,
                submissions: {
                  where: { userId: studentId },
                  orderBy: { submittedAt: "desc" },
                  take: 1,
                  include: { feedback: true },
                },
              },
            },
          },
        },
      },
    });
    if (sourceModules.length > 0) {
      course.modules = sourceModules as any;
    }
  }

  const [lessonProgresses, courseProgress, existingCertificate] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: {
        userId: studentId,
        lesson: { module: { courseId: effectiveContentCourseId } },
      },
      select: { lessonId: true, isCompleted: true, lastWatchedAt: true },
    }),
    prisma.courseProgress.findFirst({
      where: { userId: studentId, courseId },
    }),
    prisma.certificate.findUnique({
      where: {
        userId_courseId: {
          userId: studentId,
          courseId,
        },
      },
    }),
  ]);

  const completedLessonIds = lessonProgresses.filter((lp) => lp.isCompleted).map((lp) => lp.lessonId);

  const learningResources = course.modules.flatMap((m) =>
    m.lessons.flatMap((l) =>
      l.resources.map((r) => ({
        id: r.id,
        title: r.title,
        type: r.fileType,
        fileUrl: r.fileUrl,
        description: `Resource for lesson: ${l.title}`,
      }))
    )
  );

  const initialData = {
    ...course,
    learningResources,
    batch: enrollment?.batch || null,
    completedLessonIds,
    progressPercent: courseProgress ? courseProgress.progressPercent : 0,
    certificate: existingCertificate || null,
  };

  return <StudentCourseClient initialCourse={initialData as any} currentUserId={session.userId} />;
}
