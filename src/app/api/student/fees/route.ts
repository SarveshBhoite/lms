import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [feePlans, settings, courses] = await Promise.all([
      prisma.studentFeePlan.findMany({
        where: { userId: session.userId },
        include: {
          installments: { orderBy: { dueDate: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
      prisma.course.findMany({ select: { id: true, title: true } }),
    ]);

    const courseMap = new Map(courses.map((c) => [c.id, c.title]));
    const enriched = feePlans.map((p) => ({
      ...p,
      courseTitle: courseMap.get(p.courseId) || "Course",
    }));

    return NextResponse.json({
      success: true,
      data: { feePlans: enriched, settings },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load fees" },
      { status: 500 }
    );
  }
}
