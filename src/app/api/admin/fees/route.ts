import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();

    const [feePlans, settings, students, courses] = await Promise.all([
      prisma.studentFeePlan.findMany({
        include: {
          installments: { orderBy: { dueDate: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
      prisma.user.findMany({
        where: { role: "STUDENT", isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
      prisma.course.findMany({
        select: { id: true, title: true },
        orderBy: { title: "asc" },
      }),
    ]);

    const studentMap = new Map(students.map((s) => [s.id, s]));
    const courseMap = new Map(courses.map((c) => [c.id, c]));

    const enrichedPlans = feePlans.map((p) => ({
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
