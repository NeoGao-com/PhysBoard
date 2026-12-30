"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";
import {
  BOARD_FORMAT_OPTIONS,
  BOARD_PAGES_YMAP,
  readPageBoardConfig,
  writePageBoardConfig,
} from "@/lib/board/board-themes";

export interface PageState {
  current: number;
  count: number;
}

/**
 * Reads `{ current, count }` from Yjs `Y.Map("pages")` safely.
 */
export function getYjsPageState(doc: Y.Doc): PageState {
  const pagesMap = doc.getMap<number>("pages");
  const rawCount = pagesMap.get("count");
  const rawCur = pagesMap.get("cur");
  const count =
    typeof rawCount === "number" && Number.isFinite(rawCount) && rawCount >= 1
      ? Math.floor(rawCount)
      : 1;
  const cur =
    typeof rawCur === "number" && Number.isFinite(rawCur) && rawCur >= 1
      ? Math.min(count, Math.floor(rawCur))
      : 1;
  return { current: cur, count };
}

/**
 * Updates `cur` inside `Y.Map("pages")` atomically.
 */
export function setYjsCurrentPage(doc: Y.Doc, nextPage: number): void {
  const pagesMap = doc.getMap<number>("pages");
  const { count } = getYjsPageState(doc);
  const clamped = Math.max(1, Math.min(count, Math.floor(nextPage)));
  doc.transact(() => {
    pagesMap.set("count", count);
    pagesMap.set("cur", clamped);
  });
}

/**
 * Appends a new page inside `Y.Map("pages")` (`count + 1`, `cur = count + 1`).
 */
export function addYjsPage(doc: Y.Doc): PageState {
  const pagesMap = doc.getMap<number>("pages");
  const { count, current } = getYjsPageState(doc);
  const nextCount = count + 1;
  const currentConfig = readPageBoardConfig(doc, current);
  if (currentConfig.format === "a4_portrait" || currentConfig.format === "a4_landscape") {
    writePageBoardConfig(doc, nextCount, currentConfig);
  }
  doc.transact(() => {
    pagesMap.set("count", nextCount);
    pagesMap.set("cur", nextCount);
  });
  return { current: nextCount, count: nextCount };
}

/**
 * Deletes specified pages (1-based indices) and cleans up objects & boardConfigs cleanly.
 */
export function deleteYjsPages(doc: Y.Doc, pagesToDelete: number[]): PageState {
  const deleteSet = new Set(pagesToDelete.map((p) => Math.floor(p)).filter((p) => p >= 1));
  if (deleteSet.size === 0) return getYjsPageState(doc);

  const { count, current } = getYjsPageState(doc);
  if (count <= 1) return { count: 1, current: 1 };

  // Calculate new page mappings: for page k, what is its new index? (or 0 if deleted)
  const newPageMap = new Map<number, number>();
  let nextIdx = 1;
  for (let p = 1; p <= count; p++) {
    if (deleteSet.has(p)) {
      newPageMap.set(p, 0);
    } else {
      newPageMap.set(p, nextIdx);
      nextIdx++;
    }
  }

  const finalCount = Math.max(1, nextIdx - 1);

  // Compute what current page should become
  let finalCur = current;
  if (deleteSet.has(current)) {
    // Find closest surviving page
    let candidate = current - 1;
    while (candidate >= 1 && deleteSet.has(candidate)) candidate--;
    if (candidate < 1) {
      candidate = current + 1;
      while (candidate <= count && deleteSet.has(candidate)) candidate++;
    }
    const mapped = newPageMap.get(candidate);
    finalCur = mapped && mapped > 0 ? mapped : 1;
  } else {
    finalCur = newPageMap.get(current) ?? 1;
  }
  finalCur = Math.max(1, Math.min(finalCount, finalCur));

  doc.transact(() => {
    // 1. Process objects array: delete objects on deleted pages; shift meta.page on surviving pages
    const arr = doc.getArray<Y.Map<unknown>>("objects");
    for (let i = arr.length - 1; i >= 0; i--) {
      const yEl = arr.get(i);
      const metaMap = yEl.get("meta");
      let pageNum = 1;
      if (metaMap instanceof Y.Map) {
        const rawP = metaMap.get("page");
        if (typeof rawP === "number" && rawP >= 1) pageNum = Math.floor(rawP);
      } else if (metaMap && typeof metaMap === "object") {
        const rawP = (metaMap as Record<string, unknown>).page;
        if (typeof rawP === "number" && rawP >= 1) pageNum = Math.floor(rawP);
      }

      if (deleteSet.has(pageNum)) {
        arr.delete(i, 1);
      } else {
        const mappedP = newPageMap.get(pageNum);
        if (mappedP && mappedP !== pageNum) {
          if (metaMap instanceof Y.Map) {
            metaMap.set("page", mappedP);
          } else if (metaMap && typeof metaMap === "object") {
            const newMeta = { ...(metaMap as Record<string, unknown>), page: mappedP };
            yEl.set("meta", newMeta);
          }
        }
      }
    }

    // 2. Process boardPages YMap
    const boardPagesMap = doc.getMap<unknown>("boardPages");
    const survivingConfigs: Record<string, unknown> = {};
    for (let p = 1; p <= count; p++) {
      if (!deleteSet.has(p)) {
        const mapped = newPageMap.get(p);
        const existingCfg = boardPagesMap.get(String(p));
        if (mapped && existingCfg !== undefined) {
          survivingConfigs[String(mapped)] = existingCfg;
        }
      }
    }
    boardPagesMap.clear();
    for (const [k, v] of Object.entries(survivingConfigs)) {
      boardPagesMap.set(k, v);
    }

    // 3. Update pages map
    const pagesMap = doc.getMap<number>("pages");
    pagesMap.set("count", finalCount);
    pagesMap.set("cur", finalCur);
  });

  return { current: finalCur, count: finalCount };
}

