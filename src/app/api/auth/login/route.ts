import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { LoginSchema } from "@/validations/auth.schema";
import { AuthService } from "@/services/auth.service";
import { handleApiError } from "@/lib/rbac";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedData = LoginSchema.parse(body);

    try {
      const result = await AuthService.login(validatedData);
      return NextResponse.json({ success: true, data: result });
    } catch (loginErr: any) {
      // Check if this email/password belongs to a pending/rejected StudentApplication
      const app = await prisma.studentApplication.findUnique({
        where: { email: validatedData.email.trim().toLowerCase() },
      });

      if (app && app.status !== "APPROVED") {
        const isPassValid = await bcrypt.compare(validatedData.password, app.passwordHash);
        if (isPassValid) {
          return NextResponse.json(
            {
              success: false,
              redirectUrl: `/apply/terms/${app.termsToken}`,
              status: app.status,
            },
            { status: 403 }
          );
        }
      }

      throw loginErr;
    }
  } catch (error) {
    return handleApiError(error);
  }
}
