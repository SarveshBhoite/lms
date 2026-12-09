import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleApiError } from "@/lib/rbac";
import prisma from "@/lib/prisma";

// GET: List all LMS Drive Folders + available batches & students for access control
export async function GET() {
  try {
    await requireAdmin();

    const [folders, batches, students] = await Promise.all([
      prisma.driveFolder.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.batch.findMany({
        select: { id: true, name: true, course: { select: { title: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: { role: "STUDENT", isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { folders, batches, students },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST: Create a new DriveFolder
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const { name, batchIds = [], studentIds = [] } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json(
        { success: false, error: "Folder name is required" },
        { status: 400 }
      );
    }

    const folder = await prisma.driveFolder.create({
      data: {
        name: String(name).trim(),
        batchIds: Array.isArray(batchIds) ? batchIds : [],
        studentIds: Array.isArray(studentIds) ? studentIds : [],
        files: [],
      },
    });

    return NextResponse.json({
      success: true,
      data: folder,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH: Update folder name, batchIds, studentIds, or add/remove files
export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const { id, name, batchIds, studentIds, addFiles, removeFileId } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Folder id is required" },
        { status: 400 }
      );
    }

    const existing = await prisma.driveFolder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Folder not found" },
        { status: 404 }
      );
    }

    let currentFiles = Array.isArray(existing.files)
      ? (existing.files as any[])
      : [];

    if (Array.isArray(addFiles) && addFiles.length > 0) {
      const existingIds = new Set(currentFiles.map((f: any) => f.id));
      currentFiles = [
        ...addFiles.filter((f: any) => f?.id && !existingIds.has(f.id)),
        ...currentFiles,
      ];
    }

    if (removeFileId) {
      currentFiles = currentFiles.filter((f: any) => f.id !== removeFileId);
    }

    const updated = await prisma.driveFolder.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(Array.isArray(batchIds) ? { batchIds } : {}),
        ...(Array.isArray(studentIds) ? { studentIds } : {}),
        files: currentFiles,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE: Delete a DriveFolder
export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Folder id is required" },
        { status: 400 }
      );
    }

    await prisma.driveFolder.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Folder deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
