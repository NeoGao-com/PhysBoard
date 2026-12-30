"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  getRealWorldItem,
  getRecentRealWorldIds,
  REALWORLD_CATEGORIES,
  RealWorldArtItem,
  RealWorldCategory,
  recordRecentRealWorldId,
  searchRealWorldCatalog,
} from "@/lib/geometry/realworld-art";

export interface RealWorldDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectIcon: (item: RealWorldArtItem) => void;
  onSelectPicture?: (picture: { src: string; ratio: number }) => void;
}

/**
 * Searchable 100-item Real-World SVG Object Drawer (`[data-wb-drawer="realworld"]`, `.wb-realworld-drawer`, `data-testid="realworld-drawer"`).
 */
export const RealWorldDrawer: React.FC<RealWorldDrawerProps> = (props) => {
  if (!props.open) return null;
  return <RealWorldDrawerContent {...props} />;
};

const RealWorldDrawerContent: React.FC<RealWorldDrawerProps> = ({
  onClose,
  onSelectIcon,
  onSelectPicture,
}) => {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<RealWorldCategory | "all">("all");
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentRealWorldIds());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredItems = useMemo(
    () => searchRealWorldCatalog(query, activeCategory),
    [query, activeCategory]
  );

  const groupedSections = useMemo(() => {
    return REALWORLD_CATEGORIES.map((cat) => ({
      ...cat,
      items: filteredItems.filter((item) => item.group === cat.id),
    })).filter((sec) => sec.items.length > 0);
  }, [filteredItems]);

  const recentItems = useMemo(
    () => recentIds.map((id) => getRealWorldItem(id)),
    [recentIds]
  );

  const handleChooseItem = (item: RealWorldArtItem) => {
    const nextRecent = recordRecentRealWorldId(item.id);
    setRecentIds(nextRecent);
    onSelectIcon(item);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onSelectPicture) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const ratio =
          img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
        onSelectPicture({ src, ratio });
        onClose();
      };
      img.onerror = () => {
        onSelectPicture({ src, ratio: 1 });
        onClose();
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <aside
      data-wb-drawer="realworld"
      data-wb-thing-library="true"
      data-testid="realworld-drawer"
      className="wb-realworld-drawer"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      }}
      style={{
        position: "fixed",
        top: "calc(56px + env(safe-area-inset-top, 0px))",
        right: 8,
        width: "min(calc(100vw - 16px), 440px)",
        maxWidth: "min(calc(100vw - 16px), 440px)",
        height: "calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))",
        maxHeight: "min(calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)), 820px)",
        boxSizing: "border-box",
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "var(--wb-radius-lg, 16px)",
        boxShadow: "0 14px 36px rgba(15, 23, 42, 0.16)",
        zIndex: 75,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <style>{`
        @media (max-width: 640px) {
          [data-wb-drawer="realworld"] .wb-rw-tabs {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
        }
        @media (max-height: 780px) {
          [data-wb-drawer="realworld"] .wb-rw-header {
            padding: 8px 12px !important;
          }
          [data-wb-drawer="realworld"] .wb-rw-controls {
            padding: 0 12px 6px !important;
            gap: 5px !important;
          }
        }
        @media (max-width: 374px) {
          [data-wb-drawer="realworld"] .wb-rw-grid {
            grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)) !important;
          }
        }
      `}</style>
      {/* Header */}
      <div
        className="wb-rw-header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "var(--wb-card-pad, 14px)",
          flexShrink: 0,
        }}
      >
        <h2 style={{ margin: 0, fontSize: "var(--wb-font-lg, 15.5px)", fontWeight: 700, color: "#0f172a" }}>
          Chọn vật
        </h2>
        <button
          type="button"
          title="Đóng"
          onClick={onClose}
          style={{
            border: "none",
            background: "transparent",
            fontSize: "var(--wb-font-lg, 15.5px)",
            color: "#64748b",
            cursor: "pointer",
            minWidth: "var(--wb-btn-h, 32px)",
            minHeight: "var(--wb-btn-h, 32px)",
            borderRadius: "var(--wb-radius-sm, 8px)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
      </div>

      {/* Search + Custom Image Upload */}
      <div className="wb-rw-controls" style={{ padding: "0 var(--wb-card-pad, 14px) var(--wb-gap-md, 10px)", display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)", flexShrink: 0 }}>
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm: cây, tháp, thuyền, người..."
          style={{
            width: "100%",
            boxSizing: "border-box",
            height: "var(--wb-btn-h-lg, 38px)",
            padding: "0 12px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: "1.5px solid #1e293b",
            fontSize: "var(--wb-font-md, 13.5px)",
            outline: "none",
            color: "#0f172a",
            background: "#ffffff",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: "var(--wb-gap-sm, 6px)", flexWrap: "wrap" }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              minHeight: "var(--wb-btn-h, 32px)",
              padding: "0 11px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              color: "#0f172a",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            📷 Tải ảnh của mình
          </button>
          <span style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b" }}>
            khi không có vật cần dùng
          </span>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Danh mục vật thể thực tế"
          className="wb-rw-tabs"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--wb-gap-sm, 6px)",
            paddingTop: 2,
          }}
        >
          <button
            type="button"
            role="tab"
            className="wb-category-tab"
            aria-selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
            style={{
              minHeight: "var(--wb-btn-h-sm, 26px)",
              padding: "3px 10px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #e2e8f0",
              background: activeCategory === "all" ? "#e8f0fe" : "#f8fafc",
              color: activeCategory === "all" ? "#1a56db" : "#475569",
              fontSize: "var(--wb-font-xs, 11px)",
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Tất cả
          </button>
          {REALWORLD_CATEGORIES.map((cat) => {
            const selected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                className="wb-category-tab"
                aria-selected={selected}
                onClick={() => setActiveCategory(cat.id)}
                style={{
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  padding: "3px 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #e2e8f0",
                  background: selected ? "#e8f0fe" : "#f8fafc",
                  color: selected ? "#1a56db" : "#475569",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Catalog */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          padding: "4px var(--wb-card-pad, 14px) var(--wb-card-pad, 14px)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--wb-gap-lg, 14px)",
        }}
      >
        {/* Recent Strip */}
        {!query && activeCategory === "all" && recentItems.length > 0 && (
          <div>
            <div
              style={{
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 700,
                color: "#64748b",
                letterSpacing: "0.04em",
                marginBottom: "var(--wb-gap-sm, 6px)",
              }}
            >
              DÙNG GẦN ĐÂY
            </div>
            <div
              className="wb-rw-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(78px, 1fr))",
                gap: "var(--wb-gap-sm, 6px)",
              }}
            >
              {recentItems.map((item) => (
                <ArtTile key={`rec-${item.id}`} item={item} onClick={() => handleChooseItem(item)} />
              ))}
            </div>
          </div>
        )}

        {/* Category Groups */}
        {groupedSections.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "#64748b", fontSize: "var(--wb-font-sm, 12.5px)" }}>
            Không tìm thấy vật nào khớp với “{query}”.
          </div>
        ) : (
          groupedSections.map((sec) => (
            <div key={sec.id}>
              <div
                style={{
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  color: "#64748b",
                  letterSpacing: "0.04em",
                  marginBottom: "var(--wb-gap-sm, 6px)",
                }}
              >
                {sec.label}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(78px, 1fr))",
                  gap: "var(--wb-gap-sm, 6px)",
                }}
              >
                {sec.items.map((item) => (
                  <ArtTile key={item.id} item={item} onClick={() => handleChooseItem(item)} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

interface ArtTileProps {
  item: RealWorldArtItem;
  onClick: () => void;
}

const ArtTile: React.FC<ArtTileProps> = ({ item, onClick }) => (
  <button
    type="button"
    data-wb-art-id={item.id}
    title={item.name}
    onClick={onClick}
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      padding: "8px 4px",
      borderRadius: "var(--wb-radius-sm, 8px)",
      border: "1px solid #e2e8f0",
      background: "#ffffff",
      cursor: "pointer",
      minHeight: 72,
      boxSizing: "border-box",
    }}
  >
    <svg
      width={30}
      height={30}
      viewBox="0 0 32 32"
      style={{ flexShrink: 0 }}
      dangerouslySetInnerHTML={{ __html: item.svg }}
    />
    <span
      style={{
        fontSize: "var(--wb-font-xs, 11px)",
        color: "#1e293b",
        fontWeight: 500,
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
    >
      {item.name}
    </span>
  </button>
);
