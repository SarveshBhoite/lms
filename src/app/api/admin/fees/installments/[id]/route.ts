import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";
import { sendBrevoEmail } from "@/lib/email";
import { buildInvoiceEmailHtml } from "@/lib/invoiceHtml";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const { status, adminRemarks } = body;

    if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    let assignedInvoiceNumber: number | undefined;
    if (status === "APPROVED") {
      const existing = await prisma.feeInstallment.findUnique({
        where: { id },
        select: { invoiceNumber: true },
      });
      if (!existing?.invoiceNumber) {
        const maxAgg = await prisma.feeInstallment.aggregate({
          _max: { invoiceNumber: true },
        });
        assignedInvoiceNumber = (maxAgg._max.invoiceNumber || 0) + 1;
      } else {
        assignedInvoiceNumber = existing.invoiceNumber;
      }
    }

    const updated = await prisma.feeInstallment.update({
      where: { id },
      data: {
        status,
        adminRemarks: adminRemarks || null,
        reviewedAt: new Date(),
        ...(assignedInvoiceNumber !== undefined && { invoiceNumber: assignedInvoiceNumber }),
      },
      include: {
        feePlan: {
          include: {
            installments: true,
          },
        },
      },
    });

    // Send official invoice email via Brevo when an installment is APPROVED
    if (status === "APPROVED" && updated.feePlan) {
      try {
        const [student, course] = await Promise.all([
          prisma.user.findUnique({
            where: { id: updated.feePlan.userId },
            select: { name: true, email: true },
          }),
          prisma.course.findUnique({
            where: { id: updated.feePlan.courseId },
            select: { title: true },
          }),
        ]);

        if (student?.email) {
          const totalPaidSoFar = (updated.feePlan.installments || [])
            .filter((i) => i.status === "APPROVED")
            .reduce((s, i) => s + (i.amount || 0), 0);
          const totalFee = Number(updated.feePlan.totalAmount) || 0;
          const remainingBalance = Math.max(0, totalFee - totalPaidSoFar);
          const invoiceNumber = updated.invoiceNumber
            ? `JVM-INV-${String(updated.invoiceNumber).padStart(4, "0")}`
            : `JVM-INV-${updated.id.slice(-6).toUpperCase()}`;

          const invoiceHtml = buildInvoiceEmailHtml({
            invoiceNumber,
            studentName: student.name,
            studentEmail: student.email,
            courseTitle: course?.title || "Course",
            installmentTitle: updated.title,
            amountPaid: updated.amount,
            totalFee,
            totalPaidSoFar,
            remainingBalance,
            paidDate: updated.reviewedAt || new Date(),
            utrNumber: updated.utrNumber,
          });

          await sendBrevoEmail({
            to: student.email,
            toName: student.name,
            subject: `Payment Receipt (${invoiceNumber}) — ${updated.title} Approved | JVM Institute`,
            htmlContent: `
              <div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 620px; margin: 0 auto;">
                <p>Hi <strong>${student.name}</strong>,</p>
                <p>Your payment proof for <strong>${updated.title}</strong> (${course?.title || "Course"}) has been <strong>verified and approved</strong>! Please find your official payment invoice below:</p>
                ${invoiceHtml}
              </div>
            `,
          });
        }
      } catch (emailErr) {
        console.error("Failed to send installment invoice email:", emailErr);
      }
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
