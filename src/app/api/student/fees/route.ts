import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [existingPlans, enrollments, settings, courses] = await Promise.all([
      prisma.studentFeePlan.findMany({
        where: { userId: session.userId },
        include: {
          installments: { orderBy: { dueDate: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.enrollment.findMany({
        where: { userId: session.userId, status: { in: ["ACTIVE", "COMPLETED"] } },
        select: { courseId: true, mode: true },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
      prisma.course.findMany({
        select: {
          id: true,
          title: true,
          onlineFee: true,
          recordedFee: true,
          physicalFee: true,
          onlineInstallments: true,
          recordedInstallments: true,
          physicalInstallments: true,
        },
      }),
    ]);

    const courseById = new Map(courses.map((c) => [c.id, c]));
    const existingCourseIds = new Set(existingPlans.map((p) => p.courseId));

    // Auto-create StudentFeePlan for any enrolled course that has mode fees/installments configured
    const newlyCreatedPlans: any[] = [];
    for (const enr of enrollments) {
      if (existingCourseIds.has(enr.courseId)) continue;
      const course = courseById.get(enr.courseId);
      if (!course) continue;

      const mode = enr.mode || "ONLINE";
      const modeFee =
        mode === "RECORDED"
          ? Number(course.recordedFee || 0)
          : mode === "PHYSICAL"
          ? Number(course.physicalFee || 0)
          : Number(course.onlineFee || 0);
      const modeInst =
        mode === "RECORDED"
          ? course.recordedInstallments
          : mode === "PHYSICAL"
          ? course.physicalInstallments
          : course.onlineInstallments;

      const baseDate = new Date();
      const addMonths = (d: Date, months: number) => {
        const next = new Date(d);
        next.setMonth(next.getMonth() + months);
        return next;
      };
      const instList =
        Array.isArray(modeInst) && modeInst.length > 0
          ? (modeInst as any[])
              .filter((i: any) => i && (i.title || i.amount))
              .map((i: any, idx: number) => ({
                title: String(i.title || `Installment ${idx + 1}`),
                amount: Number(i.amount) || 0,
                dueDate: addMonths(baseDate, idx),
                status: "PENDING" as const,
              }))
          : modeFee > 0
          ? [{ title: "Full Fee Payment", amount: modeFee, dueDate: baseDate, status: "PENDING" as const }]
          : [];

      if (modeFee > 0 || instList.length > 0) {
        const created = await prisma.studentFeePlan.create({
          data: {
            userId: session.userId,
            courseId: enr.courseId,
            totalAmount: modeFee || instList.reduce((s, i) => s + i.amount, 0),
            notes: `Auto-assigned from ${course.title} (${mode} mode)`,
            installments: { create: instList },
          },
          include: {
            installments: { orderBy: { dueDate: "asc" } },
          },
        });
        newlyCreatedPlans.push(created);
      }
    }

    const allPlans = [...newlyCreatedPlans, ...existingPlans];

    // Backfill dueDate for any older installments created before monthly due dates were added
    for (const plan of allPlans) {
      const base = plan.createdAt ? new Date(plan.createdAt) : new Date();
      for (let idx = 0; idx < (plan.installments || []).length; idx++) {
        const inst = plan.installments[idx];
        if (!inst.dueDate) {
          const d = new Date(base);
          d.setMonth(d.getMonth() + idx);
          inst.dueDate = d;
          await prisma.feeInstallment.update({
            where: { id: inst.id },
            data: { dueDate: d },
          });
        }
      }
    }

    const enriched = allPlans.map((p) => ({
      ...p,
      courseTitle: courseById.get(p.courseId)?.title || "Course",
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
