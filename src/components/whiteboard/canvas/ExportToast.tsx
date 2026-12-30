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
      data-export-skip="true"
      role="status"
      aria-live="polite"
      className="wb-export-toast"
      style={{
        position: "fixed",
        bottom: "calc(22px + var(--sai-bottom, 0px))",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10050,
        maxWidth: "min(calc(100vw - 16px), 460px)",
        maxHeight: "min(calc(100dvh - 24px), 180px)",
        overflowY: "auto",
        boxSizing: "border-box",
        background: "#ffffff",
        border: "1px solid #bbf7d0",
        borderRadius: "var(--wb-radius-lg, 16px)",
        boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)",
        padding: "calc(var(--wb-gap-sm, 6px) + 4px) var(--wb-card-pad, 14px)",
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "var(--wb-gap-md, 10px)",
        fontFamily: "var(--font-sans, system-ui, -apple-system, sans-serif)",
      }}
    >
      <CheckCircle2
        style={{
          width: "var(--wb-icon-md, 18px)",
          height: "var(--wb-icon-md, 18px)",
          color: "#16a34a",
          flexShrink: 0,
        }}
      />

      <div
        onClick={canOpenLocation ? () => void handleOpen() : undefined}
        style={{
          flex: "1 1 132px",
          minWidth: 0,
          cursor: canOpenLocation ? "pointer" : "default",
        }}
      >
        <div
          style={{
            fontSize: "var(--wb-font-md, 13.5px)",
            lineHeight: 1.35,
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
            fontSize: "var(--wb-font-xs, 11px)",
            lineHeight: 1.35,
            color: "#475569",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginTop: 2,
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
            justifyContent: "center",
            gap: "var(--wb-gap-sm, 6px)",
            minHeight: "var(--wb-btn-h-sm, 26px)",
            padding: "0 10px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
            color: "#1d4ed8",
            fontSize: "var(--wb-font-sm, 12.5px)",
            fontWeight: 600,
            cursor: "pointer",
            flexShrink: 0,
            whiteSpace: "nowrap",
            boxSizing: "border-box",
          }}
        >
          <FolderOpen
            style={{
              width: "var(--wb-icon-sm, 15px)",
              height: "var(--wb-icon-sm, 15px)",
              flexShrink: 0,
            }}
          />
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
          minWidth: "var(--wb-btn-h-sm, 26px)",
          minHeight: "var(--wb-btn-h-sm, 26px)",
          padding: 4,
          borderRadius: "var(--wb-radius-sm, 8px)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxSizing: "border-box",
        }}
      >
        <X
          style={{
            width: "var(--wb-icon-sm, 15px)",
            height: "var(--wb-icon-sm, 15px)",
          }}
        />
      </button>
    </div>
  );
}
