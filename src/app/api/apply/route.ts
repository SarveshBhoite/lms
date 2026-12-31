import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import imagekit from "@/lib/imagekit";

// GET: Published courses & institution UPI payment details for public /apply form
export async function GET() {
  try {
    const [courses, settings] = await Promise.all([
      prisma.course.findMany({
        where: { acceptingAdmissions: true },
        select: {
          id: true,
          title: true,
          level: true,
          onlineFee: true,
          recordedFee: true,
          physicalFee: true,
          onlineInstallments: true,
          recordedInstallments: true,
          physicalInstallments: true,
        },
        orderBy: { title: "asc" },
      }),
      prisma.paymentSettings.findUnique({ where: { id: "default" } }),
    ]);

    return NextResponse.json({
      success: true,
      data: { courses, settings },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load admission form data" },
      { status: 500 }
    );
  }
}

// POST: Submit public student admission application (requires paymentProof file)
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const email = String(formData.get("email") || "").trim().toLowerCase();
    const fullName = String(formData.get("fullName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const password = String(formData.get("password") || "");

    // Prevent overwriting existing ADMIN or TRAINER accounts
    const existingStaff = await prisma.user.findUnique({
      where: { email },
      select: { role: true },
    });
    if (existingStaff && existingStaff.role !== "STUDENT") {
      return NextResponse.json(
        {
          success: false,
          error: "This email is already registered as an Admin/Trainer account. Please use a different student email.",
        },
        { status: 400 }
      );
    }
    const courseId = String(formData.get("courseId") || "");
    const modeRaw = String(formData.get("mode") || "ONLINE");
    const mode = ["ONLINE", "RECORDED", "PHYSICAL"].includes(modeRaw)
      ? (modeRaw as "ONLINE" | "RECORDED" | "PHYSICAL")
      : "ONLINE";

    const permanentAddress = String(formData.get("permanentAddress") || "").trim();
    const currentAddress = String(formData.get("currentAddress") || "").trim();
    const education = String(formData.get("education") || "").trim();
    const university = String(formData.get("university") || "").trim();
    const branchStream = String(formData.get("branchStream") || "").trim();
    const companyName = String(formData.get("companyName") || "").trim() || null;
    const companyJoiningDateRaw = String(formData.get("companyJoiningDate") || "").trim();
    const hasPfAccount = String(formData.get("hasPfAccount") || "") === "YES";
    const hasForm16 = String(formData.get("hasForm16") || "") === "YES";
    const expectedPackage = String(formData.get("expectedPackage") || "").trim() || null;
    const tenthPercentage = String(formData.get("tenthPercentage") || "").trim();
    const twelfthPercentage = String(formData.get("twelfthPercentage") || "").trim();
    const degreePercentage = String(formData.get("degreePercentage") || "").trim();
    const utrNumber = String(formData.get("utrNumber") || "").trim() || null;
    const proofFile = formData.get("paymentProof") as File | null;

    if (
      !email ||
      !fullName ||
      !password ||
      !courseId ||
      !permanentAddress ||
      !currentAddress ||
      !education ||
      !university ||
      !branchStream ||
      !tenthPercentage ||
      !twelfthPercentage ||
      !degreePercentage
    ) {
      return NextResponse.json(
        { success: false, error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    if (!proofFile || proofFile.size === 0) {
      return NextResponse.json(
        { success: false, error: "Payment proof screenshot/PDF is mandatory." },
        { status: 400 }
      );
    }

    // Upload payment proof to ImageKit
    const bytes = await proofFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const cleanName = proofFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uploadRes = await imagekit.upload({
      file: buffer.toString("base64"),
      fileName: `admission_${cleanName}`,
      folder: "/jvm_lms/admissions/payments",
      useUniqueFileName: true,
    });

    const passwordHash = await bcrypt.hash(password, 10);

    const application = await prisma.studentApplication.upsert({
      where: { email },
      update: {
        fullName,
        passwordHash,
        tempPassword: password,
        courseId,
        mode,
        permanentAddress,
        currentAddress,
        education,
        university,
        branchStream,
        companyName,
        companyJoiningDate: companyJoiningDateRaw ? new Date(companyJoiningDateRaw) : null,
        hasPfAccount,
        hasForm16,
        expectedPackage,
        tenthPercentage,
        twelfthPercentage,
        degreePercentage,
        paymentProofUrl: uploadRes.url,
        utrNumber,
        status: "PENDING_PAYMENT_REVIEW",
        rejectionNote: null,
      },
      create: {
        email,
        fullName,
        passwordHash,
        tempPassword: password,
        courseId,
        mode,
        permanentAddress,
        currentAddress,
        education,
        university,
        branchStream,
        companyName,
        companyJoiningDate: companyJoiningDateRaw ? new Date(companyJoiningDateRaw) : null,
        hasPfAccount,
        hasForm16,
        expectedPackage,
        tenthPercentage,
        twelfthPercentage,
        degreePercentage,
        paymentProofUrl: uploadRes.url,
        utrNumber,
        status: "PENDING_PAYMENT_REVIEW",
      },
    });

    return NextResponse.json({
      success: true,
      data: { id: application.id, status: application.status },
      message: "Application submitted! Our admin team will review your payment proof and email you shortly.",
    });
  } catch (error: any) {
    console.error("Admission submit error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to submit application" },
      { status: 500 }
    );
  }
}
