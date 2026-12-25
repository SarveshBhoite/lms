import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";
import { sendBrevoEmail } from "@/lib/email";
import { buildInvoiceEmailHtml } from "@/lib/invoiceHtml";
import fs from "fs";
import path from "path";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const { action, rejectionNote } = body;

    const app = await prisma.studentApplication.findUnique({ where: { id } });
    if (!app) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    const course = await prisma.course.findUnique({ where: { id: app.courseId } });
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("localhost")
        ? process.env.NEXT_PUBLIC_APP_URL
        : "https://lms.jvminstitute.com";

    // STAGE 1: Approve Payment -> Send Brevo email with Terms & Conditions PDF attached + upload link
    if (action === "APPROVE_PAYMENT") {
      const settings = await prisma.paymentSettings.findUnique({ where: { id: "default" } });
      const termsUploadUrl = `${baseUrl}/apply/terms/${app.termsToken}`;

      await prisma.studentApplication.update({
        where: { id },
        data: { status: "TERMS_PENDING", rejectionNote: null },
      });

      let termsAttachments: { name: string; url?: string; content?: string }[] | undefined;
      if (settings?.termsPdfUrl) {
        termsAttachments = [{ name: "JVM_Admission_Terms_and_Conditions.pdf", url: settings.termsPdfUrl }];
      } else {
        const localPdfPath = path.join(
          process.cwd(),
          "public",
          "JVM%20%E2%80%93%20Admission%20Terms%20and%20Conditions%20Form.pdf"
        );
        if (fs.existsSync(localPdfPath)) {
          termsAttachments = [
            {
              name: "JVM_Admission_Terms_and_Conditions.pdf",
              content: fs.readFileSync(localPdfPath).toString("base64"),
            },
          ];
        }
      }

      // Compute 1st installment invoice breakdown from course mode fee & installments
      const modeFee = course
        ? app.mode === "RECORDED"
          ? Number((course as any).recordedFee || 0)
          : app.mode === "PHYSICAL"
          ? Number((course as any).physicalFee || 0)
          : Number((course as any).onlineFee || 0)
        : 0;
      const modeInst = course
        ? app.mode === "RECORDED"
          ? (course as any).recordedInstallments
          : app.mode === "PHYSICAL"
          ? (course as any).physicalInstallments
          : (course as any).onlineInstallments
        : null;
      const firstInstObj = Array.isArray(modeInst) && modeInst.length > 0 ? modeInst[0] : null;
      const firstAmount = firstInstObj ? Number(firstInstObj.amount) || modeFee : modeFee;
      const invoiceNumber = `JVM-INV-${app.id.slice(-6).toUpperCase()}`;
      const invoiceHtml =
        modeFee > 0
          ? buildInvoiceEmailHtml({
              invoiceNumber,
              studentName: app.fullName,
              studentEmail: app.email,
              courseTitle: course?.title || "Your Course",
              mode: app.mode,
              installmentTitle: firstInstObj?.title || "1st Installment (Admission Payment)",
              amountPaid: firstAmount,
              totalFee: modeFee,
              totalPaidSoFar: firstAmount,
              remainingBalance: Math.max(0, modeFee - firstAmount),
              paidDate: new Date(),
              utrNumber: app.utrNumber,
            })
          : "";

      await sendBrevoEmail({
        to: app.email,
        toName: app.fullName,
        subject: "Application & Payment Approved — Invoice & Terms & Conditions PDF",
        htmlContent: `
          <div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 620px; margin: 0 auto;">
            <h2 style="color: #7c248c;">Congratulations, ${app.fullName}!</h2>
            <p>Your admission form and initial payment proof for <strong>${course?.title || "your course"} (${app.mode} mode)</strong> have been verified and approved.</p>
            ${invoiceHtml}
            <p style="margin-top: 20px;"><strong>Next Step:</strong> Please download the attached <strong>Terms &amp; Conditions PDF</strong>, fill/sign it, and upload the completed PDF using your secure personal link below:</p>
            <p style="margin: 24px 0;">
              <a href="${termsUploadUrl}" style="background: #7c248c; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Upload Signed Terms &amp; Conditions PDF
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">Note: Once you upload and confirm the PDF, it will be permanently locked and cannot be re-uploaded or deleted.</p>
          </div>
        `,
        attachments: termsAttachments,
      });

      return NextResponse.json({
        success: true,
        message: "Payment approved! Terms & Conditions email sent via Brevo.",
      });
    }

    // STAGE 1 REJECT: Reject Payment with note
    if (action === "REJECT_PAYMENT") {
      await prisma.studentApplication.update({
        where: { id },
        data: { status: "PAYMENT_REJECTED", rejectionNote: rejectionNote || "Payment proof could not be verified." },
      });

      await sendBrevoEmail({
        to: app.email,
        toName: app.fullName,
        subject: "Admission Application Update — Action Required",
        htmlContent: `
          <div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 600px;">
            <h2 style="color: #e11d48;">Application Needs Attention</h2>
            <p>Hi ${app.fullName}, your admission application for <strong>${course?.title || "your course"}</strong> was not approved at this time.</p>
            <p style="background: #fff1f2; border-left: 4px solid #e11d48; padding: 12px;">
              <strong>Admin Note:</strong> ${rejectionNote || "Payment proof could not be verified."}
            </p>
            <p>Please re-submit your application or contact JVM Institute support.</p>
          </div>
        `,
      });

      return NextResponse.json({ success: true, message: "Application rejected and email sent." });
    }

    // STAGE 3: Final Approval -> Create User with fresh temp password, Enrollment (+ optional batch), & Send Congratulations Email
    if (action === "APPROVE_FINAL") {
      const assignedBatchId = body.batchId ? String(body.batchId) : null;
      const assignedBatch = assignedBatchId
        ? await prisma.batch.findUnique({ where: { id: assignedBatchId } })
        : null;

      // Reset password to a fresh temporary password
      const tempPassword = `JVM@${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const newPasswordHash = await bcrypt.hash(tempPassword, 10);

      const user = await prisma.user.upsert({
        where: { email: app.email },
        update: {
          name: app.fullName,
          passwordHash: newPasswordHash,
          role: "STUDENT",
          isActive: true,
        },
        create: {
          email: app.email,
          name: app.fullName,
          passwordHash: newPasswordHash,
          role: "STUDENT",
          isActive: true,
        },
      });

      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: app.courseId } },
        update: {
          mode: app.mode,
          status: "ACTIVE",
          ...(assignedBatch ? { batchId: assignedBatch.id } : {}),
        },
        create: {
          userId: user.id,
          courseId: app.courseId,
          batchId: assignedBatch?.id || null,
          mode: app.mode,
          status: "ACTIVE",
        },
      });

      if (assignedBatch) {
        await prisma.batchStudent.upsert({
          where: { batchId_userId: { batchId: assignedBatch.id, userId: user.id } },
          update: {},
          create: { batchId: assignedBatch.id, userId: user.id },
        });
      }

      // Auto-create StudentFeePlan from course mode fee & mark 1st installment as APPROVED from sign-up proof
      if (course) {
        const existingPlan = await prisma.studentFeePlan.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: app.courseId } },
          include: { installments: { orderBy: { createdAt: "asc" } } },
        });

        const mode = app.mode || "ONLINE";
        const modeFee =
          mode === "RECORDED"
            ? Number((course as any).recordedFee || 0)
            : mode === "PHYSICAL"
            ? Number((course as any).physicalFee || 0)
            : Number((course as any).onlineFee || 0);
        const modeInst =
          mode === "RECORDED"
            ? (course as any).recordedInstallments
            : mode === "PHYSICAL"
            ? (course as any).physicalInstallments
            : (course as any).onlineInstallments;

        if (!existingPlan && (modeFee > 0 || (Array.isArray(modeInst) && modeInst.length > 0))) {
          const approvalDate = new Date();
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
                    dueDate: addMonths(approvalDate, idx),
                    status: idx === 0 ? ("APPROVED" as const) : ("PENDING" as const),
                    ...(idx === 0
                      ? {
                          proofUrl: app.paymentProofUrl,
                          utrNumber: app.utrNumber || null,
                          submittedAt: app.createdAt,
                          reviewedAt: approvalDate,
                          adminRemarks: "Approved during admission onboarding",
                        }
                      : {}),
                  }))
              : [
                  {
                    title: "Full Fee Payment",
                    amount: modeFee,
                    dueDate: approvalDate,
                    status: "APPROVED" as const,
                    proofUrl: app.paymentProofUrl,
                    utrNumber: app.utrNumber || null,
                    submittedAt: app.createdAt,
                    reviewedAt: approvalDate,
                    adminRemarks: "Approved during admission onboarding",
                  },
                ];

          await prisma.studentFeePlan.create({
            data: {
              userId: user.id,
              courseId: app.courseId,
              totalAmount: modeFee || instList.reduce((s, i) => s + i.amount, 0),
              notes: `Auto-assigned from ${course.title} (${mode} mode)`,
              installments: { create: instList },
            },
          });
        } else if (existingPlan && existingPlan.installments[0] && existingPlan.installments[0].status === "PENDING") {
          await prisma.feeInstallment.update({
            where: { id: existingPlan.installments[0].id },
            data: {
              status: "APPROVED",
              proofUrl: app.paymentProofUrl,
              utrNumber: app.utrNumber || null,
              submittedAt: app.createdAt,
              reviewedAt: new Date(),
              adminRemarks: "Approved during admission onboarding",
            },
          });
        }
      }

      await prisma.studentApplication.update({
        where: { id },
        data: { status: "APPROVED", tempPassword, rejectionNote: null },
      });

      await sendBrevoEmail({
        to: app.email,
        toName: app.fullName,
        subject: `Congratulations & Welcome to JVM Institute — ${course?.title || "Your Course"}!`,
        htmlContent: `
          <div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 600px;">
            <h2 style="color: #7c248c;">Congratulations, ${app.fullName}!</h2>
            <p>Your Terms &amp; Conditions PDF has been verified and your admission is now <strong>COMPLETE &amp; ACTIVE</strong>!</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Course:</strong> ${course?.title || "Assigned Course"}</p>
              <p style="margin: 4px 0;"><strong>Learning Mode:</strong> ${app.mode}</p>
              <p style="margin: 4px 0;"><strong>Assigned Batch:</strong> ${assignedBatch ? assignedBatch.name : "Batch not assigned yet"}</p>
              <p style="margin: 4px 0;"><strong>Login Email:</strong> ${app.email}</p>
              <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <code>${tempPassword}</code></p>
            </div>
            <p>
              <a href="${baseUrl}/login" style="background: #7c248c; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Login to JVM LMS
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">For security, your sign-up password has been reset to the temporary password above. You can change it anytime from your <strong>Profile</strong> settings after logging in.</p>
          </div>
        `,
      });

      return NextResponse.json({
        success: true,
        message: "Student fully onboarded, temp password generated, and welcome email sent via Brevo!",
      });
    }

    // STAGE 3 REJECT: Reject Terms PDF with note
    if (action === "REJECT_TERMS") {
      await prisma.studentApplication.update({
        where: { id },
        data: { status: "TERMS_REJECTED", rejectionNote: rejectionNote || "Signed Terms & Conditions PDF needs correction." },
      });

      await sendBrevoEmail({
        to: app.email,
        toName: app.fullName,
        subject: "Terms & Conditions PDF Update Required — JVM Institute",
        htmlContent: `
          <div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 600px;">
            <h2 style="color: #e11d48;">Terms &amp; Conditions PDF Rejected</h2>
            <p>Hi ${app.fullName}, your submitted Terms &amp; Conditions PDF requires correction.</p>
            <p style="background: #fff1f2; border-left: 4px solid #e11d48; padding: 12px;">
              <strong>Admin Note:</strong> ${rejectionNote || "Please re-check and re-upload your signed Terms & Conditions PDF."}
            </p>
          </div>
        `,
      });

      return NextResponse.json({ success: true, message: "Terms PDF rejected and email sent." });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return handleApiError(error);
  }
}
