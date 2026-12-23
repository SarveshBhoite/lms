import { NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const [applications, courses, batches, settings] = await Promise.all([
      prisma.studentApplication.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.course.findMany({
        select: { id: true, title: true },
      }),
      prisma.batch.findMany({
        select: { id: true, name: true, courseId: true, status: true },
        orderBy: { name: "asc" },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
    ]);

    const courseMap = new Map(courses.map((c) => [c.id, c.title]));
    const enriched = applications.map((a) => ({
      ...a,
      passwordHash: undefined,
      courseTitle: courseMap.get(a.courseId) || "Course",
    }));

    return NextResponse.json({
      success: true,
      data: { applications: enriched, batches, termsPdfUrl: settings?.termsPdfUrl || null },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
