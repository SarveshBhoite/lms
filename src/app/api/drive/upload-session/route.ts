import { NextRequest, NextResponse } from "next/server";
import { requireTrainerOrAdmin, handleApiError } from "@/lib/rbac";
import { getValidDriveAccessToken } from "@/lib/googleDrive";

// POST: Initiates a Google Drive Resumable Upload session (and optionally creates a new folder)
export async function POST(req: NextRequest) {
  try {
    await requireTrainerOrAdmin();
    const body = await req.json();
    const { fileName, mimeType, folderId, newFolderName } = body;

    if (!fileName) {
      return NextResponse.json(
        { success: false, error: "fileName is required" },
        { status: 400 }
      );
    }

    const tokenInfo = await getValidDriveAccessToken();
    if (!tokenInfo?.accessToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Institution Google Drive is not connected. Please connect Google Drive in Admin -> Recorded Lectures first.",
        },
        { status: 400 }
      );
    }

    let targetFolderId: string | undefined =
      folderId && folderId !== "root" ? folderId : undefined;

    // Create a new folder in Google Drive if requested
    if (newFolderName && String(newFolderName).trim()) {
      const folderRes = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenInfo.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: String(newFolderName).trim(),
          mimeType: "application/vnd.google-apps.folder",
          ...(targetFolderId ? { parents: [targetFolderId] } : {}),
        }),
      });

      if (!folderRes.ok) {
        const errText = await folderRes.text();
        return NextResponse.json(
          { success: false, error: `Failed to create Drive folder: ${errText}` },
          { status: folderRes.status }
        );
      }

      const folderData = await folderRes.json();
      targetFolderId = folderData.id;
    }

    // Initiate Resumable Upload session
    const origin = req.headers.get("origin") || "";
    const initHeaders: Record<string, string> = {
      Authorization: `Bearer ${tokenInfo.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": mimeType || "video/mp4",
    };
    if (origin) {
      initHeaders["Origin"] = origin;
    }

    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
      {
        method: "POST",
        headers: initHeaders,
        body: JSON.stringify({
          name: fileName,
          ...(targetFolderId ? { parents: [targetFolderId] } : {}),
        }),
      }
    );

    if (!initRes.ok) {
      const errText = await initRes.text();
      return NextResponse.json(
        { success: false, error: `Failed to start Drive upload: ${errText}` },
        { status: initRes.status }
      );
    }

    const uploadUrl = initRes.headers.get("location");
    if (!uploadUrl) {
      return NextResponse.json(
        { success: false, error: "Google Drive did not return a resumable upload URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        uploadUrl,
        accessToken: tokenInfo.accessToken,
        folderId: targetFolderId || "root",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