/**
 * Builds a 1-based oldPage -> newPage permutation map when moving `fromPage`
 * to `toPage` inside a notebook of `count` pages.
 */
export function buildPageReorderMap(
  count: number,
  fromPage: number,
  toPage: number
): Map<number, number> | null {
  const c = Math.floor(count);
  const from = Math.floor(fromPage);
  const to = Math.floor(toPage);
  if (c <= 1 || from < 1 || from > c || to < 1 || to > c || from === to) {
    return null;
  }
  const order = Array.from({ length: c }, (_, i) => i + 1);
  const [moved] = order.splice(from - 1, 1);
  order.splice(to - 1, 0, moved);
  const map = new Map<number, number>();
  order.forEach((oldP, idx) => {
    map.set(oldP, idx + 1);
  });
  return map;
}

function readMapOrObjField(container: unknown, key: string): unknown {
  if (container instanceof Y.Map) {
    return container.get(key);
  }
  if (container && typeof container === "object") {
    return (container as Record<string, unknown>)[key];
  }
  return undefined;
}

function writeMapOrObjField(
  parent: Y.Map<unknown>,
  containerKey: string,
  container: unknown,
  fieldKey: string,
  value: unknown
): void {
  if (container instanceof Y.Map) {
    container.set(fieldKey, value);
  } else if (container && typeof container === "object") {
    parent.set(containerKey, {
      ...(container as Record<string, unknown>),
      [fieldKey]: value,
    });
  }
}

/**
 * Atomically moves `fromPage` to `toPage` (1-based) in a Y.Doc, remapping
 * object `meta.page` (and A4 stacked `transform.y`), `boardPages` configs,
 * and the active `cur` page index.
 */
