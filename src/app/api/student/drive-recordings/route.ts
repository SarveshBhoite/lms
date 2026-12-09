import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getValidDriveAccessToken } from "@/lib/googleDrive";
import prisma from "@/lib/prisma";

// GET: Allows enrolled students (or admin/trainer) to view Drive folders & videos
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const folderId = searchParams.get("folderId") || undefined;
    const search = searchParams.get("search")?.trim().toLowerCase() || "";

    // Get active Google Drive connection
    const tokenInfo = await getValidDriveAccessToken();
    if (!tokenInfo) {
      return NextResponse.json({
        success: true,
        data: {
          isConfigured: false,
          items: [],
          currentFolder: null,
          message: "Institution Google Drive has not been connected yet.",
        },
      });
    }

    // Determine student's enrolled batchIds
    let studentBatchIds: string[] = [];
    const isPrivileged = session.role === "ADMIN" || session.role === "TRAINER";

    if (!isPrivileged) {
      const [batchStudents, enrollments] = await Promise.all([
        prisma.batchStudent.findMany({
          where: { userId: session.userId },
          select: { batchId: true },
        }),
        prisma.enrollment.findMany({
          where: { userId: session.userId, status: "ACTIVE" },
          select: { batchId: true },
        }),
      ]);
      studentBatchIds = Array.from(
        new Set([
          ...batchStudents.map((b) => b.batchId),
          ...(enrollments.map((e) => e.batchId).filter(Boolean) as string[]),
        ])
      );
    }

    const hasFolderAccess = (folder: { batchIds: string[]; studentIds: string[] }) => {
      if (isPrivileged) return true;
      const noRestrictions = folder.batchIds.length === 0 && folder.studentIds.length === 0;
      if (noRestrictions) return true;
      if (folder.studentIds.includes(session.userId)) return true;
      if (folder.batchIds.some((bId) => studentBatchIds.includes(bId))) return true;
      return false;
    };

    // If a specific LMS DriveFolder is requested
    if (folderId && folderId !== "root") {
      const folder = await prisma.driveFolder.findUnique({
        where: { id: folderId },
      });

      if (folder && hasFolderAccess(folder)) {
        let folderFiles = Array.isArray(folder.files) ? (folder.files as any[]) : [];
        if (search) {
          folderFiles = folderFiles.filter((f: any) =>
            f?.name?.toLowerCase().includes(search)
          );
        }
        return NextResponse.json({
          success: true,
          data: {
            isConfigured: true,
            rootFolderId: "root",
            rootFolderName: "Drive Archive",
            currentFolder: { id: folder.id, name: folder.name },
            items: folderFiles,
          },
        });
      }
    }

    // Root view: list all accessible DriveFolders
    const allFolders = await prisma.driveFolder.findMany({
      orderBy: { createdAt: "desc" },
    });

    const accessibleFolders = allFolders
      .filter(hasFolderAccess)
      .filter((f) => !search || f.name.toLowerCase().includes(search))
      .map((f) => ({
        id: f.id,
        name: f.name,
        mimeType: "application/vnd.google-apps.folder",
        isFolder: true,
        size: `${Array.isArray(f.files) ? f.files.length : 0} videos`,
      }));

    return NextResponse.json({
      success: true,
      data: {
        isConfigured: true,
        rootFolderId: "root",
        rootFolderName: "Drive Archive",
        currentFolder: { id: "root", name: "Drive Archive" },
        items: accessibleFolders,
      },
    });
  } catch (err: any) {
    console.error("Student Drive fetch error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Failed to load Google Drive lectures",
      },
      { status: 500 }
    );
  }
}
