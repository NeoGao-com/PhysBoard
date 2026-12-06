"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FolderOpen, X } from "lucide-react";
import {
  FILE_EXPORTED_EVENT,
  openExportedFileLocation,
  type ExportedFileInfo,
} from "@/lib/io/export";

export function ExportToast() {
  const [info, setInfo] = useState<ExportedFileInfo | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  useEffect(() => {
    let timer: number | null = null;
    const onExported = (e: Event) => {
      const detail = (e as CustomEvent<ExportedFileInfo>).detail;
      if (!detail) return;
      setInfo(detail);
      setOpenError(null);
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setInfo(null);
      }, 9000);
    };
    window.addEventListener(FILE_EXPORTED_EVENT, onExported);
    return () => {
      window.removeEventListener(FILE_EXPORTED_EVENT, onExported);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);

  if (!info) return null;

  const canOpenLocation = info.platform === "tauri" || info.platform === "android";

  const handleOpen = async () => {
    if (!canOpenLocation) return;
    try {
      await openExportedFileLocation(info);
    } catch (err) {
      setOpenError(err instanceof Error ? err.message : "Không thể mở vị trí lưu tệp.");
    }
  };

  return (
    <div
      data-wb-export-toast="true"
      style={{
        position: "fixed",
        bottom: 22,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10050,
        maxWidth: "min(92vw, 460px)",
        background: "#ffffff",
        border: "1px solid #bbf7d0",
        borderRadius: 14,
        boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)",
        padding: "10px 12px",
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <CheckCircle2 size={20} style={{ color: "#16a34a", flexShrink: 0 }} />

      <div
        onClick={canOpenLocation ? () => void handleOpen() : undefined}
        style={{
          flex: 1,
          minWidth: 0,
          cursor: canOpenLocation ? "pointer" : "default",
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: "#0f172a",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          Đã lưu: {info.filename}
        </div>
        <div
          style={{
            fontSize: 11.5,
            color: "#475569",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginTop: 1,
          }}
          title={info.locationLabel}
        >
          {openError ? openError : `Vị trí: ${info.locationLabel}`}
        </div>
      </div>

      {canOpenLocation && (
        <button
          type="button"
          onClick={() => void handleOpen()}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
            color: "#1d4ed8",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <FolderOpen size={14} />
          <span>{info.platform === "android" ? "Mở tệp" : "Mở vị trí"}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setInfo(null)}
        aria-label="Đóng thông báo"
        style={{
          border: "none",
          background: "transparent",
          color: "#94a3b8",
          cursor: "pointer",
          padding: 4,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}
