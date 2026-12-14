"use client";

import { useState } from "react";
import {
  Upload,
  FolderPlus,
  Folder,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Video,
} from "lucide-react";

export interface UploadedDriveVideo {
  id: string;
  name: string;
  url: string;
  streamUrl: string;
  folderId: string;
}

export default function GoogleDriveVideoUploader({
  multiple = true,
  onUploaded,
  compact = false,
}: {
  multiple?: boolean;
  onUploaded: (videos: UploadedDriveVideo[]) => void;
  compact?: boolean;
}) {
  const [targetFolder, setTargetFolder] = useState<{ id: string; name: string }>({
    id: "root",
    name: "Drive Root",
  });
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFileName, setCurrentFileName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePickDriveFolder = async () => {
    setErrorMsg(null);
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
    if (!apiKey) {
      setErrorMsg("Google Picker API key is not configured.");
      return;
    }

    try {
      const res = await fetch("/api/admin/google-drive");
      const json = await res.json();
      const accessToken = json?.data?.accessToken;
      if (!accessToken) {
        setErrorMsg("Google Drive is not connected. Connect it in Admin -> Recorded Lectures.");
        return;
      }

      const openPicker = () => {
        const g = (window as any).google;
        if (!g?.picker) return;
        const view = new g.picker.DocsView(g.picker.ViewId.FOLDERS)
          .setIncludeFolders(true)
          .setSelectFolderEnabled(true);

        const picker = new g.picker.PickerBuilder()
          .addView(view)
          .setAppId("707637680437")
          .setOAuthToken(accessToken)
          .setDeveloperKey(apiKey)
          .setCallback((data: any) => {
            if (data.action === g.picker.Action.PICKED && data.docs?.length > 0) {
              const picked = data.docs[0];
              setTargetFolder({ id: picked.id, name: picked.name });
              setShowNewFolderInput(false);
              setNewFolderName("");
            }
          })
          .build();
        picker.setVisible(true);
      };

      if ((window as any).google?.picker) {
        openPicker();
      } else {
        const script = document.createElement("script");
        script.src = "https://apis.google.com/js/api.js";
        script.onload = () => {
          (window as any).gapi.load("picker", openPicker);
        };
        document.body.appendChild(script);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to open Drive folder picker");
    }
  };

  const uploadSingleFile = (file: File, folderIdToUse: string, createFolderName?: string): Promise<UploadedDriveVideo> => {
    return new Promise(async (resolve, reject) => {
      try {
        const sessionRes = await fetch("/api/drive/upload-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || "video/mp4",
            folderId: folderIdToUse,
            newFolderName: createFolderName || undefined,
          }),
        });
        const sessionJson = await sessionRes.json();
        if (!sessionRes.ok || !sessionJson.success) {
          throw new Error(sessionJson.error || "Failed to initiate Drive upload");
        }

        const { uploadUrl, folderId: resolvedFolderId } = sessionJson.data;

        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadUrl, true);
        xhr.setRequestHeader("Content-Type", file.type || "video/mp4");

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const resp = JSON.parse(xhr.responseText);
            const fileId = resp.id;
            resolve({
              id: fileId,
              name: resp.name || file.name,
              url: `https://drive.google.com/file/d/${fileId}/view`,
              streamUrl: `/api/drive/stream/${fileId}`,
              folderId: resolvedFolderId,
            });
          } else {
            reject(new Error(`Google Drive upload failed (${xhr.status})`));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during Google Drive upload"));
        xhr.send(file);
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const uploadedResults: UploadedDriveVideo[] = [];

    try {
      let currentFolderId = targetFolder.id;
      let folderToCreate = showNewFolderInput && newFolderName.trim() ? newFolderName.trim() : undefined;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setCurrentFileName(`${file.name} (${i + 1}/${files.length})`);
        setProgress(0);

        const result = await uploadSingleFile(file, currentFolderId, i === 0 ? folderToCreate : undefined);
        // Reuse newly created folder for subsequent files in multi-select
        currentFolderId = result.folderId;
        if (i === 0 && folderToCreate) {
          setTargetFolder({ id: result.folderId, name: folderToCreate });
          setShowNewFolderInput(false);
          setNewFolderName("");
        }
        uploadedResults.push(result);
      }

      setSuccessMsg(`Uploaded ${uploadedResults.length} video${uploadedResults.length > 1 ? "s" : ""} to Google Drive!`);
      onUploaded(uploadedResults);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload video to Google Drive");
    } finally {
      setUploading(false);
      setProgress(0);
      setCurrentFileName("");
      e.target.value = "";
    }
  };

  return (
    <div className={`rounded-2xl border border-purple-200/80 bg-purple-50/40 ${compact ? "p-3" : "p-4"} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
          <Video className="w-4 h-4 text-[#7C248C]" />
          <span>Upload Video to Google Drive</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center gap-1">
            <Folder className="w-3 h-3 text-purple-600" />
            {targetFolder.name}
          </span>
          <button
            type="button"
            onClick={handlePickDriveFolder}
            disabled={uploading}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-purple-300 text-slate-700 cursor-pointer"
          >
            Pick Folder
          </button>
          <button
            type="button"
            onClick={() => setShowNewFolderInput(!showNewFolderInput)}
            disabled={uploading}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-purple-300 text-purple-700 flex items-center gap-1 cursor-pointer"
          >
            <FolderPlus className="w-3 h-3" />
            New Folder
          </button>
        </div>
      </div>

      {showNewFolderInput && (
        <input
          type="text"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          placeholder="New Google Drive folder name..."
          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30"
        />
      )}

      <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border-2 border-dashed border-purple-300 hover:border-[#7C248C] bg-white text-xs font-bold text-[#7C248C] cursor-pointer transition">
        <input
          type="file"
          accept="video/*"
          multiple={multiple}
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Uploading {currentFileName} ({progress}%)</span>
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            <span>{multiple ? "Select Video(s) to Upload to Drive" : "Select Video to Upload to Drive"}</span>
          </>
        )}
      </label>

      {errorMsg && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-600 font-semibold">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}
