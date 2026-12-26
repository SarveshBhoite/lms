import { NextRequest, NextResponse } from "next/server";
import { requireTrainerOrAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";
import { computeBatchMilestones, findMergeSuggestions } from "@/lib/batchMilestones";

export async function GET() {
  try {
    const session = await requireTrainerOrAdmin();
    const isTrainer = session.role === "TRAINER";

    const [batches, trainers, scheduledSessions] = await Promise.all([
      prisma.batch.findMany({
        where: {
          status: { in: ["UPCOMING", "ONGOING"] },
          ...(isTrainer ? { trainers: { some: { trainerId: session.userId } } } : {}),
        },
        include: {
          course: { select: { id: true, title: true } },
          _count: { select: { students: true } },
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.user.findMany({
        where: { role: { in: ["TRAINER", "ADMIN"] }, isActive: true },
        select: { id: true, name: true, role: true },
        orderBy: { name: "asc" },
      }),
      prisma.liveClass.findMany({
        where: {
          sessionType: { in: ["ORIENTATION", "GD", "COMMON_MOCK", "PD", "INDIVIDUAL_MOCK", "MEETING"] },
        },
        select: {
          id: true,
          title: true,
          sessionType: true,
          batchId: true,
          batchIds: true,
          mergeLabels: true,
          scheduledDate: true,
          startTime: true,
          meetUrl: true,
          status: true,
        },
        orderBy: { scheduledDate: "desc" },
        take: 100,
      }),
    ]);

    const allMilestones = batches
      .flatMap((b) => {
        const doneForBatch = scheduledSessions.filter(
          (s) =>
            s.status === "COMPLETED" &&
            (s.batchId === b.id || (Array.isArray(s.batchIds) && s.batchIds.includes(b.id)))
        );
        return computeBatchMilestones(b, new Date(), doneForBatch);
      })
      .sort((a, b) => a.daysFromNow - b.daysFromNow);

    const mergeSuggestions = findMergeSuggestions(allMilestones);

    return NextResponse.json({
      success: true,
      data: {
        batches,
        trainers,
        milestones: allMilestones,
        mergeSuggestions,
        scheduledSessions,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTrainerOrAdmin();
    const body = await req.json();

    const title = String(body.title || "").trim();
    const sessionType = body.sessionType || "COMMON_MOCK";
    const batchIds: string[] = Array.isArray(body.batchIds)
      ? body.batchIds.filter(Boolean)
      : body.batchId
      ? [String(body.batchId)]
      : [];
    const primaryBatchId = batchIds[0];
    const trainerId = body.trainerId || session.userId;
    const meetUrl = String(body.meetUrl || "").trim();
    const scheduledDateStr = body.scheduledDate;
    const startTimeStr = body.startTime || "19:00";
    const durationMinutes = Number(body.durationMinutes) || 60;
    const mergeLabels = Array.isArray(body.mergeLabels) ? body.mergeLabels : undefined;
    const description = body.description ? String(body.description) : null;

    if (!title || !primaryBatchId || !meetUrl || !scheduledDateStr) {
      return NextResponse.json(
        { success: false, error: "Title, batch, date, and meeting URL are required." },
        { status: 400 }
      );
    }

    const batch = await prisma.batch.findUnique({
      where: { id: primaryBatchId },
      select: { courseId: true },
    });

    const datePart = String(scheduledDateStr).slice(0, 10);
    const startDateTime = new Date(`${datePart}T${startTimeStr}:00`);
    const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);

    const created = await prisma.liveClass.create({
      data: {
        title,
        description,
        courseId: batch?.courseId || null,
        batchId: primaryBatchId,
        batchIds,
        mergeLabels,
        trainerId,
        sessionType,
        scheduledDate: startDateTime,
        startTime: startDateTime,
        endTime: endDateTime,
        meetUrl,
        status: "SCHEDULED",
      },
    });

    return NextResponse.json({
      success: true,
      data: created,
      message:
        batchIds.length > 1
          ? `Merged session scheduled for ${batchIds.length} batches!`
          : "Session scheduled successfully!",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