export function reorderYjsPage(
  doc: Y.Doc,
  fromPage: number,
  toPage: number
): PageState {
  const { count, current } = getYjsPageState(doc);
  const newPageMap = buildPageReorderMap(count, fromPage, toPage);
  if (!newPageMap) return { current, count };

  const activeCfg = readPageBoardConfig(doc, current);
  const a4Opt =
    activeCfg.format === "a4_portrait" || activeCfg.format === "a4_landscape"
      ? BOARD_FORMAT_OPTIONS.find((o) => o.id === activeCfg.format)
      : undefined;
  const pageStep = a4Opt && a4Opt.heightWorld > 0 ? a4Opt.heightWorld + 0.8 : 0;

  const finalCur = newPageMap.get(current) ?? current;

  doc.transact(() => {
    // 1. Remap objects' meta.page (and vertical offset when in A4 stacked mode)
    const arr = doc.getArray<Y.Map<unknown>>("objects");
    for (let i = 0; i < arr.length; i++) {
      const yEl = arr.get(i);
      const metaRaw = yEl.get("meta");
      const rawMetaPage = readMapOrObjField(metaRaw, "page");
      const metaPage =
        typeof rawMetaPage === "number" && Number.isFinite(rawMetaPage) && rawMetaPage >= 1
          ? Math.max(1, Math.min(count, Math.floor(rawMetaPage)))
          : 1;

      const transformRaw = yEl.get("transform");
      const rawTy = readMapOrObjField(transformRaw, "y");
      const ty = typeof rawTy === "number" && Number.isFinite(rawTy) ? rawTy : 0;

      const propsRaw = yEl.get("props");
      const elType = yEl.get("type");

      let oldPage = metaPage;
      if (pageStep > 0) {
        const isPdfPage = Boolean(readMapOrObjField(propsRaw, "isPdfPage"));
        if (!isPdfPage) {
          let sampleY: number | null = null;
          const pts = readMapOrObjField(propsRaw, "points");
          const fromPt = readMapOrObjField(propsRaw, "fromPt");
          const centerPt = readMapOrObjField(propsRaw, "centerPt");

          if (elType === "Ink") {
            const p1 =
              pts instanceof Y.Array
                ? pts.get(1)
                : Array.isArray(pts)
                  ? pts[1]
                  : undefined;
            if (typeof p1 === "number" && Number.isFinite(p1)) {
              sampleY = ty + p1;
            }
          } else if (fromPt && typeof fromPt === "object") {
            const fy = readMapOrObjField(fromPt, "y");
            if (typeof fy === "number" && Number.isFinite(fy)) {
              sampleY = ty + fy;
            }
          } else if (centerPt && typeof centerPt === "object") {
            const cy = readMapOrObjField(centerPt, "y");
            if (typeof cy === "number" && Number.isFinite(cy)) {
              sampleY = ty + cy;
            }
          } else if (ty !== 0) {
            sampleY = ty;
          }

          if (sampleY !== null) {
            oldPage = Math.max(
              1,
              Math.min(count, Math.floor(Math.max(0, -sampleY) / pageStep) + 1)
            );
          }
        }
      }

      const mappedP = newPageMap.get(oldPage);
      if (mappedP && mappedP !== oldPage) {
        writeMapOrObjField(yEl, "meta", metaRaw, "page", mappedP);
        if (pageStep > 0) {
          const deltaY = -(mappedP - oldPage) * pageStep;
          if (transformRaw instanceof Y.Map || (transformRaw && typeof transformRaw === "object")) {
            writeMapOrObjField(yEl, "transform", transformRaw, "y", ty + deltaY);
          } else {
            yEl.set("transform", { x: 0, y: ty + deltaY, scale: 1, rotation: 0, z: 0 });
          }
        }
      }
    }

    // 2. Remap boardPages configs
    const boardPagesMap = doc.getMap<unknown>(BOARD_PAGES_YMAP);
    const remappedConfigs: Record<string, unknown> = {};
    for (let p = 1; p <= count; p++) {
      const existingCfg = boardPagesMap.get(String(p));
      if (existingCfg !== undefined) {
        const mapped = newPageMap.get(p) ?? p;
        remappedConfigs[String(mapped)] = existingCfg;
      }
    }
    boardPagesMap.clear();
    for (const [k, v] of Object.entries(remappedConfigs)) {
      boardPagesMap.set(k, v);
    }

    // 3. Update active page cursor
    const pagesMap = doc.getMap<number>("pages");
    pagesMap.set("count", count);
    pagesMap.set("cur", finalCur);
  });

  return { current: finalCur, count };
}

/**
 * Hook subscribing to `Y.Map("pages")` changes in a Y.Doc.
 */
export function useYjsPages(doc?: Y.Doc | null): PageState {
  const [state, setState] = useState<PageState>(() =>
    doc ? getYjsPageState(doc) : { current: 1, count: 1 }
  );

  useEffect(() => {
    if (!doc) return;
    const pagesMap = doc.getMap<number>("pages");
    const sync = () => setState(getYjsPageState(doc));
    sync();
    pagesMap.observe(sync);
    return () => pagesMap.unobserve(sync);
  }, [doc]);

  return state;
}
