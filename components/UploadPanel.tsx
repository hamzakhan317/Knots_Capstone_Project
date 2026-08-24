"use client";

import { ChangeEvent, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";

type UploadPanelProps = {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void | Promise<void>;
};

export function UploadPanel({
  open,
  onClose,
  onUploaded,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const selectedFile = event.target.files?.[0];

    setError("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    const isTxt =
      selectedFile.type === "text/plain" ||
      selectedFile.name.toLowerCase().endsWith(".txt");

    if (!isPdf && !isTxt) {
      setError("Only PDF and TXT files are supported.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    const maxSize = 4 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
      setError("File is too large. Maximum size is 4 MB.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  }

  async function uploadFile() {
    if (!file || uploading) {
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      /*
       * IMPORTANT:
       *
       * Do NOT directly use:
       *
       * await response.json()
       *
       * because the API may return 201 with an empty body.
       *
       * Read the response as text first.
       */
      const responseText = await response.text();

      let data: Record<string, unknown> = {};

      if (responseText.trim()) {
        try {
          data = JSON.parse(responseText);
        } catch {
          /*
           * Server returned something that isn't JSON.
           * Keep the raw response for debugging.
           */
          console.error(
            "Upload API returned non-JSON:",
            responseText,
          );
        }
      }

      if (!response.ok) {
        const serverError =
          typeof data.error === "string"
            ? data.error
            : responseText.trim() ||
              `Upload failed with status ${response.status}.`;

        throw new Error(serverError);
      }

      /*
       * Upload succeeded.
       */
      console.log("Document uploaded successfully.");

      /*
       * Refresh the document list in Dashboard.
       */
      await onUploaded();

      /*
       * Reset the panel.
       */
      setFile(null);
      setError("");

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      onClose();
    } catch (error) {
      console.error(
        "upload_document_error",
        error,
      );

      setError(
        error instanceof Error
          ? error.message
          : "Unable to upload document.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    if (uploading) {
      return;
    }

    setFile(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }

    onClose();
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#0b0e14] shadow-2xl">
        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-white/5 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Add knowledge
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Upload a PDF or TXT file.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* BODY */}

        <div className="p-6">
          {/* DROP / SELECT AREA */}

          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-violet-400/30 bg-violet-500/[.03] px-6 py-10 text-center transition hover:border-violet-400/50 hover:bg-violet-500/[.06] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/10 text-violet-300">
              <Upload className="h-7 w-7" />
            </div>

            {file ? (
              <>
                <div className="max-w-full truncate text-sm font-medium text-white">
                  {file.name}
                </div>

                <div className="mt-1 text-xs text-slate-600">
                  PDF or TXT · max 4 MB
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-medium text-white">
                  Choose a document
                </div>

                <div className="mt-1 text-xs text-slate-600">
                  PDF or TXT · max 4 MB
                </div>
              </>
            )}
          </button>

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* SELECTED FILE */}

          {file && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/5 bg-white/[.02] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                <FileText className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">
                  {file.name}
                </div>

                <div className="mt-1 text-xs text-slate-600">
                  {(file.size / 1024).toFixed(0)} KB
                </div>
              </div>

              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setFile(null);

                  if (inputRef.current) {
                    inputRef.current.value = "";
                  }
                }}
                className="rounded-lg p-2 text-slate-600 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ERROR */}

          {error && (
            <div className="mt-4 rounded-lg border border-red-400/10 bg-red-400/5 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* UPLOAD BUTTON */}

          <button
            type="button"
            onClick={uploadFile}
            disabled={!file || uploading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-4 text-base font-medium text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Uploading & indexing...
              </>
            ) : (
              <>
                <Upload className="h-5 w-5" />
                Upload & index
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}