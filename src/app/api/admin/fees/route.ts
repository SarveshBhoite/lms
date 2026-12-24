import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();

    const [existingPlans, enrollments, settings, students, courses] = await Promise.all([
      prisma.studentFeePlan.findMany({
        include: {
          installments: { orderBy: { dueDate: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.enrollment.findMany({
        where: { status: { in: ["ACTIVE", "COMPLETED"] } },
        select: { userId: true, courseId: true, mode: true },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
      prisma.user.findMany({
        where: { role: "STUDENT", isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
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
        orderBy: { title: "asc" },
      }),
    ]);

    const studentMap = new Map(students.map((s) => [s.id, s]));
    const courseMap = new Map(courses.map((c) => [c.id, c]));
    const existingKeys = new Set(existingPlans.map((p) => `${p.userId}:${p.courseId}`));

    // Auto-create StudentFeePlan for any enrolled student missing one whose course has mode fees configured
    const newlyCreatedPlans: any[] = [];
    for (const enr of enrollments) {
      const key = `${enr.userId}:${enr.courseId}`;
      if (existingKeys.has(key)) continue;
      const course = courseMap.get(enr.courseId);
      if (!course || !studentMap.has(enr.userId)) continue;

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
            userId: enr.userId,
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
        existingKeys.add(key);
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

    const enrichedPlans = allPlans.map((p) => ({
      ...p,
      student: studentMap.get(p.userId) || { id: p.userId, name: "Student", email: "" },
      course: courseMap.get(p.courseId) || { id: p.courseId, title: "Course" },
    }));

    return NextResponse.json({
      success: true,
      data: { feePlans: enrichedPlans, settings, students, courses },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const { userId, courseId, totalAmount, notes, installments = [] } = body;

    if (!userId || !courseId || !totalAmount) {
      return NextResponse.json(
        { success: false, error: "userId, courseId, and totalAmount are required" },
        { status: 400 }
      );
    }

    const plan = await prisma.studentFeePlan.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {
        totalAmount: Number(totalAmount),
        notes: notes || null,
      },
      create: {
        userId,
        courseId,
        totalAmount: Number(totalAmount),
        notes: notes || null,
        installments: {
          create: (Array.isArray(installments) ? installments : []).map((inst: any) => ({
            title: inst.title || "Installment",
            amount: Number(inst.amount) || 0,
            dueDate: inst.dueDate ? new Date(inst.dueDate) : null,
            status: "PENDING",
          })),
        },
      },
      include: { installments: { orderBy: { dueDate: "asc" } } },
    });

    return NextResponse.json({ success: true, data: plan });
  } catch (error) {
    return handleApiError(error);
  }
}
