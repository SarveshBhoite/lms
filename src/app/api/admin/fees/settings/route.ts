import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await prisma.paymentSettings.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const {
      upiId,
      upiQrUrl,
      accountHolder,
      bankName,
      accountNumber,
      ifscCode,
      instructions,
      showUpiId,
      showQrCode,
      showBankDetails,
    } = body;

    const settings = await prisma.paymentSettings.upsert({
      where: { id: "default" },
      update: {
        upiId: upiId || null,
        upiQrUrl: upiQrUrl || null,
        accountHolder: accountHolder || null,
        bankName: bankName || null,
        accountNumber: accountNumber || null,
        ifscCode: ifscCode || null,
        instructions: instructions || null,
        showUpiId: showUpiId !== undefined ? Boolean(showUpiId) : true,
        showQrCode: showQrCode !== undefined ? Boolean(showQrCode) : true,
        showBankDetails: showBankDetails !== undefined ? Boolean(showBankDetails) : true,
      },
      create: {
        id: "default",
        upiId: upiId || null,
        upiQrUrl: upiQrUrl || null,
        accountHolder: accountHolder || null,
        bankName: bankName || null,
        accountNumber: accountNumber || null,
        ifscCode: ifscCode || null,
        instructions: instructions || null,
        showUpiId: showUpiId !== undefined ? Boolean(showUpiId) : true,
        showQrCode: showQrCode !== undefined ? Boolean(showQrCode) : true,
        showBankDetails: showBankDetails !== undefined ? Boolean(showBankDetails) : true,
      },
    });

    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return handleApiError(error);
  }
}
