import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import imagekit from "@/lib/imagekit";

// GET: Fetch application status by unique termsToken
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const app = await prisma.studentApplication.findUnique({
      where: { termsToken: token },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        signedTermsPdfUrl: true,
        termsSubmittedAt: true,
        rejectionNote: true,
      },
    });

    if (!app) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired Terms & Conditions link." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: app });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load application" },
      { status: 500 }
    );
  }
}

// POST: Upload signed/edited Terms & Conditions PDF (permanently locked once uploaded!)
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const app = await prisma.studentApplication.findUnique({
      where: { termsToken: token },
    });

    if (!app) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired Terms & Conditions link." },
        { status: 404 }
      );
    }

    // Lock permanently once submitted (unless admin explicitly rejected TERMS_REJECTED)
    if (app.signedTermsPdfUrl && app.status !== "TERMS_REJECTED") {
      return NextResponse.json(
        {
          success: false,
          error: "Your Terms & Conditions PDF has already been submitted and locked. It cannot be re-uploaded or deleted.",
        },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json(
        { success: false, error: "Please select your signed Terms & Conditions PDF." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uploadRes = await imagekit.upload({
      file: buffer.toString("base64"),
      fileName: `terms_${app.id}_${cleanName}`,
      folder: "/jvm_lms/admissions/terms",
      useUniqueFileName: true,
    });

    const updated = await prisma.studentApplication.update({
      where: { id: app.id },
      data: {
        signedTermsPdfUrl: uploadRes.url,
        termsSubmittedAt: new Date(),
        status: "TERMS_SUBMITTED",
        rejectionNote: null,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        status: updated.status,
        signedTermsPdfUrl: updated.signedTermsPdfUrl,
        termsSubmittedAt: updated.termsSubmittedAt,
      },
      message: "Terms & Conditions PDF submitted and permanently locked!",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to upload Terms PDF" },
      { status: 500 }
    );
  }
}
