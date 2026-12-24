import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";
import { sendBrevoEmail } from "@/lib/email";

export async function GET() {
  try {
    await requireAdmin();
    const placements = await prisma.placementRecord.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, data: placements });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const studentName = String(body.studentName || "").trim();
    const company = String(body.company || "").trim();
    const role = String(body.role || "").trim() || null;
    const ctc = String(body.ctc || "").trim();
    const imageUrl = String(body.imageUrl || "").trim() || null;
    const message = String(body.message || "").trim() || null;
    const sendEmail = body.sendEmail !== false;

    if (!studentName || !company || !ctc) {
      return NextResponse.json(
        { success: false, error: "Student name, company, and CTC are required." },
        { status: 400 }
      );
    }

    const students = await prisma.user.findMany({
      where: { role: "STUDENT", isActive: true },
      select: { id: true, name: true, email: true },
    });

    const placement = await prisma.placementRecord.create({
      data: {
        studentName,
        company,
        role,
        ctc,
        imageUrl,
        message,
        notifiedCount: students.length,
      },
    });

    // 1. In-app notification for every active student
    if (students.length > 0) {
      const notifTitle = `Placement Alert: ${studentName} placed at ${company}!`;
      const notifBody = `Congratulations to ${studentName} on getting placed at ${company}${
        role ? ` as ${role}` : ""
      } with a package of ${ctc}!${message ? ` ${message}` : ""}`;

      await prisma.notification.createMany({
        data: students.map((s) => ({
          userId: s.id,
          type: "ADMIN_ANNOUNCEMENT" as const,
          title: notifTitle,
          message: notifBody,
        })),
      });
    }

    // 2. Brevo email broadcast to every active student (if enabled)
    if (sendEmail && students.length > 0) {
      const htmlContent = `
        <div style="font-family: system-ui, -apple-system, sans-serif; color: #1e293b; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 18px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #1E2B88, #7C248C, #E01E6A); padding: 24px; text-align: center; color: #ffffff;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; opacity: 0.9;">JVM Institute Placement Highlight</p>
            <h2 style="margin: 8px 0 0; font-size: 22px;">Congratulations, ${studentName}!</h2>
          </div>
          <div style="padding: 28px; text-align: center;">
            ${
              imageUrl
                ? `<img src="${imageUrl}" alt="${studentName}" style="width: 140px; height: 140px; object-fit: cover; border-radius: 20px; border: 3px solid #7C248C; margin-bottom: 18px;" />`
                : ""
            }
            <h3 style="margin: 0; font-size: 20px; color: #10162F;">${studentName}</h3>
            <p style="margin: 6px 0 0; font-size: 14px; color: #64748b;">
              Placed at <strong style="color: #7C248C;">${company}</strong>${role ? ` as <strong>${role}</strong>` : ""}
            </p>
            <div style="display: inline-block; margin-top: 14px; padding: 10px 22px; background: #f8f5ff; border: 1px solid #d8b4fe; border-radius: 999px; font-size: 18px; font-weight: 900; color: #E01E6A;">
              CTC: ${ctc}
            </div>
            ${
              message
                ? `<p style="margin-top: 18px; font-size: 13px; color: #475569; line-height: 1.6;">${message}</p>`
                : ""
            }
            <p style="margin-top: 22px; font-size: 12px; color: #94a3b8;">
              Learn Today. Lead Tomorrow. Build Your Career with JVM Institute.
            </p>
          </div>
        </div>
      `;

      // Send in small parallel batches without blocking creation response
      Promise.allSettled(
        students.map((s) =>
          sendBrevoEmail({
            to: s.email,
            toName: s.name,
            subject: `🎉 Placement Alert: ${studentName} placed at ${company} (${ctc})!`,
            htmlContent,
          })
        )
      ).catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        data: placement,
        message: `Placement published & notified ${students.length} student(s)${
          sendEmail ? " via in-app alert & email!" : " via in-app alert!"
        }`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Placement ID required." }, { status: 400 });
    }
    await prisma.placementRecord.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
