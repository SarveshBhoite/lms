"use client";

import { useState, useEffect } from "react";
import {
  Folder,
  FolderPlus,
  HardDrive,
  Play,
  Trash2,
  Users,
  ChevronLeft,
  Check,
  X,
  Search,
  Loader2,
  Shield,
} from "lucide-react";

interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string | null;
}

interface DriveFolderItem {
  id: string;
  name: string;
  batchIds: string[];
  studentIds: string[];
  files: DriveFileItem[];
}

interface BatchOption {
  id: string;
  name: string;
  course?: { title: string } | null;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
}

export default function AdminDriveFoldersManager({
  accessToken,
  onWatchVideo,
  onToast,
}: {
  accessToken?: string | null;
  onWatchVideo: (file: DriveFileItem) => void;
  onToast: (type: "success" | "error", text: string) => void;
}) {
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [creating, setCreating] = useState(false);

  // Access Modal State
  const [accessModalFolder, setAccessModalFolder] = useState<DriveFolderItem | null>(null);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [savingAccess, setSavingAccess] = useState(false);

  const fetchFolders = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/drive-folders");
      const json = await res.json();
      if (json.success && json.data) {
        setFolders(json.data.folders || []);
        setBatches(json.data.batches || []);
        setStudents(json.data.students || []);
      }
    } catch (err) {
      console.error("Failed to fetch drive folders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, []);

  const activeFolder = folders.find((f) => f.id === activeFolderId) || null;

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/drive-folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newFolderName.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to create folder");
      }
      setFolders((prev) => [json.data, ...prev]);
      setNewFolderName("");
      onToast("success", `Folder "${json.data.name}" created!`);
    } catch (err: any) {
      onToast("error", err.message || "Failed to create folder");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteFolder = async (folder: DriveFolderItem) => {
    if (!confirm(`Delete folder "${folder.name}"? (This only removes it from the LMS, not from your Google Drive.)`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/drive-folders?id=${folder.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to delete folder");
      setFolders((prev) => prev.filter((f) => f.id !== folder.id));
      if (activeFolderId === folder.id) setActiveFolderId(null);
      onToast("success", `Folder "${folder.name}" deleted`);
    } catch (err: any) {
      onToast("error", err.message || "Failed to delete folder");
    }
  };

  const handlePickVideosForFolder = () => {
    if (!activeFolder) return;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
    if (!apiKey || !accessToken) {
      onToast("error", "Google Picker API key or Drive token missing.");
      return;
    }

    const openPicker = () => {
      const g = (window as any).google;
      if (!g?.picker) return;
      const view = new g.picker.DocsView()
        .setIncludeFolders(true)
        .setSelectFolderEnabled(false);

      const picker = new g.picker.PickerBuilder()
        .addView(view)
        .enableFeature(g.picker.Feature.MULTISELECT_ENABLED)
        .setAppId("707637680437")
        .setOAuthToken(accessToken)
        .setDeveloperKey(apiKey)
        .setCallback(async (data: any) => {
          if (data.action === g.picker.Action.PICKED && data.docs?.length > 0) {
            const pickedDocs = data.docs.filter(
              (d: any) => d.mimeType !== "application/vnd.google-apps.folder"
            );
            if (pickedDocs.length === 0) return;

            const newItems: DriveFileItem[] = pickedDocs.map((d: any) => ({
              id: d.id,
              name: d.name,
              mimeType: d.mimeType,
              size: d.sizeBytes ? String(d.sizeBytes) : null,
            }));

            try {
              const res = await fetch("/api/admin/drive-folders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: activeFolder.id, addFiles: newItems }),
              });
              const json = await res.json();
              if (!res.ok || !json.success) throw new Error(json.error || "Failed to add videos");
              setFolders((prev) =>
                prev.map((f) => (f.id === activeFolder.id ? json.data : f))
              );
              onToast(
                "success",
                `Added ${newItems.length} video${newItems.length > 1 ? "s" : ""} to "${activeFolder.name}"`
              );
            } catch (err: any) {
              onToast("error", err.message || "Failed to save videos to folder");
            }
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
  };

  const handleRemoveFile = async (fileId: string) => {
    if (!activeFolder) return;
    try {
      const res = await fetch("/api/admin/drive-folders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeFolder.id, removeFileId: fileId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to remove video");
      setFolders((prev) =>
        prev.map((f) => (f.id === activeFolder.id ? json.data : f))
      );
      onToast("success", "Video removed from folder");
    } catch (err: any) {
      onToast("error", err.message || "Failed to remove video");
    }
  };

  const openAccessModal = (folder: DriveFolderItem) => {
    setAccessModalFolder(folder);
    setSelectedBatchIds(folder.batchIds || []);
    setSelectedStudentIds(folder.studentIds || []);
    setStudentSearch("");
  };

  const handleSaveAccess = async () => {
    if (!accessModalFolder) return;
    setSavingAccess(true);
    try {
      const res = await fetch("/api/admin/drive-folders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: accessModalFolder.id,
          batchIds: selectedBatchIds,
          studentIds: selectedStudentIds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to update access");
      setFolders((prev) =>
        prev.map((f) => (f.id === accessModalFolder.id ? json.data : f))
      );
      setAccessModalFolder(null);
      onToast("success", `Updated access permissions for "${accessModalFolder.name}"`);
    } catch (err: any) {
      onToast("error", err.message || "Failed to save access permissions");
    } finally {
      setSavingAccess(false);
    }
  };

  const formatAccessLabel = (folder: DriveFolderItem) => {
    const bCount = folder.batchIds?.length || 0;
    const sCount = folder.studentIds?.length || 0;
    if (bCount === 0 && sCount === 0) return "All Enrolled Students";
    const parts = [];
    if (bCount > 0) parts.push(`${bCount} Batch${bCount > 1 ? "es" : ""}`);
    if (sCount > 0) parts.push(`${sCount} Student${sCount > 1 ? "s" : ""}`);
    return parts.join(" • ");
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Folder className="w-4 h-4 text-[#7C248C]" />
            <span>LMS Drive Folders & Student Access Control</span>
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Create folders, pick Google Drive videos into them, and control which batches or specific students can access each folder.
          </p>
        </div>

        {!activeFolder && (
          <form onSubmit={handleCreateFolder} className="flex items-center gap-2">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder name..."
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/30"
            />
            <button
              type="submit"
              disabled={creating || !newFolderName.trim()}
              className="px-4 py-2 rounded-xl jvm-gradient-bg text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderPlus className="w-3.5 h-3.5" />}
              <span>Create Folder</span>
            </button>
          </form>
        )}
      </div>

      {loading ? (
        <div className="py-10 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading LMS Drive Folders...</span>
        </div>
      ) : activeFolder ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <h5 className="font-extrabold text-slate-900 text-sm">{activeFolder.name}</h5>
                <p className="text-[11px] text-slate-500 font-mono">
                  {Array.isArray(activeFolder.files) ? activeFolder.files.length : 0} videos • Access: {formatAccessLabel(activeFolder)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAccessModal(activeFolder)}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-purple-600" />
                <span>Manage Access</span>
              </button>
              <button
                type="button"
                onClick={handlePickVideosForFolder}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Add Videos from Drive</span>
              </button>
            </div>
          </div>

          {!Array.isArray(activeFolder.files) || activeFolder.files.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs">
              No videos in this folder yet. Click <strong>Add Videos from Drive</strong> to select videos from Google Drive.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeFolder.files.map((file) => (
                <div
                  key={file.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white hover:shadow-md transition flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#7C248C] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-xs truncate" title={file.name}>
                        {file.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {file.size ? `${(Number(file.size) / (1024 * 1024)).toFixed(1)} MB` : "Drive Video"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onWatchVideo(file)}
                      className="flex-1 py-1.5 rounded-xl bg-purple-50 hover:bg-[#7C248C] text-[#7C248C] hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Watch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(file.id)}
                      className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white transition cursor-pointer"
                      title="Remove from folder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : folders.length === 0 ? (
        <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs">
          No LMS Drive folders created yet. Create a folder above to organize your Google Drive videos for students!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {folders.map((folder) => (
            <div
              key={folder.id}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:shadow-md transition flex flex-col justify-between gap-3"
            >
              <div
                onClick={() => setActiveFolderId(folder.id)}
                className="flex items-start gap-3 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-purple-100 text-[#7C248C] flex items-center justify-center shrink-0">
                  <Folder className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h5 className="font-extrabold text-slate-900 text-sm truncate">{folder.name}</h5>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {Array.isArray(folder.files) ? folder.files.length : 0} videos
                  </p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                    <Users className="w-3 h-3 text-purple-600" />
                    {formatAccessLabel(folder)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setActiveFolderId(folder.id)}
                  className="flex-1 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-purple-300 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Open Folder
                </button>
                <button
                  type="button"
                  onClick={() => openAccessModal(folder)}
                  className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition cursor-pointer"
                  title="Manage Batch & Student Access"
                >
                  Access
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFolder(folder)}
                  className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white transition cursor-pointer"
                  title="Delete Folder"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Access Control Modal */}
      {accessModalFolder && (
        <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-sm">Folder Access: {accessModalFolder.name}</h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Leave both empty to allow all enrolled students, or select specific batches / students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalFolder(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Batches */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Allowed Batches ({selectedBatchIds.length})
                  </label>
                  {selectedBatchIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedBatchIds([])}
                      className="text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Clear Batches
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {batches.map((b) => {
                    const checked = selectedBatchIds.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          setSelectedBatchIds((prev) =>
                            checked ? prev.filter((id) => id !== b.id) : [...prev, b.id]
                          )
                        }
                        className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition cursor-pointer ${
                          checked
                            ? "bg-purple-50 border-purple-400 text-purple-900 font-bold"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <span className="truncate">{b.name}</span>
                        {checked && <Check className="w-3.5 h-3.5 text-purple-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specific Students */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Specific Students ({selectedStudentIds.length})
                  </label>
                  {selectedStudentIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Clear Students
                    </button>
                  )}
                </div>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search student by name or email..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {students
                    .filter(
                      (s) =>
                        !studentSearch.trim() ||
                        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                        s.email.toLowerCase().includes(studentSearch.toLowerCase())
                    )
                    .map((s) => {
                      const checked = selectedStudentIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setSelectedStudentIds((prev) =>
                              checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                            )
                          }
                          className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition cursor-pointer ${
                            checked
                              ? "bg-pink-50 border-[#E01E6A] text-slate-900 font-bold"
                              : "bg-slate-50 border-slate-200 text-slate-700"
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate">{s.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{s.email}</div>
                          </div>
                          {checked && <Check className="w-3.5 h-3.5 text-[#E01E6A] shrink-0" />}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAccessModalFolder(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAccess}
                disabled={savingAccess}
                className="px-5 py-2 rounded-xl jvm-gradient-bg text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingAccess && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Access</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
