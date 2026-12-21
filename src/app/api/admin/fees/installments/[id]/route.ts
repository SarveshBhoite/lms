import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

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

    const updated = await prisma.feeInstallment.update({
      where: { id },
      data: {
        status,
        adminRemarks: adminRemarks || null,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
