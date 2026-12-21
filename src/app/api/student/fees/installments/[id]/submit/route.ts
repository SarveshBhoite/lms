import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const { proofUrl, utrNumber } = body;

    if (!proofUrl) {
      return NextResponse.json(
        { success: false, error: "Payment proof screenshot/PDF is required" },
        { status: 400 }
      );
    }

    const installment = await prisma.feeInstallment.findUnique({
      where: { id },
      include: { feePlan: true },
    });

    if (!installment || installment.feePlan.userId !== session.userId) {
      return NextResponse.json(
        { success: false, error: "Installment not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.feeInstallment.update({
      where: { id },
      data: {
        proofUrl,
        utrNumber: utrNumber || null,
        status: "UNDER_REVIEW",
        submittedAt: new Date(),
        adminRemarks: null,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to submit proof" },
      { status: 500 }
    );
  }
}
