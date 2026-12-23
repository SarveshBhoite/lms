import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendBrevoEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Please enter your registered email address." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found with this email address." },
        { status: 404 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: "This account is deactivated. Please contact the administrator." },
        { status: 403 }
      );
    }

    // Generate 6-digit numeric OTP valid for 10 minutes
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: otp,
        resetTokenExpiresAt: expiresAt,
      },
    });

    await sendBrevoEmail({
      to: user.email,
      toName: user.name,
      subject: "Your Password Reset OTP — JVM Institute LMS",
      htmlContent: `
        <div style="font-family: system-ui, -apple-system, sans-serif; color: #1e293b; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #1E2B88, #7C248C, #E01E6A); padding: 24px; text-align: center; color: #ffffff;">
            <h2 style="margin: 0; font-size: 20px;">Password Reset OTP</h2>
            <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">JVM Institute LMS Portal</p>
          </div>
          <div style="padding: 28px;">
            <p style="margin-top: 0;">Hi <strong>${user.name}</strong>,</p>
            <p>Use the 6-digit One-Time Password (OTP) below to reset your password:</p>
            <div style="margin: 22px 0; text-align: center; background: #f8f5ff; border: 2px dashed #7C248C; border-radius: 14px; padding: 18px;">
              <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #10162F; font-family: monospace;">${otp}</span>
            </div>
            <p style="font-size: 13px; color: #64748b;">This OTP is valid for <strong>10 minutes</strong>. If you did not request a password reset, please ignore this email.</p>
          </div>
        </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: "A 6-digit OTP has been sent to your email address.",
    });
  } catch (error: any) {
    console.error("Forgot password OTP error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to send OTP email." },
      { status: 500 }
    );
  }
}
