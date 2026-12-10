"use client";

import { useRef, useState, type FormEvent } from "react";
import type { DocumentCategory } from "@/modules/platform/types";
import { useWorkspaceStore } from "../workspace-store-provider";

interface PrivateDocumentsPanelProps {
  defaultCategory: DocumentCategory;
  heading: string;
  description: string;
  allowUpload: boolean;
  defaultRelatedRef?: string;
}

function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function PrivateDocumentsPanel({
  defaultCategory,
  heading,
  description,
  allowUpload,
  defaultRelatedRef = "",
}: PrivateDocumentsPanelProps) {
  const { documents, uploadDocument, getSignedDocumentUrl, removeDocument } =
    useWorkspaceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [relatedRef, setRelatedRef] = useState(defaultRelatedRef);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signedLinks, setSignedLinks] = useState<
    Record<string, { url: string; fileName: string }>
  >({});

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    if (!selectedFile) {
      setErrorMsg("Select a PDF, DOC, DOCX, PNG, or JPEG file (max 10 MB).");
      return;
    }

    setUploading(true);
    const res = await uploadDocument({
      file: selectedFile,
      category: defaultCategory,
      relatedRef,
    });
    setUploading(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setFeedback(
      `Uploaded ${res.record.fileName} (${res.record.referenceCode}) to private bucket ${res.record.bucket}.`,
    );
  };

  const handleRequestSignedUrl = async (docId: string, fileName: string) => {
    setErrorMsg(null);
    const res = await getSignedDocumentUrl(docId);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSignedLinks((prev) => ({
      ...prev,
      [docId]: { url: res.signedUrl, fileName },
    }));
  };

  return (
    <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
      <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
        <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
          {heading} ({documents.length})
        </h2>
        <p className="mt-0.5 text-xs text-[var(--ycs-color-muted)]">{description}</p>
      </div>

      {allowUpload && (
        <form
          onSubmit={handleUpload}
          className="grid gap-3 border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)]/50 px-6 py-4 text-xs sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor={`private-doc-file-${defaultCategory}`}
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Document file (PDF, DOC, DOCX, PNG, JPG · max 10 MB)
            </label>
            <input
              ref={fileInputRef}
              id={`private-doc-file-${defaultCategory}`}
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-2.5 py-1.5 text-xs text-[var(--ycs-color-primary)]"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor={`private-doc-ref-${defaultCategory}`}
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Related application or mandate ref
            </label>
            <input
              id={`private-doc-ref-${defaultCategory}`}
              type="text"
              value={relatedRef}
              onChange={(e) => setRelatedRef(e.target.value)}
              placeholder="e.g. YCS-APP-2026-412"
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1.5 text-xs"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
            >
              {uploading ? "Uploading..." : "Upload to Private Vault"}
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <div
          role="status"
          className="mx-6 mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-success)]"
        >
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mx-6 mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-danger)]"
        >
          {errorMsg}
        </div>
      )}

      {documents.length === 0 ? (
        <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
          No private documents uploaded in this workspace yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                <th className="px-6 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">File</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Size</th>
                <th className="px-4 py-3 font-semibold">Uploaded</th>
                <th className="px-6 py-3 text-right font-semibold">Signed Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ycs-color-border)]">
              {documents.map((doc) => {
                const signed = signedLinks[doc.id];
                return (
                  <tr key={doc.id} className="hover:bg-[var(--ycs-color-surface)]/70">
                    <td className="px-6 py-3 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {doc.referenceCode}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-[var(--ycs-color-primary)]">
                        {doc.fileName}
                      </span>
                      <span className="font-mono-tabular text-[var(--ycs-color-muted)]">
                        {doc.relatedRef} · {doc.ownerEmail}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                      {doc.category}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                      {formatBytesLabel(doc.sizeBytes)}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                      {doc.uploadedAt.slice(0, 10)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-3">
                        {signed ? (
                          <a
                            href={signed.url}
                            download={signed.fileName}
                            className="font-semibold text-[var(--ycs-color-success)] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            Download (5m URL)
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void handleRequestSignedUrl(doc.id, doc.fileName)
                            }
                            className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            Generate Signed URL
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void removeDocument(doc.id)}
                          className="font-semibold text-[var(--ycs-color-danger)] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
