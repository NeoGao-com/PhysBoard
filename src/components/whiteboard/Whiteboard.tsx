"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from "react";
import {
  CanvasElement,
  WhiteboardTool,
  Style,
  StylePatch,
  SelectionStyleState,
  InkProps,
  TransformHandle,
  BoundingBox,
  SPenConfig,
  DEFAULT_SPEN_CONFIG,
} from "@/types/whiteboard";
import { useWindowOrientation } from "@/hooks/useWindowOrientation";
import { screenToWorld } from "@/lib/canvas/coordinates";
import {
  OneEuroFilter,
  generateCatmullRomSpline,
  generateFilledInkPath,
} from "@/lib/canvas/ink";
import { checkEraserCollision } from "@/lib/canvas/eraser";
import {
  isStylusTipInContact,
  normalizeStylusEvent,
  resolveStylusTarget,
  StylusToolStateMachine,
} from "@/lib/canvas/stylus-adapter";
import {
  getSavedDrawStyle,
  saveDrawStyle,
  getCompositeBoundingBox,
  calculateResizeFactors,
  testMarqueeIntersection,
  hydrateInlinePoints,
} from "@/lib/canvas/selection";
import {
  type EmbeddedVertex,
  type Point2D,
  type PointConstraint,
  type QuadPresetKind,
  type TrianglePresetKind,
  applyNiceLengthDetent,
  centroid2D,
  circumcenter2D,
  createSpecialQuadPreset,
  createSpecialTrianglePreset,
  dist2D,
  extractSelectionGeometry,
  findFloodFillRegion,
  footOfPerpendicular,
  getConstructMarksEnabled,
  setConstructMarksEnabled,
  getNextPointName,
  incenter2D,
  intersectLineCircleAt,
  intersectLines2D,
  midpoint2D,
  orthocenter2D,
  pointInPolygon2D,
  rotatePointAround,
  tangentPointToCircle,
  bisectorFoot2D,
  DEFAULT_DOT_SCALE,
  DEFAULT_LABEL_SCALE,
} from "@/lib/geometry/geometry";
import {
  type RecognizedShape,
  recognizeStrokeShape,
  recognizedShapeToPreviewPoints,
} from "@/lib/canvas/ink-recognizer";
import {
  type CameraMatrix3,
  type Solid3DKind,
  type Solid3DProps,
  type SolidSubSelection,
  azimuthElevationToCamera,
  buildSpatialConstructionElements,
  cameraToAzimuthElevation,
  computeFlattenedFace,
  computeUnfoldedPolyhedronNet,
  createOxyzElement,
  createSolid3DElement,
  defaultCameraForSolid,
  liftSolidTo3D,
  orbitCamera,
  resolveSolidSubSelectionAtPoint,
  solveGeometry3D,
} from "@/lib/geometry/geometry3d";
import {
  buildSignTableFromExpr,
  buildVarTableFromExpr,
  extractFreeParameters,
} from "@/lib/math/math-eval";
import {
  type ImportedPdfPage,
  importPdfPages,
  readImageFile,
} from "@/lib/io/pdf-import";
import {
  type RealWorldArtItem,
  recordRecentRealWorldId,
} from "@/lib/geometry/realworld-art";
import { buildShareUrl, sanitizeRoomId } from "@/lib/canvas/room";
import {
  downloadBlob,
  exportPNG,
} from "@/lib/io/export";
import {
  BOARD_FORMAT_OPTIONS,
  BOARD_PAGES_YMAP,
  type BoardFormatId,
  DEFAULT_PAGE_BOARD_CONFIG,
  type PageBoardConfig,
  adaptElementForBoard,
  adaptStrokeForBoard,
  readPageBoardConfig,
  resolveBoardColors,
  writePageBoardConfig,
} from "@/lib/board/board-themes";
import { getShortcutMap, type ShortcutMap } from "@/lib/canvas/commands";
import { useCanvasNavigation } from "@/hooks/useCanvasNavigation";
import { useHistory } from "@/hooks/useHistory";
import { useWhiteboardSync } from "@/hooks/useWhiteboardSync";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useGeometryBuilder } from "@/hooks/useGeometryBuilder";
import { SvgCanvas } from "./canvas/SvgCanvas";
import { Toolbar } from "./toolbar/Toolbar";
import { SelectionBar } from "./toolbar/SelectionBar";
import { SelectionOverlay } from "./canvas/SelectionOverlay";
import { PeerCursors } from "./canvas/PeerCursors";
import { OfflineBanner } from "./canvas/OfflineBanner";
import { OrbitBar } from "./toolbar/OrbitBar";
import { ensureMathLiveRegistered } from "./drawers/MathEditor";
import { hasSeenFeatureGuide } from "./modals/FeatureGuideModal";
import type { ActiveSimSession } from "@/lib/content/sim-library";
import { ACTIVE_BOARD_KEY, retrievePendingPdfPages } from "@/lib/board/board-manager";
import {
  ensureTutorialNotebooksSeeded,
  resolveTutorialTarget,
  restoreTutorialNotebooks,
} from "@/lib/content/tutorial-notebooks";
import { WhiteboardOverlays } from "./WhiteboardOverlays";
import { LaserStrokesLayer, type LaserStrokesLayerHandle } from "./canvas/LaserStrokesLayer";
import {
  addYjsPage,
  deleteYjsPages,
  reorderYjsPage,
  setYjsCurrentPage,
  useYjsPages,
} from "@/lib/board/yjs-pages";
import { PageSidebar } from "./toolbar/PageSidebar";
import { CanvasScrollbar } from "./canvas/CanvasScrollbar";
import { ExportToast } from "./canvas/ExportToast";
import type {
  Axes3DFigureKind,
  Curve2DDialogMode,
  M3MenuAction,
} from "./toolbar/FunctionsAndStatsMenus";
import { InkElement } from "./elements/InkElement";
import { PointElement } from "./elements/PointElement";
import { formatMeasureNumber, SegmentElement } from "./elements/SegmentElement";
import { CircleElement } from "./elements/CircleElement";
import { PolygonElement } from "./elements/PolygonElement";
import { GeometryConstructionElement } from "./elements/GeometryConstructionElement";
import { Solid3DElement } from "./elements/Solid3DElement";
import type { SettingsTab } from "./modals/SettingsModal";
import { InstructionGuideBar } from "./toolbar/InstructionGuideBar";
import { getToolGuide } from "@/lib/content/tool-guides";
import {
  ToolbarVisibilityConfig,
  loadToolbarVisibilityConfig,
  saveToolbarVisibilityConfig,
} from "@/lib/board/toolbar-config";
import {
  LaserConfig,
  loadLaserConfig,
  saveLaserConfig,
} from "@/lib/canvas/laser-config";
import {
  ImageElement,
  MathElement,
  TableElement,
} from "./elements/MathElement";
import {
  AxesElement,
  AxesResizeSide,
  getAxesBounds,
} from "./elements/AxesElement";
import {
  ConicElement,
  Curve2DElement,
  GraphAreaElement,
  GraphTangentElement,
  PlotElement,
  SliderElement,
} from "./elements/PlotElement";
import { VarTableElement } from "./elements/VarTableElement";
import { TrigCircleElement } from "./elements/TrigCircleElement";
import {
  ChartElement,
  CountingElement,
  NetworkElement,
  NumberLineElement,
  TreeDiagramElement,
  TreeNode,
  VennElement,
} from "./elements/StatsElements";
import {
  LineDecorElement,
  RealObjectElement,
} from "./elements/RealObjectElement";
import {
  solveEquationOrSystem,
  type EquationSolution,
} from "@/lib/math/equation-solver";

const CLIPBOARD_SCALAR_REF_KEYS = [
  "from",
  "to",
  "center",
  "through",
  "target",
  "axes",
  "p1",
  "p2",
  "p3",
  "vertex",
  "origin",
] as const;

const CLIPBOARD_CONSTRAINT_REF_KEYS = [
  "target",
  "a",
  "b",
  "c",
  "d",
  "p",
  "q",
  "r",
  "solid",
  "segment",
  "vertex",
  "circle",
  "center",
  "line",
  "from",
  "to",
  "arm",
  "anchor",
  "src",
  "axes",
] as const;

const CLIPBOARD_FOUNDATIONAL_TYPES = new Set([
  "GeomPoint",
  "Point",
  "Axes2D",
  "Axes3D",
]);

function buildClipboardSnapshot(
  selected: CanvasElement[],
  lookup: Map<string, CanvasElement>
): { elements: CanvasElement[]; primaryIds: string[] } {
  const picked = new Map<string, CanvasElement>();
  const addRef = (id: unknown) => {
    if (typeof id !== "string" || !id || picked.has(id)) return;
    const found = lookup.get(id);
    if (found) picked.set(id, found);
  };

  for (const el of selected) {
    picked.set(el.id, el);
  }
  for (const el of selected) {
    const p = el.props as Record<string, unknown>;
    if (!p) continue;
    for (const key of ["from", "to", "center", "through", "p1", "p2", "p3", "vertex", "axes", "origin"] as const) {
      addRef(p[key]);
    }
    if (Array.isArray(p.vertices)) {
      for (const vid of p.vertices) addRef(vid);
    }
    if (el.type !== "Ink" && Array.isArray(p.points)) {
      for (const pid of p.points) {
        if (typeof pid === "string") addRef(pid);
      }
    }
  }

  return {
    elements: JSON.parse(JSON.stringify(Array.from(picked.values()))) as CanvasElement[],
    primaryIds: selected.map((el) => el.id),
  };
}

function remapClipboardProps(
  rawProps: Record<string, unknown>,
  idMap: Map<string, string>,
  pasteTag: string
): Record<string, unknown> {
  const props = JSON.parse(JSON.stringify(rawProps || {})) as Record<string, unknown>;
  const embeddedIdMap = new Map<string, string>();

  if (
    Array.isArray(props.points) &&
    props.points.length > 0 &&
    typeof props.points[0] === "object" &&
    props.points[0] !== null &&
    "id" in (props.points[0] as Record<string, unknown>)
  ) {
    props.points = (props.points as Array<Record<string, unknown>>).map((v, idx) => {
      const oldVid = typeof v.id === "string" ? v.id : "";
      const newVid = `${pasteTag}_v${idx}`;
      if (oldVid) embeddedIdMap.set(oldVid, newVid);
      return { ...v, id: newVid };
    });
  } else if (
    Array.isArray(props.points) &&
    props.points.length > 0 &&
    props.points.every((item) => typeof item === "string")
  ) {
    const inlineCoords = Array.isArray(props.pointCoords) ? props.pointCoords : null;
    props.points = (props.points as string[]).map((pid, idx) => {
      if (idMap.has(pid)) return idMap.get(pid)!;
      if (inlineCoords && inlineCoords[idx]) return `${pasteTag}_p${idx}`;
      return pid;
    });
  }

  for (const key of CLIPBOARD_SCALAR_REF_KEYS) {
    const val = props[key];
    if (typeof val === "string") {
      if (idMap.has(val)) {
        props[key] = idMap.get(val);
      } else if (embeddedIdMap.has(val)) {
        props[key] = embeddedIdMap.get(val);
      }
    }
  }

  if (props.fromPt && typeof props.fromPt === "object" && typeof props.from === "string" && !idMap.has(props.from)) {
    props.from = `${pasteTag}_a`;
  }
  if (props.toPt && typeof props.toPt === "object" && typeof props.to === "string" && !idMap.has(props.to)) {
    props.to = `${pasteTag}_b`;
  }
  if (props.centerPt && typeof props.centerPt === "object" && typeof props.center === "string" && !idMap.has(props.center)) {
    props.center = `${pasteTag}_c`;
  }

  if (Array.isArray(props.vertices)) {
    props.vertices = props.vertices.map((v) =>
      typeof v === "string" ? (embeddedIdMap.get(v) ?? idMap.get(v) ?? v) : v
    );
  }

  if (props.constraint && typeof props.constraint === "object" && !Array.isArray(props.constraint)) {
    const c = props.constraint as Record<string, unknown>;
    let allMapped = true;
    for (const key of CLIPBOARD_CONSTRAINT_REF_KEYS) {
      const refId = c[key];
      if (typeof refId === "string" && refId.length > 0 && !idMap.has(refId)) {
        allMapped = false;
        break;
      }
    }
    if (allMapped && Array.isArray(c.refs)) {
      for (const refId of c.refs) {
        if (typeof refId === "string" && refId.length > 0 && !idMap.has(refId)) {
          allMapped = false;
          break;
        }
      }
    }

    if (!allMapped) {
      props.constraint = { kind: "free" };
    } else {
      for (const key of CLIPBOARD_CONSTRAINT_REF_KEYS) {
        const refId = c[key];
        if (typeof refId === "string" && idMap.has(refId)) {
          c[key] = idMap.get(refId);
        }
      }
      if (Array.isArray(c.refs)) {
        c.refs = c.refs.map((refId) =>
          typeof refId === "string" && idMap.has(refId) ? idMap.get(refId) : refId
        );
      }
    }
  }

  return props;
}

export interface WhiteboardProps {
  roomId?: string;
  initialRoomId?: string;
}

const SOLID_TOOL_SPECS: Record<
  string,
  { kind: Solid3DKind; sides?: number }
> = {
  "p3:box": { kind: "box" },
  "p3:cube": { kind: "cube" },
  "p3:prism:3": { kind: "prism", sides: 3 },
  "p3:prism:5": { kind: "prism", sides: 5 },
  "p3:prism:6": { kind: "prism", sides: 6 },
  "p3:pyramid:3": { kind: "pyramid", sides: 3 },
  "p3:pyramid:4": { kind: "pyramid", sides: 4 },
  "p3:pyramid:5": { kind: "pyramid", sides: 5 },
  "p3:pyramid:6": { kind: "pyramid", sides: 6 },
  "p3:frustum:3": { kind: "frustum", sides: 3 },
  "p3:frustum:4": { kind: "frustum", sides: 4 },
  "p3:frustum:6": { kind: "frustum", sides: 6 },
  "p3:cylinder": { kind: "cylinder" },
  "p3:cone": { kind: "cone" },
  "p3:sphere": { kind: "sphere" },
};

const TRIANGLE_TOOL_KINDS: Record<string, TrianglePresetKind> = {
  "c:triRight": "right",
  "c:triRightIso": "rightIsosceles",
  "c:triIso": "isosceles",
  "c:triEqui": "equilateral",
};

const QUAD_TOOL_KINDS: Record<string, QuadPresetKind> = {
  "c:pgram": "parallelogram",
  "c:rhombus": "rhombus",
  "c:rect": "rectangle",
  "c:square": "square",
};

const SEGMENT_LIKE_TOOLS = new Set([
  "segment",
  "c:segment",
  "c:dseg",
  "c:line",
  "c:ray",
  "c:vector",
]);

function normalizeToolId(tool: WhiteboardTool): WhiteboardTool {
  if (tool === "geometry.point") return "point";
  if (tool === "text.write") return "formula";
  if (tool === "c:circle") return "circle";
  if (tool === "c:polygon") return "polygon";
  if (tool === "segment") return "c:segment";
  return tool;
}

function resolvePenNib(tool: WhiteboardTool): InkProps["nib"] | null {
  switch (tool) {
    case "ink":
      return undefined;
    case "ink:fountain":
      return "fountain";
    case "ink:pencil":
      return "pencil";
    case "ink:highlighter":
      return "highlighter";
    case "ink:brush":
      return "brush";
    case "ink:dashed":
      return "dashed";
    case "ink:laser":
      return "laser";
    default:
      return null;
  }
}

const PEN_ONLY_MODE_STORAGE_KEY = "physboard_pen_only_mode";
const INK_TO_SHAPE_STORAGE_KEY = "physboard_ink_to_shape";
const SPEN_CONFIG_STORAGE_KEY = "physboard_spen_config";
const PAGE_SIDEBAR_OPEN_KEY = "physboard_page_sidebar_open";
const ACTIVE_TOOL_STORAGE_KEY = "physboard_active_tool";
const MENU_OPEN_STORAGE_KEY = "physboard_menu_open";

function readSavedViewport(roomId: string): { tx: number; ty: number; scale: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`physboard_viewport_${roomId}`);
    if (!raw) return null;
    const p = JSON.parse(raw) as { tx?: unknown; ty?: unknown; scale?: unknown };
    if (
      typeof p.tx === "number" &&
      Number.isFinite(p.tx) &&
      typeof p.ty === "number" &&
      Number.isFinite(p.ty) &&
      typeof p.scale === "number" &&
      Number.isFinite(p.scale) &&
      p.scale >= 0.1 &&
      p.scale <= 1000
    ) {
      return { tx: p.tx, ty: p.ty, scale: p.scale };
    }
    return null;
  } catch {
    return null;
  }
}

function isPenTool(tool: WhiteboardTool): boolean {
  return resolvePenNib(tool) !== null;
}

function getA4PageAtPoint(
  worldPos: Point2D,
  totalPages: number,
  pageW: number,
  pageH: number,
  pageGap = 0.8
): number | null {
  const hw = pageW / 2;
  if (worldPos.x < -hw || worldPos.x > hw) return null;
  const ySvg = -worldPos.y;
  if (ySvg < 0) return null;
  const pageStep = pageH + pageGap;
  const p = Math.floor(ySvg / pageStep) + 1;
  if (p < 1 || p > totalPages) return null;
  const pageTop = (p - 1) * pageStep;
  const pageBottom = pageTop + pageH;
  if (ySvg >= pageTop && ySvg <= pageBottom) {
    return p;
  }
  return null;
}


function newElId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function Whiteboard({ roomId, initialRoomId }: WhiteboardProps) {
  const activeRoomId = sanitizeRoomId(roomId ?? initialRoomId ?? "default");

  // 1. Real-Time Sync, Awareness & Yjs Pages
  const {
    doc,
    dispatcher,
    isConnected,
    peerCursors,
    peerCount,
    updateLocalCursor,
  } = useWhiteboardSync(activeRoomId);

  const pageState = useYjsPages(doc);
  const currentPage = pageState.current;
  const pageCount = pageState.count;

  const [elements, setElements] = useState<CanvasElement[]>(() =>
    dispatcher.getElements(0)
  );

  useEffect(() => {
    void ensureMathLiveRegistered();
  }, []);

  useEffect(() => {
    const update = () => setElements(dispatcher.getElements(0));
    update();
    const unsub = dispatcher.subscribe(update);
    return () => unsub();
  }, [dispatcher]);

  useEffect(() => {
    dispatcher.setPage(currentPage);
  }, [dispatcher, currentPage]);

  const [boardTick, setBoardTick] = useState(0);
  useEffect(() => {
    const map = doc.getMap<unknown>(BOARD_PAGES_YMAP);
    const onBoardChange = () => setBoardTick((t) => t + 1);
    map.observe(onBoardChange);
    return () => map.unobserve(onBoardChange);
  }, [doc]);

  const currentBoardConfig = useMemo(
    () => {
      void boardTick;
      return readPageBoardConfig(doc, currentPage);
    },
    [doc, currentPage, boardTick]
  );
  const currentBoardTheme = useMemo(
    () => resolveBoardColors(currentBoardConfig),
    [currentBoardConfig]
  );

  // 2. Tool, Style & Global Display State
  const [activeTool, setActiveTool] = useState<WhiteboardTool>(() => {
    if (typeof window === "undefined") return "ink";
    try {
      const saved = window.localStorage.getItem(ACTIVE_TOOL_STORAGE_KEY);
      return saved ? (saved as WhiteboardTool) : "ink";
    } catch {
      return "ink";
    }
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(ACTIVE_BOARD_KEY, activeRoomId);
    } catch {
      // ignore
    }
  }, [activeRoomId]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(ACTIVE_TOOL_STORAGE_KEY, String(activeTool ?? "select"));
    } catch {
      // ignore
    }
  }, [activeTool]);
  const [currentStyle, setCurrentStyle] = useState<Style>(() => {
    const saved = getSavedDrawStyle();
    return {
      stroke: saved.stroke ?? "#111827",
      width: saved.width ?? 2,
      dash: saved.dash ?? false,
    };
  });
  const [fillColor, setFillColor] = useState<string>("#1565C0");
  const [labelScale, setLabelScale] = useState<number>(DEFAULT_LABEL_SCALE);
  const [dotScale, setDotScale] = useState<number>(DEFAULT_DOT_SCALE);
  const [, setConstructMarksTick] = useState<number>(0);
  const [gridEnabled, setGridEnabled] = useState<boolean>(true);
  const [penOnlyMode, setPenOnlyMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = window.localStorage.getItem(PEN_ONLY_MODE_STORAGE_KEY);
      return saved !== null ? saved === "true" : false;
    } catch {
      return false;
    }
  });
  const [inkToShape, setInkToShape] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      const saved = window.localStorage.getItem(INK_TO_SHAPE_STORAGE_KEY);
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });
  const [inkToShapeHoldMs, setInkToShapeHoldMs] = useState<number>(() => {
    if (typeof window === "undefined") return 340;
    try {
      const saved = Number(window.localStorage.getItem("physboard_ink_hold_delay_ms"));
      return Number.isFinite(saved) && saved >= 150 && saved <= 1200 ? saved : 340;
    } catch {
      return 340;
    }
  });
  const [spenConfig, setSpenConfig] = useState<SPenConfig>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(SPEN_CONFIG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return { ...DEFAULT_SPEN_CONFIG, ...parsed };
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_SPEN_CONFIG;
  });
  const stylusMachineRef = useRef<StylusToolStateMachine>(new StylusToolStateMachine());
  const [autoSwitchTarget, setAutoSwitchTarget] = useState<"select" | "ink" | "off">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("physboard_auto_switch_target");
      if (saved === "select" || saved === "ink" || saved === "off") return saved;
    }
    return "select";
  });

  const previousToolBeforeEraserRef = useRef<WhiteboardTool>("ink");
  const eraserDidEraseRef = useRef<boolean>(false);
  const stylusUsedEraserThisGestureRef = useRef<boolean>(false);
  const penTipContactDownRef = useRef<boolean>(false);
  const lastEraserWorldRef = useRef<Point2D | null>(null);
  const activeTouchIdsRef = useRef<Set<number>>(new Set());
  const isMultiTouchGestureRef = useRef<boolean>(false);
  const activeDrawPointerIdRef = useRef<number | null>(null);
  const liveStrokeStartTimeRef = useRef<number>(0);
  const liveStrokeOriginClientRef = useRef<{ x: number; y: number } | null>(null);
  const liveStrokeMaxTravelPxRef = useRef<number>(0);
  const abortSingleTouchForMultiTouchRef = useRef<() => void>(() => {});

  const resetToolAfterCreation = useCallback(() => {
    if (autoSwitchTarget === "off") return;
    setActiveTool(autoSwitchTarget === "ink" ? "ink" : "select");
  }, [autoSwitchTarget]);

  const resetToolAfterEraser = useCallback(() => {
    if (autoSwitchTarget === "off") return;
    const prev = previousToolBeforeEraserRef.current;
    if (autoSwitchTarget === "ink") {
      setActiveTool(prev && prev !== "erase" ? prev : "ink");
    } else {
      setActiveTool("select");
    }
  }, [autoSwitchTarget]);

  // Isolated laser pointer trail ref (ephemeral strokes decay inside LaserStrokesLayer)
  const laserLayerRef = useRef<LaserStrokesLayerHandle | null>(null);
  const [laserConfig, setLaserConfig] = useState<LaserConfig>(() => loadLaserConfig());
  const [laserSettingsOpen, setLaserSettingsOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab | undefined>(undefined);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [toolbarConfig, setToolbarConfig] = useState<ToolbarVisibilityConfig>(() => loadToolbarVisibilityConfig());

  const handleUpdateToolbarConfig = useCallback((cfg: ToolbarVisibilityConfig) => {
    setToolbarConfig(cfg);
    saveToolbarVisibilityConfig(cfg);
  }, []);
  const [liveLaserScreenPos, setLiveLaserScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [isLaserPressed, setIsLaserPressed] = useState(false);

  const handleUpdateLaserConfig = useCallback((newCfg: LaserConfig) => {
    setLaserConfig(newCfg);
    saveLaserConfig(newCfg);
  }, []);

  const handleToggleInkToShape = useCallback((enabled: boolean) => {
    setInkToShape(enabled);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(INK_TO_SHAPE_STORAGE_KEY, enabled ? "true" : "false");
      } catch {
        // ignore
      }
    }
  }, []);

  const handleChangeInkToShapeHoldMs = useCallback((ms: number) => {
    const clamped = Math.max(150, Math.min(1200, Math.round(ms)));
    setInkToShapeHoldMs(clamped);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("physboard_ink_hold_delay_ms", String(clamped));
      } catch {
        // ignore
      }
    }
  }, []);
  const handleTogglePenOnly = useCallback((enabled: boolean) => {
    setPenOnlyMode(enabled);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(PEN_ONLY_MODE_STORAGE_KEY, enabled ? "true" : "false");
      } catch {
        // ignore
      }
    }
  }, []);

  const handleUpdateSPenConfig = useCallback((cfg: SPenConfig) => {
    setSpenConfig(cfg);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SPEN_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
      } catch {
        // ignore
      }
    }
  }, []);
  const [statusHint, setStatusHint] = useState<string | null>(null);
  const [guideEnabled, setGuideEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      const saved = window.localStorage.getItem("physboard_instruction_guide_enabled");
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const toggleGuide = useCallback(() => {
    setGuideEnabled((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("physboard_instruction_guide_enabled", JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  const [shortcutMap, setShortcutMap] = useState<ShortcutMap>(() =>
    getShortcutMap()
  );
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // 3. Selection & Clipboard State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [solidSubSel, setSolidSubSel] = useState<SolidSubSelection | null>(null);
  const [clipboard, setClipboard] = useState<{
    elements: CanvasElement[];
    primaryIds: string[];
    originCenter: Point2D | null;
  }>({ elements: [], primaryIds: [], originCenter: null });
  const lastPointerClientRef = useRef<{ x: number; y: number } | null>(null);
  const lastPasteCursorRef = useRef<{ x: number; y: number; count: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const trackPointer = (e: PointerEvent | MouseEvent) => {
      lastPointerClientRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointermove", trackPointer, { capture: true, passive: true });
    window.addEventListener("mousemove", trackPointer, { capture: true, passive: true });
    window.addEventListener("pointerdown", trackPointer, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointermove", trackPointer, { capture: true });
      window.removeEventListener("mousemove", trackPointer, { capture: true });
      window.removeEventListener("pointerdown", trackPointer, { capture: true });
    };
  }, []);

  // 4. Interactive Workflow Modals, Drawers & Overlays
  const [mathSession, setMathSession] = useState<{
    elementId?: string;
    worldPos: Point2D;
    initialLatex: string;
  } | null>(null);
  const [equationSolution, setEquationSolution] = useState<EquationSolution | null>(null);
  const [equationModalOpen, setEquationModalOpen] = useState(false);
  const [plotDialogOpen, setPlotDialogOpen] = useState(false);
  const [pointRenameSession, setPointRenameSession] = useState<{
    items: Array<{ id: string; originalName: string; draftName: string }>;
  } | null>(null);
  const [axesPointDialogOpen, setAxesPointDialogOpen] = useState(false);
  const [axesVectorDialogOpen, setAxesVectorDialogOpen] = useState(false);
  const [axes3DPointDialogOpen, setAxes3DPointDialogOpen] = useState(false);
  const [axes3DVectorDialogOpen, setAxes3DVectorDialogOpen] = useState(false);
  const [axes3DFigureDialogKind, setAxes3DFigureDialogKind] =
    useState<Axes3DFigureKind | null>(null);
  const [curve2dDialogMode, setCurve2dDialogMode] =
    useState<Curve2DDialogMode | null>(null);
  const [conicDialogKind, setConicDialogKind] = useState<
    "ellipse" | "parabola" | "hyperbola" | null
  >(null);
  const [varTableDialogMode, setVarTableDialogMode] = useState<
    "variation" | "sign" | null
  >(null);
  const [chartDialogOpen, setChartDialogOpen] = useState(false);
  const [bayesDialogOpen, setBayesDialogOpen] = useState(false);
  const [numberLineDialogOpen, setNumberLineDialogOpen] = useState(false);
  const [realWorldDrawerOpen, setRealWorldDrawerOpen] = useState(false);
  const [physicsDrawerOpen, setPhysicsDrawerOpen] = useState(false);
  const [mathDrawerOpen, setMathDrawerOpen] = useState(false);
  const [chemistryDrawerOpen, setChemistryDrawerOpen] = useState(false);
  const [simLauncherOpen, setSimLauncherOpen] = useState(false);
  const [questionCropOpen, setQuestionCropOpen] = useState(false);
  const [classroomToolsOpen, setClassroomToolsOpen] = useState(false);
  const [featureGuideOpen, setFeatureGuideOpen] = useState(false);
  const [pdfManualOpen, setPdfManualOpen] = useState(false);

  const handleOpenTutorialBoard = useCallback(async (boardId: string, page?: number) => {
    const target = resolveTutorialTarget(boardId, page);
    await restoreTutorialNotebooks(target.boardId, target.page);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(ACTIVE_BOARD_KEY, target.boardId);
        window.localStorage.setItem(MENU_OPEN_STORAGE_KEY, "0");
      } catch {
        // Ignore storage errors
      }
      setFeatureGuideOpen(false);
      const url = new URL(window.location.href);
      url.searchParams.set("room", target.boardId);
      window.location.href = url.toString();
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Pre-seed unified 12-page tutorial notebook into dedicated folder without altering active default board
    void ensureTutorialNotebooksSeeded();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof navigator !== "undefined" && navigator.webdriver) return;
    if (hasSeenFeatureGuide()) return;
    const timer = window.setTimeout(() => {
      setFeatureGuideOpen(true);
    }, 650);
    const cancelAutoGuide = () => window.clearTimeout(timer);
    window.addEventListener("pointerdown", cancelAutoGuide, { once: true, capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", cancelAutoGuide, { capture: true });
    };
  }, []);
  const [activeSim, setActiveSim] = useState<ActiveSimSession | null>(null);
  const [simMinimized, setSimMinimized] = useState(false);
  const activeSimBlobUrlRef = useRef<string | null>(null);

  const handleLaunchSimSession = useCallback((nextSession: ActiveSimSession) => {
    if (activeSimBlobUrlRef.current && activeSimBlobUrlRef.current !== nextSession.iframeSrc) {
      URL.revokeObjectURL(activeSimBlobUrlRef.current);
      activeSimBlobUrlRef.current = null;
    }
    if (nextSession.isBlobUrl) {
      activeSimBlobUrlRef.current = nextSession.iframeSrc;
    }
    setActiveSim(nextSession);
    setSimMinimized(false);
  }, []);

  const handleCloseSimSession = useCallback(() => {
    if (activeSimBlobUrlRef.current) {
      URL.revokeObjectURL(activeSimBlobUrlRef.current);
      activeSimBlobUrlRef.current = null;
    }
    setActiveSim(null);
    setSimMinimized(false);
  }, []);

  useEffect(() => {
    return () => {
      if (activeSimBlobUrlRef.current) {
        URL.revokeObjectURL(activeSimBlobUrlRef.current);
        activeSimBlobUrlRef.current = null;
      }
    };
  }, []);

  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [exportPdfModalOpen, setExportPdfModalOpen] = useState(false);
  const isPortrait = useWindowOrientation();
  const [pageSidebarOpen, setPageSidebarOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(PAGE_SIDEBAR_OPEN_KEY) !== "0";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PAGE_SIDEBAR_OPEN_KEY, pageSidebarOpen ? "1" : "0");
    } catch {
      // ignore
    }
  }, [pageSidebarOpen]);

  // Automatically collapse sidebar when screen orientation is portrait to preserve max drawing width
  useEffect(() => {
    if (isPortrait) {
      queueMicrotask(() => setPageSidebarOpen(false));
    }
  }, [isPortrait]);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);
  const [boardManagerOpen, setBoardManagerOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(MENU_OPEN_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(MENU_OPEN_STORAGE_KEY, boardManagerOpen ? "1" : "0");
    } catch {
      // ignore
    }
  }, [boardManagerOpen]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [fillNamesInput, setFillNamesInput] = useState("");
  const [angleDialog, setAngleDialog] = useState<{
    vertexId: string;
    armId: string;
    vertexPos: Point2D;
    armPos: Point2D;
  } | null>(null);
  const [angleDegInput, setAngleDegInput] = useState("60");

  // 3D Orbit Bar State
  const [orbitActiveId, setOrbitActiveId] = useState<string | null>(null);
  const [orbitCamById, setOrbitCamById] = useState<
    Record<string, CameraMatrix3>
  >({});
  const [isAutoSpin, setIsAutoSpin] = useState(false);

  // 5. Gesture & Multi-Click Drafting Refs
  const liveStrokePointsRef = useRef<number[]>([]);
  const liveStrokePressuresRef = useRef<number[]>([]);
  const liveStrokeTipRef = useRef<{
    x: number;
    y: number;
    pressure: number;
  } | null>(null);
  const filterXRef = useRef(new OneEuroFilter(2.0, 0.35, 1.0));
  const filterYRef = useRef(new OneEuroFilter(2.0, 0.35, 1.0));
  const liveStrokeRafRef = useRef<number | null>(null);
  const liveStrokePathRef = useRef<SVGPathElement | null>(null);
  const liveStrokeStyleRef = useRef<Style | undefined>(undefined);
  const liveStrokeNibRef = useRef<InkProps["nib"] | undefined>(undefined);
  const liveStrokeSnappedRef = useRef<RecognizedShape | null>(null);
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastInkSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lastInkSnap, setLastInkSnap] = useState<{
    elementId: string;
    shapeType: RecognizedShape["type"];
    rawPoints: number[];
    rawPressures: number[];
    nib?: InkProps["nib"];
    style: Style;
    page: number;
    center?: Point2D;
    rx?: number;
    ry?: number;
    rotation?: number;
  } | null>(null);
  const containerRectRef = useRef<DOMRect | null>(null);
  const [liveStroke, setLiveStroke] = useState<{
    points: number[];
    pressures?: number[];
    nib?: InkProps["nib"];
    style: Style;
  } | null>(null);

  const marqueeRectRef = useRef<{
    sx: number;
    sy: number;
    x: number;
    y: number;
  } | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<{
    sx: number;
    sy: number;
    x: number;
    y: number;
  } | null>(null);

  const dragBoxStartRef = useRef<{
    startX: number;
    startY: number;
    initialTransforms: Map<string, { x: number; y: number }>;
  } | null>(null);

  const resizeStartRef = useRef<{
    handle: TransformHandle;
    initHandlePos: { x: number; y: number };
    initialElements: CanvasElement[];
  } | null>(null);

  const axesResizeRef = useRef<{
    id: string;
    side: AxesResizeSide;
    element: CanvasElement;
  } | null>(null);

  const labelDragRef = useRef<{
    id: string;
    startWorld: Point2D;
    initDx: number;
    initDy: number;
    element: CanvasElement;
  } | null>(null);

  // Two-click / drag geometry preview
  const draftTwoPtRef = useRef<{
    tool: string;
    start: Point2D;
    startId?: string;
    dragging: boolean;
  } | null>(null);
  const [draftPreviewLine, setDraftPreviewLine] = useState<{
    from: Point2D;
    to: Point2D;
    kind: string;
    snappedMeasure?: boolean;
    snappedValue?: number | null;
  } | null>(null);
  const [draftPolygonPts, setDraftPolygonPts] = useState<Point2D[]>([]);

  // Multi-pick state for 2D/3D constructions
  const [pickedItems, setPickedItems] = useState<
    Array<{
      kind: "point" | "segment" | "circle" | "solidFace";
      id?: string;
      pos: Point2D;
      segA?: Point2D;
      segB?: Point2D;
      segAId?: string;
      segBId?: string;
      polygonId?: string;
      faceIds?: string[];
    }>
  >([]);

  // Navigation Hook
  const isA4Format =
    currentBoardConfig?.format === "a4_portrait" ||
    currentBoardConfig?.format === "a4_landscape";
  const a4Opt = isA4Format
    ? BOARD_FORMAT_OPTIONS.find((f) => f.id === currentBoardConfig?.format)
    : null;

  const handleAddPageRef = useRef<() => void>(() => {});
  const initialViewport = useMemo(() => readSavedViewport(activeRoomId), [activeRoomId]);

  const {
    viewport,
    setViewport,
    containerRef,
    isPanning,
    isSpacePressed,
    cursorWorld,
    isFitLocked,
    toggleFitLock,
    overscrollState,
    handlePointerDown: navPointerDown,
    trackTouchPointerDown: navTrackTouchDown,
    handlePointerMove: navPointerMove,
    handlePointerUp: navPointerUp,
    handlePointerCancel: navPointerCancel,
    handlePointerLeave: navPointerLeave,
    stopPan: navStopPan,
    zoomIn,
    zoomOut,
    resetView,
    scrollToPage,
  } = useCanvasNavigation({
    initialTx: initialViewport?.tx,
    initialTy: initialViewport?.ty,
    initialScale: initialViewport?.scale,
    currentTool: activeTool,
    isA4: isA4Format,
    isSidebarOpen: pageSidebarOpen,
    totalPages: pageCount,
    pageWidthWorld: a4Opt?.widthWorld,
    pageHeightWorld: a4Opt?.heightWorld,
    pageGapWorld: 0.8,
    penOnlyMode,
    onCursorMove: updateLocalCursor,
    onPageChange: (p) => {
      if (p !== currentPage) {
        setYjsCurrentPage(doc, p);
      }
    },
    onOverscrollAddPage: () => handleAddPageRef.current?.(),
    enableOverscrollAddPage: true,
  });

  // Persist viewport (pan & zoom) per board so reopening the app restores exact view position
  const latestViewportRef = useRef(viewport);
  useEffect(() => {
    latestViewportRef.current = viewport;
    if (typeof window === "undefined") return;
    const key = `physboard_viewport_${activeRoomId}`;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(viewport));
      } catch {
        // ignore
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [viewport, activeRoomId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const flushViewport = () => {
      try {
        window.localStorage.setItem(
          `physboard_viewport_${activeRoomId}`,
          JSON.stringify(latestViewportRef.current)
        );
      } catch {
        // ignore
      }
    };
    window.addEventListener("beforeunload", flushViewport);
    window.addEventListener("pagehide", flushViewport);
    return () => {
      window.removeEventListener("beforeunload", flushViewport);
      window.removeEventListener("pagehide", flushViewport);
      flushViewport();
    };
  }, [activeRoomId]);

  // Invalidate cached SVG bounding rect whenever sidebar collapses/expands or canvas resizes
  useEffect(() => {
    containerRectRef.current = null;
    const invalidateRect = () => {
      containerRectRef.current = null;
    };
    window.addEventListener("resize", invalidateRect);
    let ro: ResizeObserver | null = null;
    const svgEl = containerRef.current;
    if (typeof ResizeObserver !== "undefined" && svgEl) {
      ro = new ResizeObserver(invalidateRect);
      ro.observe(svgEl);
    }
    return () => {
      window.removeEventListener("resize", invalidateRect);
      ro?.disconnect();
    };
  }, [pageSidebarOpen, containerRef]);

  // Track which A4 page is being drawn on
  const activeDrawPageRef = useRef<number>(1);

  // Undo / Redo Hook
  const { canUndo, canRedo, undo, redo } = useHistory(dispatcher);

  // Page-filtered elements: in continuous A4 mode, all pages are visible together
  const pageElements = useMemo(
    () =>
      elements.filter(
        (el) => isA4Format || (el.meta.page ?? 1) === currentPage
      ),
    [elements, currentPage, isA4Format]
  );

  const hiddenCount = useMemo(
    () => pageElements.filter((el) => el.style?.hidden).length,
    [pageElements]
  );

  const lockedElements = useMemo(
    () =>
      pageElements.filter(
        (el) => !el.style?.hidden && (el.props?.locked || el.style?.locked)
      ),
    [pageElements]
  );

  const [hoveredLockedId, setHoveredLockedId] = useState<string | null>(null);

  const selectedElements = useMemo(
    () =>
      pageElements.filter(
        (el) =>
          selectedIds.includes(el.id) &&
          !el.style?.hidden &&
          !el.props?.locked &&
          !el.style?.locked
      ),
    [pageElements, selectedIds]
  );

  const activeGuideInfo = useMemo(() => {
    const selInfo =
      selectedElements.length > 0
        ? {
            count: selectedElements.length,
            type: selectedElements.length === 1 ? selectedElements[0].type : undefined,
            label:
              selectedElements.length === 1 && selectedElements[0].type === "GeomPoint"
                ? ((selectedElements[0].props as Record<string, unknown>)?.label as string)
                : undefined,
          }
        : null;

    return getToolGuide(activeTool, statusHint, selInfo);
  }, [activeTool, statusHint, selectedElements]);

  const selectedAxes2D = useMemo(
    () =>
      selectedElements.length === 1 && selectedElements[0].type === "Axes2D"
        ? selectedElements[0]
        : null,
    [selectedElements]
  );

  const selectedPoints = useMemo(
    () =>
      selectedElements.filter(
        (el) => el.type === "Point" || el.type === "GeomPoint"
      ),
    [selectedElements]
  );

  const activeSolidSubPart = useMemo(() => {
    if (
      !solidSubSel ||
      selectedElements.length !== 1 ||
      selectedElements[0].type !== "Solid3D" ||
      selectedElements[0].id !== solidSubSel.solidId
    ) {
      return null;
    }
    return solidSubSel;
  }, [solidSubSel, selectedElements]);

  const [domBoxTick, setDomBoxTick] = useState(0);
  useEffect(() => {
    const hasCardSel = selectedElements.some(
      (el) =>
        el.type === "MathText" ||
        el.type === "Chart" ||
        el.type === "TreeDiagram" ||
        el.type === "Venn" ||
        el.type === "Counting" ||
        el.type === "NumberLine"
    );
    if (!hasCardSel) return;
    const raf = window.requestAnimationFrame(() => setDomBoxTick((t) => t + 1));
    return () => window.cancelAnimationFrame(raf);
  }, [selectedElements, pageElements]);

  const selectionBBox: BoundingBox | null = useMemo(
    () => {
      void domBoxTick;
      return getCompositeBoundingBox(selectedElements, pageElements, viewport.scale);
    },
    [selectedElements, pageElements, viewport.scale, domBoxTick]
  );

  // Solved 2D + 3D Scene + Hydrated inline points
  const byId = useMemo(
    () => new Map(pageElements.map((el) => [el.id, el])),
    [pageElements]
  );

  const solved3D = useMemo(
    () => solveGeometry3D(pageElements, orbitCamById),
    [pageElements, orbitCamById]
  );

  const hydratedPts = useMemo(
    () => hydrateInlinePoints(pageElements, solved3D.pts),
    [pageElements, solved3D.pts]
  );

  const hoveredLockedBox = useMemo(() => {
    if (!hoveredLockedId) return null;
    const target = byId.get(hoveredLockedId);
    if (!target) return null;
    return getCompositeBoundingBox([target], pageElements, viewport.scale);
  }, [hoveredLockedId, byId, pageElements, viewport.scale]);

  // View center in math world coordinates
  const getViewCenter = useCallback((): Point2D => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : 640;
    const cy = rect ? rect.top + rect.height / 2 : 400;
    return screenToWorld(
      cx,
      cy,
      viewport.tx,
      viewport.ty,
      viewport.scale,
      rect
    );
  }, [containerRef, viewport]);

  // Apply selection-aware 2D/3D constructions immediately when valid geometry is already selected
  const tryApplyConstructionFromSelection = useCallback(
    (tool: string): boolean => {
      if (selectedElements.length === 0) return false;
      const selGeom = extractSelectionGeometry(selectedElements, hydratedPts, byId);

      // 1. Triangle centers & circles (Centroid G, Orthocenter H, Circumcircle, Incircle)
      if (
        tool === "c:centroid" ||
        tool === "c:ortho" ||
        tool === "c:circum" ||
        tool === "c:incircle"
      ) {
        if (!selGeom.triangle) return false;
        const { pts, vertexIds } = selGeom.triangle;
        const [a, b, c] = pts;

        if (
          tool === "c:centroid" &&
          vertexIds[0] &&
          vertexIds[1] &&
          vertexIds[2] &&
          solved3D.owner.has(vertexIds[0])
        ) {
          const built = buildSpatialConstructionElements(
            "c:centroid",
            [vertexIds[0], vertexIds[1], vertexIds[2]],
            pageElements,
            solved3D
          );
          const createdIds: string[] = [];
          dispatcher.batch(() => {
            for (const el of built.elements) {
              const res = dispatcher.dispatch({
                type: "object.create",
                params: {
                  id: el.id,
                  type: el.type,
                  transform: el.transform,
                  style: el.style,
                  props: el.props,
                },
              });
              if (res.created?.[0]) createdIds.push(res.created[0]);
            }
          });
          if (createdIds.length > 0) setSelectedIds(createdIds);
          return true;
        }

        const center =
          tool === "c:centroid"
            ? centroid2D(a, b, c)
            : tool === "c:ortho"
              ? orthocenter2D(a, b, c)
              : tool === "c:circum"
                ? circumcenter2D(a, b, c)
                : incenter2D(a, b, c);
        if (!center) return false;

        const baseLetter =
          tool === "c:centroid"
            ? "G"
            : tool === "c:ortho"
              ? "H"
              : tool === "c:circum"
                ? "O"
                : "I";
        const ptName = getNextPointName(pageElements, [baseLetter, "K", "P", "Q"]);
        const ptId = newElId("pt");

        dispatcher.batch(() => {
          dispatcher.dispatch({
            type: "object.create",
            params: {
              id: ptId,
              type: "GeomPoint",
              transform: { x: center.x, y: center.y, scale: 1, rotation: 0, z: 0 },
              props: { name: ptName, constraint: { kind: "free" } },
            },
          });

          if (tool === "c:circum" || tool === "c:incircle") {
            const foot = tool === "c:incircle" ? footOfPerpendicular(center, a, b) : null;
            const r =
              tool === "c:circum"
                ? dist2D(center, a)
                : foot
                  ? dist2D(center, foot)
                  : 1;
            dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomCircle",
                style: { stroke: "#0891b2", width: 2 },
                props: { center: ptId, radius: { kind: "value", v: r } },
              },
            });
          }
        });

        return true;
      }

      // 2. Altitude / Median / Bisector (on selected triangle OR selected point + segment)
      if (tool === "c:altitude" || tool === "c:median" || tool === "c:bisector") {
        const kind =
          tool === "c:altitude"
            ? "altitude"
            : tool === "c:median"
              ? "median"
              : "bisector";
        const defaultName =
          tool === "c:altitude" ? "H" : tool === "c:median" ? "M" : "D";

        let vertexPt: Point2D | null = null;
        let vertexId: string | undefined;
        let sideA: Point2D | null = null;
        let sideB: Point2D | null = null;
        let sideAId: string | undefined;
        let sideBId: string | undefined;

        if (selGeom.point && selGeom.segment) {
          vertexPt = selGeom.point.pos;
          vertexId = selGeom.point.elementId;
          sideA = selGeom.segment.a;
          sideB = selGeom.segment.b;
          sideAId = selGeom.segment.aId;
          sideBId = selGeom.segment.bId;
        } else if (selGeom.triangle) {
          const { pts, vertexIds, rightAngleIndex } = selGeom.triangle;
          const vIdx = rightAngleIndex ?? 0;
          const i1 = (vIdx + 1) % 3;
          const i2 = (vIdx + 2) % 3;
          vertexPt = pts[vIdx];
          vertexId = vertexIds[vIdx];
          sideA = pts[i1];
          sideB = pts[i2];
          sideAId = vertexIds[i1];
          sideBId = vertexIds[i2];
        }

        if (vertexPt && sideA && sideB) {
          const foot =
            kind === "altitude"
              ? footOfPerpendicular(vertexPt, sideA, sideB)
              : kind === "median"
                ? midpoint2D(sideA, sideB)
                : bisectorFoot2D(vertexPt, sideA, sideB);
          if (foot) {
            const label = getNextPointName(pageElements, [
              defaultName,
              "K",
              "I",
              "E",
              "F",
            ]);
            dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomConstruction",
                style: {
                  stroke:
                    kind === "altitude"
                      ? "#dc2626"
                      : kind === "median"
                        ? "#16a34a"
                        : "#2563eb",
                  width: 2,
                },
                props: {
                  kind,
                  fromPt: vertexPt,
                  toPt: foot,
                  sideAPt: sideA,
                  sideBPt: sideB,
                  ...(vertexId ? { from: vertexId } : {}),
                  ...(sideAId ? { sideA: sideAId } : {}),
                  ...(sideBId ? { sideB: sideBId } : {}),
                  label,
                },
              },
            });
            return true;
          }
        }
        return false;
      }

      // 3. Midpoint / Perpendicular Bisector (on selected segment or 2 points)
      if (tool === "c:midpoint" || tool === "c:perpbis") {
        let pA: Point2D | null = null;
        let pB: Point2D | null = null;
        let aId: string | undefined;
        let bId: string | undefined;

        if (selGeom.segment && selGeom.segments.length === 1 && selGeom.points.length === 0) {
          pA = selGeom.segment.a;
          pB = selGeom.segment.b;
          aId = selGeom.segment.aId;
          bId = selGeom.segment.bId;
        } else if (selGeom.points.length === 2 && selGeom.segments.length === 0) {
          pA = selGeom.points[0].pos;
          pB = selGeom.points[1].pos;
          aId = selGeom.points[0].elementId;
          bId = selGeom.points[1].elementId;
        }

        if (pA && pB) {
          const mid = midpoint2D(pA, pB);
          if (tool === "c:midpoint") {
            const name = getNextPointName(pageElements, ["M", "N", "P", "Q"]);
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomPoint",
                transform: { x: mid.x, y: mid.y, scale: 1, rotation: 0, z: 0 },
                props: {
                  name,
                  constraint:
                    aId &&
                    bId &&
                    (byId.has(aId) || solved3D.owner.has(aId)) &&
                    (byId.has(bId) || solved3D.owner.has(bId))
                      ? { kind: "midpointOf", a: aId, b: bId }
                      : { kind: "free" },
                },
              },
            });
            if (res.created?.[0]) setSelectedIds([res.created[0]]);
          } else {
            const dx = pB.x - pA.x;
            const dy = pB.y - pA.y;
            const len = Math.hypot(dx, dy) || 1;
            const span = Math.max(1.2, Math.min(len * 0.65, 5.5));
            const nx = -dy / len;
            const ny = dx / len;
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomConstruction",
                props: {
                  kind: "perpBisector",
                  ...(aId && bId ? { sideA: aId, sideB: bId } : {}),
                  fromPt: { x: mid.x - nx * span, y: mid.y - ny * span },
                  toPt: { x: mid.x + nx * span, y: mid.y + ny * span },
                  sideAPt: pA,
                  sideBPt: pB,
                },
              },
            });
            if (res.created?.[0]) setSelectedIds([res.created[0]]);
          }
          return true;
        }
        return false;
      }

      // 4. Perpendicular / Parallel through selected Point + Segment
      if (tool === "c:perp" || tool === "c:parallel" || tool === "c:perp3d") {
        if (selGeom.point && selGeom.segment) {
          const ptId = selGeom.point.elementId;
          const aId = selGeom.segment.aId;
          const bId = selGeom.segment.bId;
          const p3P = ptId ? solved3D.p3.get(ptId) : undefined;
          const p3A = aId ? solved3D.p3.get(aId) : undefined;
          const p3B = bId ? solved3D.p3.get(bId) : undefined;
          if (tool === "c:perp3d" && ptId && aId && bId && p3P && p3A && p3B) {
            const dx3 = p3B.x - p3A.x;
            const dy3 = p3B.y - p3A.y;
            const dz3 = p3B.z - p3A.z;
            const lenSq3 = dx3 * dx3 + dy3 * dy3 + dz3 * dz3;
            if (lenSq3 > 1e-9) {
              const t =
                ((p3P.x - p3A.x) * dx3 +
                  (p3P.y - p3A.y) * dy3 +
                  (p3P.z - p3A.z) * dz3) /
                lenSq3;
              const foot2D = {
                x: selGeom.segment.a.x + t * (selGeom.segment.b.x - selGeom.segment.a.x),
                y: selGeom.segment.a.y + t * (selGeom.segment.b.y - selGeom.segment.a.y),
              };
              const footId = newElId("pt");
              const footName = getNextPointName(pageElements, ["H", "K", "M", "N"]);
              const created: string[] = [];
              dispatcher.batch(() => {
                const rPt = dispatcher.dispatch({
                  type: "object.create",
                  params: {
                    id: footId,
                    type: "GeomPoint",
                    transform: { x: foot2D.x, y: foot2D.y, scale: 1, rotation: 0, z: 0 },
                    props: {
                      name: footName,
                      constraint: { kind: "foot", p: ptId, a: aId, b: bId },
                    },
                  },
                });
                if (rPt.created?.[0]) created.push(rPt.created[0]);
                const rSeg = dispatcher.dispatch({
                  type: "object.create",
                  params: {
                    type: "GeomSegment",
                    style: { stroke: "#0f766e", width: 2, dash: true },
                    props: { from: ptId, to: footId },
                  },
                });
                if (rSeg.created?.[0]) created.push(rSeg.created[0]);
              });
              if (created.length > 0) setSelectedIds(created);
              return true;
            }
          }
          const dx = selGeom.segment.b.x - selGeom.segment.a.x;
          const dy = selGeom.segment.b.y - selGeom.segment.a.y;
          const isPerp = tool === "c:perp" || tool === "c:perp3d";
          const vx = isPerp ? -dy : dx;
          const vy = isPerp ? dx : dy;
          const pt = selGeom.point.pos;
          const res = dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "GeomConstruction",
              props: {
                kind: isPerp ? "perp" : "parallel",
                ...(ptId && aId && bId ? { from: ptId, sideA: aId, sideB: bId } : {}),
                fromPt: { x: pt.x - vx * 0.7, y: pt.y - vy * 0.7 },
                toPt: { x: pt.x + vx * 0.7, y: pt.y + vy * 0.7 },
                sideAPt: selGeom.segment.a,
                sideBPt: selGeom.segment.b,
              },
            },
          });
          if (res.created?.[0]) setSelectedIds([res.created[0]]);
          return true;
        }
        return false;
      }

      // 5. Intersection of 2 selected lines / 1 line + 1 circle
      if (tool === "c:intersect") {
        let inter: Point2D | null = null;
        let constraint: PointConstraint = { kind: "free" };
        if (selGeom.segments.length === 2) {
          const [s1, s2] = selGeom.segments;
          inter = intersectLines2D(
            { px: s1.a.x, py: s1.a.y, dx: s1.b.x - s1.a.x, dy: s1.b.y - s1.a.y },
            { px: s2.a.x, py: s2.a.y, dx: s2.b.x - s2.a.x, dy: s2.b.y - s2.a.y }
          );
          if (byId.has(s1.elementId) && byId.has(s2.elementId)) {
            constraint = { kind: "intersection", a: s1.elementId, b: s2.elementId, which: 0 };
          }
        } else if (selGeom.segments.length === 1 && selGeom.circles.length === 1) {
          const s = selGeom.segments[0];
          const c = selGeom.circles[0];
          inter = intersectLineCircleAt(
            { px: s.a.x, py: s.a.y, dx: s.b.x - s.a.x, dy: s.b.y - s.a.y },
            { cx: c.center.x, cy: c.center.y, r: c.r },
            0
          );
          if (byId.has(s.elementId) && byId.has(c.elementId)) {
            constraint = { kind: "intersection", a: s.elementId, b: c.elementId, which: 0 };
          }
        }
        if (inter) {
          const name = getNextPointName(pageElements, ["I", "K", "M", "N"]);
          const res = dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "GeomPoint",
              transform: { x: inter.x, y: inter.y, scale: 1, rotation: 0, z: 0 },
              props: { name, constraint },
            },
          });
          if (res.created?.[0]) setSelectedIds([res.created[0]]);
          return true;
        }
        return false;
      }

      // 6. Tangent from selected Point + Circle
      if (tool === "c:tangent") {
        if (selGeom.circle && selGeom.point) {
          const pt = selGeom.point.pos;
          const ptId = selGeom.point.elementId;
          const circ = selGeom.circle;
          const d = dist2D(pt, circ.center);
          if (d < circ.r - 0.08) {
            setStatusHint("Điểm nằm trong đường tròn — không kẻ được tiếp tuyến.");
            return true;
          }
          const createdIds: string[] = [];
          dispatcher.batch(() => {
            if (Math.abs(d - circ.r) <= 0.08) {
              const ux = (pt.x - circ.center.x) / (d || 1);
              const uy = (pt.y - circ.center.y) / (d || 1);
              const touch = { x: circ.center.x + ux * circ.r, y: circ.center.y + uy * circ.r };
              const span = Math.max(1.8, circ.r * 1.35);
              const r1 = dispatcher.dispatch({
                type: "object.create",
                params: {
                  type: "GeomConstruction",
                  props: {
                    kind: "tangent",
                    from: ptId,
                    circle: circ.elementId,
                    fromPt: { x: touch.x + uy * span, y: touch.y - ux * span },
                    toPt: { x: touch.x - uy * span, y: touch.y + ux * span },
                    sideAPt: circ.center,
                    sideBPt: touch,
                  },
                },
              });
              if (r1.created?.[0]) createdIds.push(r1.created[0]);
            } else {
              for (const side of [0, 1] as const) {
                const tPt = tangentPointToCircle(pt, { cx: circ.center.x, cy: circ.center.y, r: circ.r }, side);
                if (!tPt) continue;
                const rTan = dispatcher.dispatch({
                  type: "object.create",
                  params: {
                    type: "GeomConstruction",
                    props: {
                      kind: "tangent",
                      from: ptId,
                      circle: circ.elementId,
                      tangentSide: side,
                      fromPt: pt,
                      toPt: tPt,
                      sideAPt: circ.center,
                      sideBPt: tPt,
                    },
                  },
                });
                if (rTan.created?.[0]) createdIds.push(rTan.created[0]);
              }
            }
          });
          if (createdIds.length > 0) setSelectedIds(createdIds);
          return true;
        }
        return false;
      }

      // 6. 3D Cross-Section from 3 selected points
      if (tool === "c:section") {
        const ptIds = selGeom.points.map((p) => p.elementId).filter(Boolean);
        if (ptIds.length === 3) {
          const ownerId = ptIds
            .map((id) => solved3D.owner.get(id))
            .find((id): id is string => Boolean(id));
          const solidEl = ownerId ? byId.get(ownerId) : undefined;
          if (solidEl && solidEl.type === "Solid3D") {
            const secId = newElId("sec");
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                id: secId,
                type: "RoundSection",
                style: { stroke: "#e8590c", fill: "rgba(240,140,0,0.35)", width: 2 },
                props: { solid: solidEl.id, points: ptIds },
              },
            });
            if (res.created?.[0]) setSelectedIds([res.created[0]]);
            return true;
          }
        }
      }

      return false;
    },
    [selectedElements, hydratedPts, byId, solved3D, pageElements, dispatcher]
  );

  // Select tool helper clearing transient multi-step drafts
  const handleSelectTool = useCallback(
    (rawTool: WhiteboardTool) => {
      stylusMachineRef.current.forceReset();
      const next = normalizeToolId(rawTool);
      if (next === "erase" && activeTool !== "erase") {
        previousToolBeforeEraserRef.current = activeTool;
      }
      draftTwoPtRef.current = null;
      setDraftPreviewLine(null);
      setDraftPolygonPts([]);
      setPickedItems([]);
      setStatusHint(null);
      setSolidSubSel(null);
      if (next !== "ink:laser") {
        setLiveLaserScreenPos(null);
        setIsLaserPressed(false);
      }
      if (typeof next === "string" && tryApplyConstructionFromSelection(next)) {
        if (autoSwitchTarget === "off") {
          setSelectedIds([]);
          setActiveTool(next);
        } else {
          resetToolAfterCreation();
        }
        return;
      }
      setActiveTool(next);
    },
    [activeTool, autoSwitchTarget, resetToolAfterCreation, tryApplyConstructionFromSelection]
  );

  // Style State Aggregation
  const selectionStyleState: SelectionStyleState = useMemo(() => {
    if (selectedElements.length === 0) {
      return { count: 0, stroke: null, width: null, dash: null };
    }
    let commonStroke: string | "mixed" | null =
      selectedElements[0].style?.stroke ?? null;
    let commonWidth: number | "mixed" | null =
      selectedElements[0].style?.width ?? null;
    let commonDash: boolean | "mixed" | null =
      selectedElements[0].style?.dash ?? null;

    for (let i = 1; i < selectedElements.length; i++) {
      const s = selectedElements[i].style;
      if ((s.stroke ?? null) !== commonStroke) commonStroke = "mixed";
      if ((s.width ?? null) !== commonWidth) commonWidth = "mixed";
      if ((s.dash ?? null) !== commonDash) commonDash = "mixed";
    }
    return {
      count: selectedElements.length,
      stroke: commonStroke,
      width: commonWidth,
      dash: commonDash,
    };
  }, [selectedElements]);

  const handlePickStyle = useCallback(
    (patch: StylePatch, isCtrlPressed: boolean) => {
      if (selectedElements.length > 0) {
        dispatcher.batch(() => {
          for (const el of selectedElements) {
            dispatcher.dispatch({
              type: "style.set",
              params: {
                id: el.id,
                style: {
                  ...(patch.stroke !== undefined ? { stroke: patch.stroke } : {}),
                  ...(patch.width !== undefined ? { width: patch.width } : {}),
                  ...(patch.dash !== undefined ? { dash: patch.dash } : {}),
                },
              },
            });
          }
        });
      }

      if (selectedElements.length === 0 || !isCtrlPressed) {
        setCurrentStyle((prev) => {
          const next = {
            ...prev,
            ...(patch.stroke !== undefined ? { stroke: patch.stroke } : {}),
            ...(patch.width !== undefined ? { width: patch.width } : {}),
            ...(patch.dash !== undefined ? { dash: patch.dash } : {}),
          };
          saveDrawStyle({
            stroke: next.stroke ?? null,
            width: next.width ?? null,
            dash: next.dash ?? null,
          });
          return next;
        });
      }
    },
    [selectedElements, dispatcher]
  );

  // Selection Actions (Delete with cascading deps, Duplicate, Copy, Cut, Paste, Hide, Lock)
  const handleLockSelection = useCallback(() => {
    if (selectedIds.length === 0) return;
    dispatcher.batch(() => {
      for (const id of selectedIds) {
        const el = byId.get(id);
        dispatcher.dispatch({
          type: "object.update",
          params: {
            id,
            props: {
              locked: true,
              ...(el?.type === "Image" ? { isPdfPage: true } : {}),
            },
            style: { locked: true },
          },
        });
      }
    });
    setSelectedIds([]);
    setStatusHint(
      '🔒 Đã khóa khối vào trang. Nhấp đúp lên khối hoặc mở danh sách "🔒 khối đang khoá" ở góc dưới trái để mở lại.'
    );
  }, [selectedIds, dispatcher, byId]);

  const handleUnlockElement = useCallback(
    (id: string) => {
      dispatcher.dispatch({
        type: "object.update",
        params: {
          id,
          props: { locked: false },
          style: { locked: false },
        },
      });
      setSelectedIds([id]);
      setHoveredLockedId((prev) => (prev === id ? null : prev));
      setStatusHint("🔓 Đã mở khoá khối. Bạn có thể di chuyển hoặc chỉnh sửa.");
    },
    [dispatcher]
  );

  const handleUnlockAllLocked = useCallback(() => {
    if (lockedElements.length === 0) return;
    dispatcher.batch(() => {
      for (const el of lockedElements) {
        dispatcher.dispatch({
          type: "object.update",
          params: {
            id: el.id,
            props: { locked: false },
            style: { locked: false },
          },
        });
      }
    });
    setSelectedIds(lockedElements.map((el) => el.id));
    setStatusHint(
      `🔓 Đã mở khoá ${lockedElements.length} khối trên trang. Bạn có thể di chuyển hoặc chỉnh sửa.`
    );
  }, [lockedElements, dispatcher]);

  const handleTogglePagePdfLock = useCallback(
    (targetPage: number) => {
      const allEls = dispatcher.getAllElements();
      const pdfEls = allEls.filter(
        (el) =>
          (el.type === "Image" || el.props?.isPdfPage) &&
          (el.props?.isPdfPage || el.props?.locked || el.style?.locked) &&
          ((el.meta?.page ?? 1) === targetPage)
      );
      if (pdfEls.length === 0) return;

      const anyLocked = pdfEls.some(
        (el) => el.props?.locked || el.style?.locked
      );

      dispatcher.batch(() => {
        for (const el of pdfEls) {
          dispatcher.dispatch({
            type: "object.update",
            params: {
              id: el.id,
              props: { locked: !anyLocked },
              style: { locked: !anyLocked },
            },
          });
        }
      });

      if (anyLocked) {
        setSelectedIds(pdfEls.map((el) => el.id));
        setStatusHint(
          `✓ Đã mở khóa trang PDF trên trang ${targetPage}. Bạn có thể di chuyển, phóng to hoặc xoá.`
        );
      } else {
        setSelectedIds([]);
        setStatusHint(
          `🔒 Đã khóa cố định trang PDF trên trang ${targetPage} vào giấy (không thể chọn hay di chuyển).`
        );
      }
    },
    [dispatcher]
  );

  const pagePdfStatus = useMemo(() => {
    const status: Record<
      number,
      { hasPdf: boolean; locked: boolean; elementId: string }
    > = {};
    for (const el of elements) {
      if (
        el.type === "Image" &&
        (el.props?.isPdfPage || el.props?.locked || el.style?.locked)
      ) {
        const p = el.meta?.page ?? 1;
        const isLocked = Boolean(el.props?.locked || el.style?.locked);
        status[p] = {
          hasPdf: true,
          locked: isLocked,
          elementId: el.id,
        };
      }
    }
    return status;
  }, [elements]);

  const handleDeleteSelected = useCallback(() => {
    const targetIds = selectedElements.map((el) => el.id);
    if (targetIds.length === 0) return;
    dispatcher.deleteObjects(targetIds);
    setSelectedIds([]);
    setOrbitActiveId(null);
  }, [selectedElements, dispatcher]);

  const handleDuplicateSelected = useCallback(() => {
    const targetIds = selectedElements.map((el) => el.id);
    if (targetIds.length === 0) return;
    const newIds = dispatcher.duplicate(targetIds);
    setSelectedIds(newIds);
  }, [selectedElements, dispatcher]);

  const computeElementsCenter = useCallback(
    (els: CanvasElement[], contextEls: CanvasElement[]): Point2D | null => {
      if (els.length === 0) return null;
      const box = getCompositeBoundingBox(els, contextEls, viewport.scale);
      if (box) {
        return {
          x: (box.minX + box.maxX) / 2,
          y: (box.minY + box.maxY) / 2,
        };
      }
      return {
        x: els.reduce((acc, el) => acc + (el.transform.x || 0), 0) / els.length,
        y: els.reduce((acc, el) => acc + (el.transform.y || 0), 0) / els.length,
      };
    },
    [viewport.scale]
  );

  const handleCopySelected = useCallback(() => {
    if (selectedElements.length === 0) return;
    const snapshot = buildClipboardSnapshot(selectedElements, byId);
    const originCenter = computeElementsCenter(snapshot.elements, pageElements);
    setClipboard({ ...snapshot, originCenter });
    lastPasteCursorRef.current = null;
  }, [selectedElements, byId, computeElementsCenter, pageElements]);

  const handleCutSelected = useCallback(() => {
    const targetIds = selectedElements.map((el) => el.id);
    if (targetIds.length === 0) return;
    const snapshot = buildClipboardSnapshot(selectedElements, byId);
    const originCenter = computeElementsCenter(snapshot.elements, pageElements);
    setClipboard({ ...snapshot, originCenter });
    lastPasteCursorRef.current = null;
    dispatcher.deleteObjects(targetIds);
    setSelectedIds([]);
    setOrbitActiveId(null);
  }, [selectedElements, byId, computeElementsCenter, pageElements, dispatcher]);

  const handlePaste = useCallback(() => {
    if (clipboard.elements.length === 0) return;

    const rect = containerRef.current?.getBoundingClientRect();
    const client = lastPointerClientRef.current;
    let targetWorld: Point2D | null = null;

    if (
      rect &&
      client &&
      client.x >= rect.left &&
      client.x <= rect.right &&
      client.y >= rect.top &&
      client.y <= rect.bottom
    ) {
      targetWorld = screenToWorld(
        client.x,
        client.y,
        viewport.tx,
        viewport.ty,
        viewport.scale,
        rect
      );
    } else if (cursorWorld) {
      targetWorld = cursorWorld;
    }

    let dx = 0.5;
    let dy = -0.5;
    if (targetWorld) {
      const prev = lastPasteCursorRef.current;
      const isSameCursor = Boolean(
        prev && Math.hypot(targetWorld.x - prev.x, targetWorld.y - prev.y) < 0.05
      );
      const repeat = isSameCursor && prev ? prev.count + 1 : 0;
      const nudgeX = repeat * 0.5;
      const nudgeY = -repeat * 0.5;
      lastPasteCursorRef.current = { x: targetWorld.x, y: targetWorld.y, count: repeat };

      const center =
        clipboard.originCenter ??
        computeElementsCenter(clipboard.elements, clipboard.elements);
      if (center) {
        dx = targetWorld.x + nudgeX - center.x;
        dy = targetWorld.y + nudgeY - center.y;
      }
    }

    const pastePage =
      isA4Format && a4Opt && targetWorld
        ? Math.max(
            1,
            Math.min(pageCount, Math.floor(-targetWorld.y / (a4Opt.heightWorld + 0.8)) + 1)
          )
        : currentPage;

    const ordered = [...clipboard.elements].sort((a, b) => {
      const aF = CLIPBOARD_FOUNDATIONAL_TYPES.has(a.type) ? 0 : 1;
      const bF = CLIPBOARD_FOUNDATIONAL_TYPES.has(b.type) ? 0 : 1;
      return aF - bF;
    });

    const idMap = new Map<string, string>();
    const primaryIdSet = new Set(clipboard.primaryIds);
    const created: string[] = [];
    const primaryCreated: string[] = [];
    const batchSeed = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    dispatcher.batch(() => {
      ordered.forEach((el, idx) => {
        const pasteTag = `paste_${batchSeed}_${idx}`;
        const remappedProps = remapClipboardProps(
          el.props as Record<string, unknown>,
          idMap,
          pasteTag
        );
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: el.type,
            page: pastePage,
            transform: {
              ...el.transform,
              x: el.transform.x + dx,
              y: el.transform.y + dy,
            },
            style: { ...el.style },
            props: remappedProps,
          },
        });
        const newId = res.created?.[0];
        if (newId) {
          idMap.set(el.id, newId);
          created.push(newId);
          if (primaryIdSet.has(el.id)) {
            primaryCreated.push(newId);
          }
        }
      });
    });

    setSelectedIds(primaryCreated.length > 0 ? primaryCreated : created);
  }, [
    clipboard,
    dispatcher,
    containerRef,
    viewport,
    cursorWorld,
    computeElementsCenter,
    isA4Format,
    a4Opt,
    pageCount,
    currentPage,
  ]);

  const handleHideSelected = useCallback(() => {
    const targetIds = selectedElements.map((el) => el.id);
    if (targetIds.length === 0) return;
    dispatcher.hideObjects(targetIds);
    setSelectedIds([]);
  }, [selectedElements, dispatcher]);

  const handleUnhideAll = useCallback(() => {
    dispatcher.unhideAll(currentPage);
  }, [dispatcher, currentPage]);

  // 3D Orbit Helpers
  const activeOrbitElement = useMemo(() => {
    const id =
      orbitActiveId ??
      selectedElements.find(
        (el) => el.type === "Solid3D" || el.type === "Axes3D" || el.type === "SpaceFigure"
      )?.id ??
      null;
    if (!id) return null;
    let el = byId.get(id);
    const spaceAxesId =
      el?.type === "SpaceFigure" && typeof el.props?.axes === "string"
        ? el.props.axes
        : null;
    if (spaceAxesId) {
      const parentAxes = byId.get(spaceAxesId);
      if (parentAxes && parentAxes.type === "Axes3D") {
        el = parentAxes;
      }
    }
    if (!el || (el.type !== "Solid3D" && el.type !== "Axes3D")) return null;
    return el;
  }, [orbitActiveId, selectedElements, byId]);

  const activeOrbitCam = useMemo<CameraMatrix3>(() => {
    if (!activeOrbitElement) return defaultCameraForSolid("pyramid");
    const cached = orbitCamById[activeOrbitElement.id];
    if (cached) return cached;
    const props = activeOrbitElement.props as Partial<Solid3DProps>;
    if (typeof props.azimuth === "number" || typeof props.elevation === "number") {
      return azimuthElevationToCamera(props.azimuth ?? 26, props.elevation ?? 17);
    }
    return defaultCameraForSolid(
      activeOrbitElement.type === "Axes3D"
        ? "axes"
        : (props.kind ?? "pyramid")
    );
  }, [activeOrbitElement, orbitCamById]);

  const activeOrbitAngles = useMemo(
    () => cameraToAzimuthElevation(activeOrbitCam),
    [activeOrbitCam]
  );

  const applyOrbitCamera = useCallback(
    (solidEl: CanvasElement, nextCam: CameraMatrix3) => {
      const { azimuth, elevation } = cameraToAzimuthElevation(nextCam);
      setOrbitCamById((prev) => ({ ...prev, [solidEl.id]: nextCam }));
      dispatcher.layout(() => {
        dispatcher.dispatch({
          type: "object.update",
          params: {
            id: solidEl.id,
            props: { ...solidEl.props, azimuth, elevation },
          },
        });
      });
    },
    [dispatcher]
  );

  useEffect(() => {
    if (!isAutoSpin || !activeOrbitElement) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setOrbitCamById((prev) => {
        const cur =
          prev[activeOrbitElement.id] ??
          defaultCameraForSolid(
            activeOrbitElement.type === "Axes3D"
              ? "axes"
              : ((activeOrbitElement.props as Partial<Solid3DProps>).kind ??
                  "pyramid")
          );
        const next = orbitCamera(cur, dt * 0.7, 0);
        return { ...prev, [activeOrbitElement.id]: next };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isAutoSpin, activeOrbitElement]);

  // Fullscreen (supports native Android Immersive system-bar hide + Web Fullscreen API)
  const handleToggleFullscreen = useCallback(() => {
    const androidBridge =
      typeof window !== "undefined"
        ? (
            window as unknown as {
              PhysBoardAndroid?: { setFullscreen?: (enabled: boolean) => void };
            }
          ).PhysBoardAndroid
        : undefined;
    if (androidBridge?.setFullscreen) {
      const next = !isFullscreen;
      androidBridge.setFullscreen(next);
      setIsFullscreen(next);
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onAndroidFs = (ev: Event) => {
      const detail = (ev as CustomEvent<boolean>).detail;
      setIsFullscreen(Boolean(detail));
    };
    document.addEventListener("fullscreenchange", onFs);
    window.addEventListener("physboard-android-fullscreen", onAndroidFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      window.removeEventListener("physboard-android-fullscreen", onAndroidFs);
    };
  }, []);

  // PageBar Handlers backed by Y.Map("pages")
  const handlePrevPage = useCallback(() => {
    if (currentPage > 1) {
      setYjsCurrentPage(doc, currentPage - 1);
      if (isA4Format) {
        scrollToPage(currentPage - 1);
      }
      setSelectedIds([]);
      setOrbitActiveId(null);
    }
  }, [doc, currentPage, isA4Format, scrollToPage]);

  const handleNextPage = useCallback(() => {
    if (currentPage < pageCount) {
      setYjsCurrentPage(doc, currentPage + 1);
      if (isA4Format) {
        scrollToPage(currentPage + 1);
      }
      setSelectedIds([]);
      setOrbitActiveId(null);
    }
  }, [doc, currentPage, pageCount, isA4Format, scrollToPage]);

  const handleAddPage = useCallback(() => {
    const added = addYjsPage(doc);
    setYjsCurrentPage(doc, added.count);
    if (isA4Format) {
      setTimeout(() => {
        scrollToPage(added.count);
      }, 40);
    }
    setSelectedIds([]);
    setOrbitActiveId(null);
  }, [doc, isA4Format, scrollToPage]);

  useEffect(() => {
    handleAddPageRef.current = handleAddPage;
  }, [handleAddPage]);

  // Execute any registered command from Command Palette or Keyboard Shortcut
  const executeCommand = useCallback(
    (commandId: string) => {
      if (commandId.startsWith("tool:")) {
        handleSelectTool(commandId.slice(5) as WhiteboardTool);
        return;
      }
      if (commandId === "phys:drawer") {
        handleSelectTool("select");
        setMathDrawerOpen(false);
        setChemistryDrawerOpen(false);
        setPhysicsDrawerOpen(true);
        return;
      }
      if (commandId === "math:drawer") {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setChemistryDrawerOpen(false);
        setMathDrawerOpen(true);
        return;
      }
      if (commandId === "chem:drawer") {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setMathDrawerOpen(false);
        setChemistryDrawerOpen(true);
        return;
      }
      if (commandId === "sim:launcher") {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setMathDrawerOpen(false);
        setChemistryDrawerOpen(false);
        setSimLauncherOpen(true);
        return;
      }
      switch (commandId) {
        case "action:openCommands":
          setCommandPaletteOpen(true);
          break;
        case "action:toggleConstructMarks":
          setConstructMarksEnabled(!getConstructMarksEnabled());
          setConstructMarksTick((n) => n + 1);
          break;
        case "action:openPlotDialog":
          setPlotDialogOpen(true);
          break;
        case "action:axesPoint":
          setAxesPointDialogOpen(true);
          break;
        case "action:axesVector":
          setAxesVectorDialogOpen(true);
          break;
        case "action:axesEquation":
          setCurve2dDialogMode("equation");
          break;
        case "action:axesInequality":
          setCurve2dDialogMode("inequality");
          break;
        case "action:axesParametric":
          setCurve2dDialogMode("parametric");
          break;
        case "action:axesSequence":
          setCurve2dDialogMode("sequence");
          break;
        case "action:openChartDialog":
          setChartDialogOpen(true);
          break;
        case "action:openRealWorldDrawer":
          setRealWorldDrawerOpen(true);
          break;
        case "action:duplicate":
          handleDuplicateSelected();
          break;
        case "action:zoomIn":
          zoomIn();
          break;
        case "action:zoomOut":
          zoomOut();
          break;
        case "action:zoomReset":
        case "action:fitView":
          resetView();
          break;
        case "action:toggleGrid":
          setGridEnabled((g) => !g);
          break;
        case "action:prevPage":
          handlePrevPage();
          break;
        case "action:nextPage":
          handleNextPage();
          break;
        case "action:addPage":
          handleAddPage();
          break;
        case "action:fullscreen":
          handleToggleFullscreen();
          break;
        case "action:exportPng":
          if (doc) {
            exportPNG(containerRef.current, doc, currentPage)
              .then((blob) => downloadBlob(blob, "physboard-bang-ve.png"))
              .catch(() => {});
          }
          break;
        case "action:exportPdf":
          setExportPdfModalOpen(true);
          break;
        case "action:unlockAll":
          handleUnlockAllLocked();
          break;
        case "action:cropQuestion":
          handleSelectTool("select");
          setQuestionCropOpen(true);
          break;
        case "action:classroomTools":
          setClassroomToolsOpen((v) => !v);
          break;
        case "action:reportBug":
          setSettingsInitialTab("feedback");
          setSettingsModalOpen(true);
          break;
        case "action:donate":
          setSettingsInitialTab("donate");
          setSettingsModalOpen(true);
          break;
      }
    },
    [
      handleSelectTool,
      handleDuplicateSelected,
      handleUnlockAllLocked,
      zoomIn,
      zoomOut,
      resetView,
      handlePrevPage,
      handleNextPage,
      handleAddPage,
      handleToggleFullscreen,
      doc,
      containerRef,
      currentPage,
    ]
  );

  const {
    commitDraftPolygon,
    findNearestPoint,
    snapPointAtCursor,
    commitTwoPointShape,
    handleConstructionClick,
  } = useGeometryBuilder({
    dispatcher,
    viewport,
    byId,
    hydratedPts,
    solved3D,
    pageElements,
    currentStyle,
    a4Opt,
    draftPolygonPts,
    setDraftPolygonPts,
    pickedItems,
    setPickedItems,
    setStatusHint,
    setActiveTool,
    resetToolAfterCreation,
    setAngleDialog,
  });

  const resolveTwoPointEnd = useCallback(
    (start: Point2D, rawWorldPos: Point2D, tool: string, bypassDetent = false) => {
      const snap = findNearestPoint(rawWorldPos, 24);
      if (snap) {
        return {
          point: snap.pos,
          snapId: snap.id,
          snappedMeasure: false,
          snappedValue: null as number | null,
        };
      }
      const supportsDetent =
        tool === "circle" || SEGMENT_LIKE_TOOLS.has(tool);
      if (!supportsDetent) {
        return {
          point: rawWorldPos,
          snapId: undefined as string | undefined,
          snappedMeasure: false,
          snappedValue: null as number | null,
        };
      }
      const detent = applyNiceLengthDetent(
        start,
        rawWorldPos,
        viewport.scale || 45,
        { bypass: bypassDetent }
      );
      return {
        point: detent.point,
        snapId: undefined as string | undefined,
        snappedMeasure: detent.snapped,
        snappedValue: detent.snappedValue,
      };
    },
    [findNearestPoint, viewport.scale]
  );

  // Global Keyboard Shortcuts + Android Back dismissal hook
  useKeyboardShortcuts({
    commandPaletteOpen,
    setCommandPaletteOpen,
    activeTool,
    selectedIds,
    setSelectedIds,
    setOrbitActiveId,
    pageElements,
    hasDraftTwoPt: () => Boolean(draftTwoPtRef.current),
    clearDraftTwoPt: () => {
      draftTwoPtRef.current = null;
      setDraftPreviewLine(null);
    },
    draftPolygonLen: draftPolygonPts.length,
    clearDraftPolygon: () => setDraftPolygonPts([]),
    commitDraftPolygon,
    pickedItemsLen: pickedItems.length,
    clearPickedItems: () => setPickedItems([]),
    setStatusHint,
    mathSessionOpen: Boolean(mathSession),
    closeMathSession: () => setMathSession(null),
    shareModalOpen,
    closeShareModal: () => setShareModalOpen(false),
    realWorldDrawerOpen,
    closeRealWorldDrawer: () => setRealWorldDrawerOpen(false),
    physicsDrawerOpen,
    closePhysicsDrawer: () => setPhysicsDrawerOpen(false),
    mathDrawerOpen,
    closeMathDrawer: () => setMathDrawerOpen(false),
    chemistryDrawerOpen,
    closeChemistryDrawer: () => setChemistryDrawerOpen(false),
    calculatorOpen,
    closeCalculator: () => setCalculatorOpen(false),
    classroomToolsOpen,
    closeClassroomTools: () => setClassroomToolsOpen(false),
    equationModalOpen,
    closeEquationModal: () => setEquationModalOpen(false),
    simLauncherOpen,
    closeSimLauncher: () => setSimLauncherOpen(false),
    activeSimVisible: Boolean(activeSim && !simMinimized),
    minimizeActiveSim: () => setSimMinimized(true),
    questionCropOpen,
    closeQuestionCrop: () => setQuestionCropOpen(false),
    exportPdfModalOpen,
    closeExportPdfModal: () => setExportPdfModalOpen(false),
    settingsModalOpen,
    closeSettingsModal: () => setSettingsModalOpen(false),
    boardManagerOpen,
    closeBoardManager: () => setBoardManagerOpen(false),
    pageManagerOpen,
    closePageManager: () => setPageManagerOpen(false),
    laserSettingsOpen,
    closeLaserSettings: () => setLaserSettingsOpen(false),
    featureGuideOpen,
    closeFeatureGuide: () => setFeatureGuideOpen(false),
    shortcutMap,
    clearSolidSubSel: () => setSolidSubSel(null),
    undo,
    redo,
    handleDeleteSelected,
    handleCopySelected,
    handleCutSelected,
    handlePaste,
    handleSelectTool,
    executeCommand,
  });


  // --- PDF Import Handler ---
  const handleInsertPdfPages = useCallback(
    (pages: ImportedPdfPage[]) => {
      if (pages.length === 0) return;

      // 1. Determine A4 format: landscape vs portrait based on the PDF aspect ratio
      const isPdfLandscape = pages[0].pixelWidth > pages[0].pixelHeight;
      const targetFormat: BoardFormatId = isPdfLandscape
        ? "a4_landscape"
        : "a4_portrait";

      const a4Option =
        BOARD_FORMAT_OPTIONS.find((f) => f.id === targetFormat) ||
        BOARD_FORMAT_OPTIONS[1];
      const pageW = a4Option.widthWorld;
      const pageH = a4Option.heightWorld;
      const pageGap = 0.8;
      const pageStep = pageH + pageGap;

      const targetBoardConfig: PageBoardConfig = {
        ...(currentBoardConfig || DEFAULT_PAGE_BOARD_CONFIG),
        format: targetFormat,
      };

      const startPage = currentPage;
      let targetCount = pageCount;

      dispatcher.batch(() => {
        // Ensure all existing pages up to current page have targetBoardConfig
        for (let p = 1; p <= targetCount; p++) {
          writePageBoardConfig(doc, p, targetBoardConfig);
        }

        pages.forEach((pg, idx) => {
          const pageNum = startPage + idx;
          while (targetCount < pageNum) {
            const added = addYjsPage(doc);
            targetCount = added.count;
            writePageBoardConfig(doc, pageNum, targetBoardConfig);
          }
          if (pageNum <= targetCount) {
            writePageBoardConfig(doc, pageNum, targetBoardConfig);
          }

          // Exact math world coordinates matching paper sheet rect[data-page-rect=pageNum]
          const pageTop = (pageNum - 1) * pageStep;
          const targetY = -(pageTop + pageH / 2);

          dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "Image",
              page: pageNum,
              transform: {
                x: 0,
                y: targetY,
                scale: 1,
                rotation: 0,
                z: 0,
              },
              props: {
                src: pg.src,
                w: pageW,
                h: pageH,
                locked: true,
                isPdfPage: true,
                pageNumber: pg.pageNumber,
              },
              style: {
                locked: true,
              },
            },
          });
        });
      });

      handleSelectTool("select");
      setYjsCurrentPage(doc, startPage);
      setSelectedIds([]);
      if (scrollToPage) {
        scrollToPage(startPage);
      }
      setStatusHint(
        `✓ Đã chèn ${pages.length} trang PDF vừa khít khổ giấy và tự động khóa cố định (bấm nút 🔒 trên trang để mở khóa).`
      );
    },
    [dispatcher, doc, currentPage, pageCount, currentBoardConfig, scrollToPage, handleSelectTool]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as { __testInsertPdfPages?: (pages: ImportedPdfPage[]) => void }).__testInsertPdfPages = handleInsertPdfPages;
      (window as unknown as { __testSetBoardFormat?: (fmt: BoardFormatId) => void }).__testSetBoardFormat = (fmt: BoardFormatId) => {
        writePageBoardConfig(doc, currentPage, {
          ...(currentBoardConfig || DEFAULT_PAGE_BOARD_CONFIG),
          format: fmt,
        });
      };
      (window as unknown as { __testTriggerOverscrollAddPage?: () => void }).__testTriggerOverscrollAddPage = handleAddPage;
    }
  }, [handleInsertPdfPages, doc, currentPage, currentBoardConfig, handleAddPage]);

  // Check pending PDF import from BoardManager
  useEffect(() => {
    if (typeof window === "undefined") return;
    let isCancelled = false;

    retrievePendingPdfPages(activeRoomId)
      .then((pages) => {
        if (!isCancelled && pages && Array.isArray(pages) && pages.length > 0) {
          setTimeout(() => {
            if (!isCancelled) {
              handleInsertPdfPages(pages as ImportedPdfPage[]);
            }
          }, 150);
        }
      })
      .catch((err) => {
        console.error("Error processing pending PDF import:", err);
      });

    return () => {
      isCancelled = true;
    };
  }, [activeRoomId, handleInsertPdfPages]);

  const handleM3Action = useCallback(
    (action: M3MenuAction) => {
      if (action.kind === "tool") {
        handleSelectTool(action.toolId);
        if (action.hint) setStatusHint(action.hint);
      } else {
        if (autoSwitchTarget !== "off") {
          handleSelectTool("select");
        }
        if (action.kind === "open-plot-dialog") {
          setPlotDialogOpen(true);
        } else if (action.kind === "open-conic-dialog") {
          setConicDialogKind(action.conicKind);
        } else if (action.kind === "open-vartable-dialog") {
          setVarTableDialogMode(action.mode);
        } else if (action.kind === "open-chart-dialog") {
          setChartDialogOpen(true);
        } else if (action.kind === "open-bayes-dialog") {
          setBayesDialogOpen(true);
        } else if (action.kind === "open-numberline-dialog") {
          setNumberLineDialogOpen(true);
        } else if (action.kind === "open-realworld-drawer") {
          setRealWorldDrawerOpen(true);
        } else if (action.kind === "open-decor-help") {
          setStatusHint(
            "Chọn một đoạn thẳng trên bảng rồi dùng thanh Trang trí đoạn ở bên dưới."
          );
        }
      }
    },
    [autoSwitchTarget, handleSelectTool]
  );

  const ensureAxes2D = useCallback((): string => {
    if (selectedAxes2D) return selectedAxes2D.id;
    const existing = pageElements.find((el) => el.type === "Axes2D");
    if (existing) return existing.id;
    const center = getViewCenter();
    const id = newElId("axes");
    dispatcher.dispatch({
      type: "object.create",
      params: {
        id,
        type: "Axes2D",
        transform: { x: center.x, y: center.y, scale: 1, rotation: 0, z: 0 },
        style: { stroke: "#475569", width: 1.5 },
        props: { size: 5, grid: true, ticks: "int", legend: true },
      },
    });
    return id;
  }, [selectedAxes2D, pageElements, getViewCenter, dispatcher]);

  const ensureAxes3D = useCallback((): string => {
    const sel =
      selectedElements.length === 1 && selectedElements[0].type === "Axes3D"
        ? selectedElements[0]
        : null;
    if (sel) return sel.id;
    const existing = pageElements.find((el) => el.type === "Axes3D");
    if (existing) return existing.id;
    const center = getViewCenter();
    const axesEl = createOxyzElement(center, { page: currentPage });
    dispatcher.dispatch({
      type: "object.create",
      params: {
        id: axesEl.id,
        type: axesEl.type,
        transform: axesEl.transform,
        style: axesEl.style,
        props: axesEl.props,
      },
    });
    return axesEl.id;
  }, [selectedElements, pageElements, getViewCenter, currentPage, dispatcher]);

  const handleSubmitPlot = useCallback(
    (
      exprLatex: string,
      params: Array<{
        name: string;
        min: number;
        max: number;
        step: number;
        value: number;
      }>,
      domain?: [number, number]
    ) => {
      let createdPlotId = "";
      dispatcher.batch(() => {
        const axesId = ensureAxes2D();
        const axesEl = pageElements.find((e) => e.id === axesId);
        const axX = axesEl?.transform.x ?? getViewCenter().x;
        const axY = axesEl?.transform.y ?? getViewCenter().y;

        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Plot",
            transform: { x: axX, y: axY, scale: 1, rotation: 0, z: 0 },
            style: { stroke: "#2563eb", width: 2.2 },
            props: {
              exprLatex,
              params,
              ...(domain ? { domain } : {}),
              axes: axesId,
              color: "#2563eb",
              marks: {
                roots: true,
                extrema: true,
                yIntercept: true,
                asymptotes: true,
              },
            },
          },
        });
        createdPlotId = res.created?.[0] ?? "";

        params.forEach((p, idx) => {
          dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "Slider",
              transform: {
                x: axX - 4.8,
                y: axY + 4.2 - idx * 1.15,
                scale: 1,
                rotation: 0,
                z: 2,
              },
              props: {
                name: p.name,
                min: p.min,
                max: p.max,
                step: p.step,
                value: p.value,
              },
            },
          });
        });
      });

      setPlotDialogOpen(false);
      if (autoSwitchTarget === "select" && createdPlotId) setSelectedIds([createdPlotId]);
      resetToolAfterCreation();
    },
    [autoSwitchTarget, dispatcher, ensureAxes2D, pageElements, getViewCenter, resetToolAfterCreation]
  );

  // Sync slider drag -> matching Plot.props.params
  const handleChangeSliderValue = useCallback(
    (sliderId: string, nextVal: number) => {
      const sliderEl = byId.get(sliderId);
      if (!sliderEl) return;
      const paramName =
        typeof sliderEl.props?.name === "string" ? sliderEl.props.name : "";

      dispatcher.batch(() => {
        dispatcher.dispatch({
          type: "object.update",
          params: {
            id: sliderId,
            props: { ...sliderEl.props, value: nextVal },
          },
        });
        if (paramName) {
          for (const el of pageElements) {
            if (el.type !== "Plot" || !Array.isArray(el.props.params)) continue;
            const list = el.props.params as Array<Record<string, unknown>>;
            if (list.some((p) => p.name === paramName)) {
              const nextParams = list.map((p) =>
                p.name === paramName ? { ...p, value: nextVal } : p
              );
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: el.id,
                  props: { ...el.props, params: nextParams },
                },
              });
            }
          }
        }
      });
    },
    [byId, pageElements, dispatcher]
  );

  const handleUpdatePlotExpr = useCallback(
    (plotId: string, exprLatex: string) => {
      const el = byId.get(plotId);
      if (!el) return;

      const detectedNames = extractFreeParameters(exprLatex);
      const oldParams = Array.isArray(el.props.params)
        ? (el.props.params as Array<{
            name: string;
            min: number;
            max: number;
            step: number;
            value: number;
          }>)
        : [];
      const oldMap = new Map(oldParams.map((p) => [p.name, p]));
      const existingSlidersByName = new Map<string, CanvasElement>();
      for (const item of pageElements) {
        if (item.type === "Slider" && typeof item.props?.name === "string") {
          existingSlidersByName.set(item.props.name, item);
        }
      }

      const nextParams = detectedNames.map((name) => {
        const prev = oldMap.get(name);
        if (prev) return prev;
        const existingSlider = existingSlidersByName.get(name);
        if (existingSlider) {
          return {
            name,
            min: typeof existingSlider.props?.min === "number" ? existingSlider.props.min : -5,
            max: typeof existingSlider.props?.max === "number" ? existingSlider.props.max : 5,
            step: typeof existingSlider.props?.step === "number" ? existingSlider.props.step : 0.1,
            value: typeof existingSlider.props?.value === "number" ? existingSlider.props.value : 1,
          };
        }
        return { name, min: -5, max: 5, step: 0.1, value: 1 };
      });

      const axesId = typeof el.props.axes === "string" ? el.props.axes : "";
      const axesEl = axesId
        ? pageElements.find((e) => e.id === axesId)
        : pageElements.find((e) => e.type === "Axes2D");
      const axX = axesEl?.transform.x ?? el.transform.x ?? 0;
      const axY = axesEl?.transform.y ?? el.transform.y ?? 0;

      const newSlidersToCreate = nextParams.filter((p) => !existingSlidersByName.has(p.name));
      const existingSliderCount = existingSlidersByName.size;

      // Remove sliders that belonged to this plot's old params and are no longer used by any plot
      const nextParamSet = new Set(detectedNames);
      const removedNames = oldParams
        .map((p) => p.name)
        .filter((name) => !nextParamSet.has(name));
      const orphanSliderIds: string[] = [];
      if (removedNames.length > 0) {
        const otherUsedNames = new Set<string>();
        for (const item of pageElements) {
          if (item.id === plotId || item.type !== "Plot") continue;
          if (Array.isArray(item.props?.params)) {
            for (const p of item.props.params as Array<{ name?: string }>) {
              if (p?.name) otherUsedNames.add(p.name);
            }
          }
          if (typeof item.props?.exprLatex === "string") {
            for (const n of extractFreeParameters(item.props.exprLatex)) {
              otherUsedNames.add(n);
            }
          }
        }
        for (const rName of removedNames) {
          if (!otherUsedNames.has(rName)) {
            const sl = existingSlidersByName.get(rName);
            if (sl) orphanSliderIds.push(sl.id);
          }
        }
      }

      dispatcher.batch(() => {
        dispatcher.dispatch({
          type: "object.update",
          params: { id: plotId, props: { ...el.props, exprLatex, params: nextParams } },
        });
        newSlidersToCreate.forEach((p, idx) => {
          dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "Slider",
              transform: {
                x: axX - 4.8,
                y: axY + 4.2 - (existingSliderCount + idx) * 1.15,
                scale: 1,
                rotation: 0,
                z: 2,
              },
              props: {
                name: p.name,
                min: p.min,
                max: p.max,
                step: p.step,
                value: p.value,
              },
            },
          });
        });
        if (orphanSliderIds.length > 0) {
          dispatcher.deleteObjects(orphanSliderIds);
        }
      });
    },
    [byId, pageElements, dispatcher]
  );

  const handleUpdatePlotParam = useCallback(
    (plotId: string, name: string, value: number) => {
      const el = byId.get(plotId);
      if (!el) return;
      const list = Array.isArray(el.props.params)
        ? (el.props.params as Array<Record<string, unknown>>)
        : [];
      const nextParams = list.map((p) =>
        p.name === name ? { ...p, value } : p
      );
      dispatcher.dispatch({
        type: "object.update",
        params: { id: plotId, props: { ...el.props, params: nextParams } },
      });
    },
    [byId, dispatcher]
  );

  const handleUpdateElementProps = useCallback(
    (id: string, patch: Record<string, unknown>) => {
      const el = byId.get(id);
      if (!el) return;
      dispatcher.dispatch({
        type: "object.update",
        params: { id, props: { ...el.props, ...patch } },
      });
    },
    [byId, dispatcher]
  );

  const openPointRename = useCallback(
    (ids: string[]) => {
      const items = ids
        .map((id) => byId.get(id))
        .filter(
          (el): el is CanvasElement =>
            Boolean(el && (el.type === "Point" || el.type === "GeomPoint"))
        )
        .map((el) => {
          const nm = typeof el.props?.name === "string" ? el.props.name : "";
          return { id: el.id, originalName: nm, draftName: nm };
        });
      if (items.length === 0) return;
      setPointRenameSession({ items });
    },
    [byId]
  );

  const handleSubmitPointRename = useCallback(
    (items: Array<{ id: string; draftName: string }>) => {
      dispatcher.batch(() => {
        for (const item of items) {
          const el = byId.get(item.id);
          if (!el) continue;
          const nextName = item.draftName.trim();
          dispatcher.dispatch({
            type: "object.update",
            params: {
              id: el.id,
              props: {
                ...el.props,
                name: nextName,
                ...(nextName ? { hideName: false } : {}),
              },
            },
          });
        }
      });
      setPointRenameSession(null);
    },
    [byId, dispatcher]
  );

  const handleUpdateTableCells = useCallback(
    (id: string, cells: string[][]) => {
      const el = byId.get(id);
      if (!el) return;
      dispatcher.dispatch({
        type: "object.update",
        params: { id, props: { ...el.props, cells } },
      });
    },
    [byId, dispatcher]
  );

  const handleConvertCountingToTree = useCallback(
    (root: TreeNode, at: { x: number; y: number }) => {
      const res = dispatcher.dispatch({
        type: "object.create",
        params: {
          type: "TreeDiagram",
          transform: { x: at.x, y: at.y, scale: 1, rotation: 0, z: 0 },
          props: { root },
        },
      });
      if (res.created?.[0]) setSelectedIds([res.created[0]]);
    },
    [dispatcher]
  );

  const handleEditMathElement = useCallback((el: CanvasElement) => {
    setMathSession({
      elementId: el.id,
      worldPos: { x: el.transform.x, y: el.transform.y },
      initialLatex: typeof el.props?.latex === "string" ? el.props.latex : "",
    });
  }, []);

  const handleSolveMathLatex = useCallback((latex: string) => {
    const sol = solveEquationOrSystem(latex);
    setEquationSolution(sol);
    setEquationModalOpen(true);
  }, []);


  // --- Transform Handles & Element Pointer Handlers ---
  const handleHandlePointerDown = useCallback(
    (e: React.PointerEvent, handle: TransformHandle) => {
      // Allow 1-finger touch or stylus to drag the resize squares (TransformHandles)
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture errors
      }
      resizeStartRef.current = {
        handle,
        initHandlePos: { x: handle.x, y: handle.y },
        initialElements: JSON.parse(JSON.stringify(selectedElements)),
      };
      dispatcher.gesture(true);
    },
    [dispatcher, selectedElements]
  );

  // Build drag map for selected elements including geometric & Cartesian/function dependencies
  const buildDragTransformMap = useCallback(
    (elementsToDrag: CanvasElement[]) => {
      const map = new Map<string, { x: number; y: number }>();
      const addEl = (el: CanvasElement) => {
        if (!map.has(el.id)) {
          map.set(el.id, { x: el.transform.x, y: el.transform.y });
        }
      };

      for (const el of elementsToDrag) {
        addEl(el);

        // 1. Also move referenced free points when dragging a segment/circle/polygon
        const refIds: string[] = [];
        if (typeof el.props?.from === "string") refIds.push(el.props.from);
        if (typeof el.props?.to === "string") refIds.push(el.props.to);
        if (typeof el.props?.center === "string") refIds.push(el.props.center);
        if (Array.isArray(el.props?.vertices)) {
          for (const vid of el.props.vertices) {
            if (typeof vid === "string") refIds.push(vid);
          }
        }
        for (const rid of refIds) {
          const refEl = byId.get(rid);
          if (refEl) addEl(refEl);
        }

        // 2. LineDecor dependencies
        for (const other of pageElements) {
          if (other.type === "LineDecor" && other.props?.target === el.id) {
            addEl(other);
          }
        }
        if (el.type === "LineDecor" && typeof el.props?.target === "string") {
          const targetSeg = byId.get(el.props.target);
          if (targetSeg) {
            addEl(targetSeg);
            if (typeof targetSeg.props?.from === "string") {
              const pA = byId.get(targetSeg.props.from);
              if (pA) addEl(pA);
            }
            if (typeof targetSeg.props?.to === "string") {
              const pB = byId.get(targetSeg.props.to);
              if (pB) addEl(pB);
            }
          }
        }

        // 3. Cartesian Axes2D & Function/Graph dependencies
        // If dragging a function curve/plot/conic/tangent/area/slider linked to Axes2D, move the axes (and sibling plots/sliders) too!
        if (
          el.type === "Plot" ||
          el.type === "Conic" ||
          el.type === "Curve2D" ||
          el.type === "GraphTangent" ||
          el.type === "GraphArea" ||
          el.type === "Slider"
        ) {
          const linkedAxesId =
            typeof el.props?.axes === "string"
              ? el.props.axes
              : pageElements.find((cand) => cand.type === "Axes2D")?.id;
          if (linkedAxesId) {
            const axesEl = byId.get(linkedAxesId);
            if (axesEl) {
              addEl(axesEl);
              // Also add all items attached to this axes
              for (const other of pageElements) {
                if (
                  other.props?.axes === linkedAxesId ||
                  (other.props?.constraint as { kind?: string; axes?: string } | undefined)?.axes === linkedAxesId
                ) {
                  addEl(other);
                }
              }
            }
          }
        }

        // If dragging Axes2D or Axes3D, move all attached plots, curves, conics, tangents, areas, sliders, oxy-points
        if (el.type === "Axes2D" || el.type === "Axes3D") {
          for (const other of pageElements) {
            if (
              other.props?.axes === el.id ||
              (other.props?.constraint as { kind?: string; axes?: string } | undefined)?.axes === el.id
            ) {
              addEl(other);
            }
          }
        }

        // If point has constraint to axes (e.g. oxy or oxyz)
        const constraintAxes = (el.props?.constraint as { kind?: string; axes?: string } | undefined)?.axes;
        if (constraintAxes) {
          const axesEl = byId.get(constraintAxes);
          if (axesEl) {
            addEl(axesEl);
            for (const other of pageElements) {
              if (
                other.props?.axes === constraintAxes ||
                (other.props?.constraint as { kind?: string; axes?: string } | undefined)?.axes === constraintAxes
              ) {
                addEl(other);
              }
            }
          }
        }
      }

      return map;
    },
    [byId, pageElements]
  );

  const handleBoxPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === "touch") {
        activeTouchIdsRef.current.add(e.pointerId);
        if (penOnlyMode) {
          if (activeTouchIdsRef.current.size >= 2) {
            isMultiTouchGestureRef.current = true;
          }
          navPointerDown(e as unknown as React.PointerEvent<SVGSVGElement>);
          return;
        }
        const touchCount = navTrackTouchDown(e as unknown as React.PointerEvent<SVGSVGElement>);
        if (touchCount >= 2 || isMultiTouchGestureRef.current) {
          isMultiTouchGestureRef.current = true;
          abortSingleTouchForMultiTouchRef.current();
          e.stopPropagation();
          return;
        }
      }
      e.stopPropagation();
      const rect = containerRef.current?.getBoundingClientRect() ?? containerRectRef.current ?? undefined;
      if (rect) {
        containerRectRef.current = rect;
      }
      const worldPos = screenToWorld(
        e.clientX,
        e.clientY,
        viewport.tx,
        viewport.ty,
        viewport.scale,
        rect
      );
      const map = buildDragTransformMap(selectedElements);
      dragBoxStartRef.current = {
        startX: worldPos.x,
        startY: worldPos.y,
        initialTransforms: map,
      };
      dispatcher.gesture(true);
    },
    [dispatcher, containerRef, viewport, selectedElements, penOnlyMode, navPointerDown, navTrackTouchDown, buildDragTransformMap]
  );

  const lastLockedTapRef = useRef<{ id: string; time: number; x: number; y: number } | null>(null);

  const handleElementPointerDown = useCallback(
    (e: React.PointerEvent, elementId: string) => {
      if (e.pointerType === "touch") {
        activeTouchIdsRef.current.add(e.pointerId);
        if (penOnlyMode) {
          if (activeTouchIdsRef.current.size >= 2) {
            isMultiTouchGestureRef.current = true;
          }
          navPointerDown(e as unknown as React.PointerEvent<SVGSVGElement>);
          return;
        }
        const touchCount = navTrackTouchDown(e as unknown as React.PointerEvent<SVGSVGElement>);
        if (touchCount >= 2 || isMultiTouchGestureRef.current) {
          isMultiTouchGestureRef.current = true;
          abortSingleTouchForMultiTouchRef.current();
          e.stopPropagation();
          return;
        }
      }
      if (e.pointerType === "pen") {
        if (stylusMachineRef.current.isOverridden) {
          return;
        }
        const stylusSig = normalizeStylusEvent(e, "down");
        if (stylusSig && resolveStylusTarget(stylusSig, spenConfig).tool !== null) {
          return;
        }
      }
      if (activeTool === "erase") return;

      // Locked element: ignore single taps so writing/drawing passes through,
      // but double-tap/double-click in Select mode unlocks ONLY that specific element.
      const targetEl = byId.get(elementId);
      if (targetEl?.props?.locked || targetEl?.style?.locked) {
        if (
          activeTool === null ||
          activeTool === "select" ||
          activeTool === "select:marquee"
        ) {
          const now = Date.now();
          const prev = lastLockedTapRef.current;
          if (
            prev &&
            prev.id === elementId &&
            now - prev.time < 380 &&
            Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 24
          ) {
            lastLockedTapRef.current = null;
            e.stopPropagation();
            handleUnlockElement(elementId);
            return;
          }
          lastLockedTapRef.current = { id: elementId, time: now, x: e.clientX, y: e.clientY };
        }
        return;
      }

      if (
        activeTool === null ||
        activeTool === "select" ||
        activeTool === "select:marquee"
      ) {
        e.stopPropagation();
        let resolvedId = elementId;
        let nextSubSel: SolidSubSelection | null = null;
        const rect = containerRef.current?.getBoundingClientRect() ?? containerRectRef.current ?? undefined;
        if (rect) {
          containerRectRef.current = rect;
        }
        const worldPos = screenToWorld(
          e.clientX,
          e.clientY,
          viewport.tx,
          viewport.ty,
          viewport.scale,
          rect
        );

        if (!e.shiftKey) {
          const threshold = 14 / (viewport.scale || 45);
          let bestDist = Infinity;
          for (const el of pageElements) {
            if (el.style?.hidden) continue;
            if (el.type !== "Point" && el.type !== "GeomPoint") continue;
            const ptPos = hydratedPts.get(el.id) ?? {
              x: el.transform.x,
              y: el.transform.y,
            };
            const d = dist2D(worldPos, ptPos);
            if (d <= threshold && d < bestDist) {
              bestDist = d;
              resolvedId = el.id;
            }
          }
          const hitEl = byId.get(resolvedId);
          if (hitEl?.type === "Solid3D") {
            nextSubSel = resolveSolidSubSelectionAtPoint(
              hitEl,
              worldPos,
              solved3D,
              hydratedPts,
              byId,
              10 / (viewport.scale || 45)
            );
          }
        }

        let nextSelectedIds = selectedIds;
        if (e.shiftKey) {
          setSolidSubSel(null);
          nextSelectedIds = selectedIds.includes(resolvedId)
            ? selectedIds.filter((id) => id !== resolvedId)
            : [...selectedIds, resolvedId];
          setSelectedIds(nextSelectedIds);
        } else {
          setSolidSubSel(nextSubSel);
          if (selectedIds.length !== 1 || selectedIds[0] !== resolvedId) {
            nextSelectedIds = [resolvedId];
            setSelectedIds(nextSelectedIds);
          }
        }

        const clickedEl = byId.get(resolvedId);
        if (
          clickedEl &&
          (clickedEl.type === "Solid3D" || clickedEl.type === "Axes3D")
        ) {
          setOrbitActiveId(clickedEl.id);
        } else {
          setOrbitActiveId(null);
        }

        // Initialize drag immediately on element pointerdown so dragging starts smoothly
        const dragTargets: CanvasElement[] = [];
        for (const id of nextSelectedIds) {
          const target = byId.get(id);
          if (target) dragTargets.push(target);
        }
        if (dragTargets.length > 0) {
          const map = buildDragTransformMap(dragTargets);
          dragBoxStartRef.current = {
            startX: worldPos.x,
            startY: worldPos.y,
            initialTransforms: map,
          };
          dispatcher.gesture(true);
        }
      }
    },
    [
      activeTool,
      selectedIds,
      byId,
      containerRef,
      viewport.tx,
      viewport.ty,
      viewport.scale,
      pageElements,
      hydratedPts,
      solved3D,
      penOnlyMode,
      spenConfig,
      navPointerDown,
      navTrackTouchDown,
      buildDragTransformMap,
      handleUnlockElement,
      dispatcher,
    ]
  );

  const buildLiveStrokePathData = useCallback(() => {
    if (liveStrokeSnappedRef.current) {
      const previewPts = recognizedShapeToPreviewPoints(
        liveStrokeSnappedRef.current
      );
      if (previewPts.length >= 4) {
        return generateCatmullRomSpline(previewPts);
      }
    }
    const basePts = liveStrokePointsRef.current;
    const tip = liveStrokeTipRef.current;
    const pts = tip ? [...basePts, tip.x, tip.y] : basePts;
    if (pts.length < 2) return "";
    const nib = liveStrokeNibRef.current;
    if (nib === "fountain" || nib === "brush") {
      const baseW = liveStrokeStyleRef.current?.width ?? 2.2;
      const effW = nib === "brush" ? baseW * 1.9 : baseW;
      const pressures = tip
        ? [...liveStrokePressuresRef.current, tip.pressure]
        : liveStrokePressuresRef.current;
      return generateFilledInkPath(
        pts,
        pressures,
        viewport.scale || 45,
        effW,
        nib
      );
    }
    return generateCatmullRomSpline(pts);
  }, [viewport.scale]);

  useLayoutEffect(() => {
    if (!liveStroke || !liveStrokePathRef.current) return;
    const d = buildLiveStrokePathData();
    if (d) {
      liveStrokePathRef.current.setAttribute("d", d);
    }
  }, [liveStroke, buildLiveStrokePathData]);

  // Anti-stuck Stylus safety guard: reset override if window loses focus or tab becomes hidden
  useEffect(() => {
    if (typeof window === "undefined") return;
    const resetStylusOverride = () => {
      if (
        spenConfig.behavior !== "hold" &&
        stylusMachineRef.current.currentReason !== "hardware-eraser"
      ) {
        return;
      }
      const restore = stylusMachineRef.current.forceReset();
      if (restore !== null) {
        navStopPan();
        setActiveTool(restore);
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) resetStylusOverride();
    };
    window.addEventListener("blur", resetStylusOverride);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", resetStylusOverride);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [navStopPan, spenConfig.behavior]);

  // Suppress default browser / WebView2 context menu ("Back / Refresh / Save as / Print")
  // across all whiteboard UI chrome, while keeping native Copy/Paste inside text inputs.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleGlobalContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        typeof target.closest === "function" &&
        target.closest(
          'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="button"]):not([type="submit"]), textarea, math-field, [contenteditable="true"]'
        )
      ) {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener("contextmenu", handleGlobalContextMenu, { capture: true });
    return () => {
      window.removeEventListener("contextmenu", handleGlobalContextMenu, { capture: true });
    };
  }, []);

  const finishActiveMarquee = useCallback(() => {
    if (!marqueeRectRef.current) return;
    const m = marqueeRectRef.current;
    const dragDist = Math.hypot(
      (m.x - m.sx) * (viewport.scale || 45),
      (m.y - m.sy) * (viewport.scale || 45)
    );
    if (dragDist > 4) {
      setSelectedIds(testMarqueeIntersection(m, pageElements));
    } else {
      setSelectedIds([]);
    }
    marqueeRectRef.current = null;
    setMarqueeRect(null);
  }, [viewport.scale, pageElements]);

  const cancelLiveInkStroke = useCallback(() => {
    if (dwellTimerRef.current) {
      clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
    liveStrokeSnappedRef.current = null;
    if (liveStrokeRafRef.current) {
      cancelAnimationFrame(liveStrokeRafRef.current);
      liveStrokeRafRef.current = null;
    }
    const hadStroke = Boolean(liveStrokeStyleRef.current || liveStrokePointsRef.current.length > 0);
    if (hadStroke) {
      dispatcher.gesture(false);
    }
    liveStrokePointsRef.current = [];
    liveStrokePressuresRef.current = [];
    liveStrokeTipRef.current = null;
    liveStrokeStyleRef.current = undefined;
    liveStrokeNibRef.current = undefined;
    activeDrawPointerIdRef.current = null;
    liveStrokeStartTimeRef.current = 0;
    liveStrokeOriginClientRef.current = null;
    liveStrokeMaxTravelPxRef.current = 0;
    containerRectRef.current = null;
    setLiveStroke(null);
  }, [dispatcher]);

  const startInkStrokeAt = useCallback(
    (
      penTool: WhiteboardTool,
      worldPos: Point2D,
      timeStamp: number,
      pressure: number,
      rect: DOMRect | undefined,
      clientX: number,
      clientY: number,
      pointerId?: number
    ) => {
      if (typeof pointerId === "number") {
        activeDrawPointerIdRef.current = pointerId;
      }
      liveStrokeStartTimeRef.current = performance.now();
      liveStrokeOriginClientRef.current = { x: clientX, y: clientY };
      liveStrokeMaxTravelPxRef.current = 0;
      if (penTool === "ink:laser") {
        setLiveLaserScreenPos({
          x: clientX - (rect?.left ?? 0),
          y: clientY - (rect?.top ?? 0),
        });
        if (laserConfig.mode === "dot") {
          setIsLaserPressed(true);
          return;
        }
      }
      dispatcher.gesture(true);
      const nib = resolvePenNib(penTool) ?? undefined;
      const smooth = nib === "fountain" || nib === "brush";
      filterXRef.current.reset();
      filterYRef.current.reset();
      const x = smooth ? filterXRef.current.filter(worldPos.x, timeStamp) : worldPos.x;
      const y = smooth ? filterYRef.current.filter(worldPos.y, timeStamp) : worldPos.y;
      const effectiveStyle: Style =
        nib === "laser"
          ? { stroke: laserConfig.color || "#ef4444", width: laserConfig.trailWidth || 4.5 }
          : nib === "highlighter" &&
            (!currentStyle.stroke || currentStyle.stroke.toLowerCase() === "#111827")
          ? { ...currentStyle, stroke: "#facc15" }
          : nib === "dashed"
          ? { ...currentStyle, dash: true }
          : currentStyle;
      const p = pressure || 0.5;
      liveStrokePointsRef.current = [x, y];
      liveStrokePressuresRef.current = [p];
      liveStrokeTipRef.current = null;
      liveStrokeStyleRef.current = effectiveStyle;
      liveStrokeNibRef.current = nib;
      liveStrokeSnappedRef.current = null;
      if (dwellTimerRef.current) {
        clearTimeout(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
      setLastInkSnap(null);
      setLiveStroke({
        points: [x, y],
        pressures: [p],
        nib,
        style: effectiveStyle,
      });
    },
    [dispatcher, currentStyle, laserConfig]
  );

  const commitLiveInkStroke = useCallback(() => {
    const activeLive =
      liveStroke ??
      (liveStrokeStyleRef.current
        ? {
            points: liveStrokePointsRef.current,
            pressures: liveStrokePressuresRef.current,
            nib: liveStrokeNibRef.current,
            style: liveStrokeStyleRef.current,
          }
        : null);
    if (!activeLive) return false;

    const pts = liveStrokePointsRef.current;
    const pressures = liveStrokePressuresRef.current;
    if (pts.length === 2 && liveStrokeTipRef.current) {
      pts.push(liveStrokeTipRef.current.x, liveStrokeTipRef.current.y);
      pressures.push(liveStrokeTipRef.current.pressure);
      liveStrokeTipRef.current = null;
    }
    if (pts.length >= 4) {
      if (activeLive.nib === "laser") {
        const strokeId = newElId("laser");
        laserLayerRef.current?.addStroke({
          id: strokeId,
          points: [...pts],
          createdAt: performance.now(),
          color: laserConfig.color,
          width: laserConfig.trailWidth,
        });
      } else if (
        inkToShape &&
        (activeLive.nib === undefined || activeLive.nib === "pencil")
      ) {
        // Chỉ tự nắn thành hình khi người dùng viết xong và giữ yên đầu bút đủ 340ms (tránh viết chữ bình thường bị tự biến thành hình)
        const recognized = liveStrokeSnappedRef.current;
        const targetPage = isA4Format ? (activeDrawPageRef.current || currentPage) : currentPage;
        const showSnapPill = (
          elementId: string,
          shapeType: RecognizedShape["type"],
          extra?: { center?: Point2D; rx?: number; ry?: number; rotation?: number }
        ) => {
          if (lastInkSnapTimerRef.current) clearTimeout(lastInkSnapTimerRef.current);
          setLastInkSnap({
            elementId,
            shapeType,
            rawPoints: [...pts],
            rawPressures: [...pressures],
            nib: activeLive.nib,
            style: { ...activeLive.style },
            page: targetPage,
            ...extra,
          });
          lastInkSnapTimerRef.current = setTimeout(() => {
            setLastInkSnap(null);
            lastInkSnapTimerRef.current = null;
          }, 5500);
        };
        if (recognized) {
          if (recognized.type === "circle") {
            const circId = newElId("circ");
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: circId,
                type: "GeomCircle",
                page: targetPage,
                style: {
                  stroke: activeLive.style.stroke ?? "#0891b2",
                  width: activeLive.style.width ?? 2,
                  dash: activeLive.style.dash ?? false,
                },
                props: {
                  center: `${circId}_c`,
                  centerPt: recognized.center,
                  radius: { kind: "value", v: recognized.radius },
                },
              },
            });
            showSnapPill(circId, "circle", {
              center: recognized.center,
              rx: recognized.radius,
              ry: recognized.radius,
              rotation: 0,
            });
          } else if (recognized.type === "ellipse") {
            const ellId = newElId("circ");
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: ellId,
                type: "GeomCircle",
                page: targetPage,
                style: {
                  stroke: activeLive.style.stroke ?? "#0891b2",
                  width: activeLive.style.width ?? 2,
                  dash: activeLive.style.dash ?? false,
                },
                props: {
                  center: `${ellId}_c`,
                  centerPt: recognized.center,
                  radius: { kind: "value", v: Number(((recognized.rx + recognized.ry) / 2).toFixed(3)) },
                  rx: Number(recognized.rx.toFixed(3)),
                  ry: Number(recognized.ry.toFixed(3)),
                  rotation: Number(recognized.rotation.toFixed(4)),
                },
              },
            });
            showSnapPill(ellId, "ellipse", {
              center: recognized.center,
              rx: recognized.rx,
              ry: recognized.ry,
              rotation: recognized.rotation,
            });
          } else if (recognized.type === "segment") {
            const segId = newElId("seg");
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: segId,
                type: "GeomSegment",
                page: targetPage,
                style: {
                  stroke: activeLive.style.stroke ?? "#334155",
                  width: activeLive.style.width ?? 2,
                  dash: activeLive.style.dash ?? false,
                },
                props: {
                  from: `${segId}_a`,
                  to: `${segId}_b`,
                  fromPt: recognized.start,
                  toPt: recognized.end,
                },
              },
            });
            showSnapPill(segId, "segment");
          } else if (recognized.type === "arrow") {
            const vecId = newElId("vec");
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: vecId,
                type: "GeomVector",
                page: targetPage,
                style: {
                  stroke: activeLive.style.stroke ?? "#334155",
                  width: activeLive.style.width ?? 2,
                  dash: activeLive.style.dash ?? false,
                },
                props: {
                  from: `${vecId}_a`,
                  to: `${vecId}_b`,
                  fromPt: recognized.start,
                  toPt: recognized.end,
                },
              },
            });
            showSnapPill(vecId, "arrow");
          } else if (recognized.type === "triangle" || recognized.type === "rectangle") {
            const polyId = newElId("poly");
            const verts = recognized.vertices;
            const embedded: EmbeddedVertex[] = verts.map((pt, i) => ({
              id: `${polyId}_v${i}`,
              name: "",
              x: pt.x,
              y: pt.y,
            }));
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: polyId,
                type: "GeomPolygon",
                page: targetPage,
                style: {
                  stroke: activeLive.style.stroke ?? "#334155",
                  fill: "none",
                  width: activeLive.style.width ?? 2,
                  dash: activeLive.style.dash ?? false,
                },
                props: {
                  vertices: embedded.map((v) => v.id),
                  points: embedded,
                  bareShape: true,
                },
              },
            });
            showSnapPill(polyId, recognized.type);
          }
        } else {
          dispatcher.dispatch({
            type: "ink.stroke",
            params: {
              points: pts,
              pressures,
              nib: activeLive.nib,
              style: activeLive.style,
              page: targetPage,
            },
          });
        }
      } else {
        dispatcher.dispatch({
          type: "ink.stroke",
          params: {
            points: pts,
            pressures,
            nib: activeLive.nib,
            style: activeLive.style,
            page: isA4Format ? (activeDrawPageRef.current || currentPage) : currentPage,
          },
        });
      }
    }
    if (dwellTimerRef.current) {
      clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
    liveStrokeSnappedRef.current = null;
    if (liveStrokeRafRef.current) {
      cancelAnimationFrame(liveStrokeRafRef.current);
      liveStrokeRafRef.current = null;
    }
    dispatcher.gesture(false);
    liveStrokePointsRef.current = [];
    liveStrokePressuresRef.current = [];
    liveStrokeTipRef.current = null;
    liveStrokeStyleRef.current = undefined;
    liveStrokeNibRef.current = undefined;
    activeDrawPointerIdRef.current = null;
    liveStrokeStartTimeRef.current = 0;
    liveStrokeOriginClientRef.current = null;
    liveStrokeMaxTravelPxRef.current = 0;
    containerRectRef.current = null;
    setLiveStroke(null);
    return true;
  }, [liveStroke, laserConfig, inkToShape, isA4Format, currentPage, dispatcher]);

  const abortSingleTouchForMultiTouch = useCallback(() => {
    if (liveStrokeStyleRef.current || liveStrokePointsRef.current.length > 0 || liveStroke) {
      const elapsed = performance.now() - liveStrokeStartTimeRef.current;
      if (elapsed < 220 || liveStrokeMaxTravelPxRef.current < 24) {
        cancelLiveInkStroke();
      } else {
        commitLiveInkStroke();
      }
    }
    if (marqueeRectRef.current) {
      marqueeRectRef.current = null;
      setMarqueeRect(null);
    }
    if (draftTwoPtRef.current) {
      draftTwoPtRef.current = null;
      setDraftPreviewLine(null);
    }
    let endedGesture = false;
    if (labelDragRef.current) {
      labelDragRef.current = null;
      endedGesture = true;
    }
    if (axesResizeRef.current) {
      axesResizeRef.current = null;
      endedGesture = true;
    }
    if (resizeStartRef.current) {
      resizeStartRef.current = null;
      endedGesture = true;
    }
    if (dragBoxStartRef.current) {
      dragBoxStartRef.current = null;
      endedGesture = true;
    }
    if (endedGesture) {
      dispatcher.gesture(false);
    }
    lastEraserWorldRef.current = null;
    eraserDidEraseRef.current = false;
    activeDrawPointerIdRef.current = null;
    setIsLaserPressed(false);
  }, [liveStroke, cancelLiveInkStroke, commitLiveInkStroke, dispatcher]);

  useEffect(() => {
    abortSingleTouchForMultiTouchRef.current = abortSingleTouchForMultiTouch;
  }, [abortSingleTouchForMultiTouch]);

  // Clean up touch arbitration refs if window loses focus or touch ends outside canvas
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onWindowBlur = () => {
      activeTouchIdsRef.current.clear();
      isMultiTouchGestureRef.current = false;
      activeDrawPointerIdRef.current = null;
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      activeTouchIdsRef.current.delete(e.pointerId);
      if (activeTouchIdsRef.current.size === 0) {
        isMultiTouchGestureRef.current = false;
      }
      if (activeDrawPointerIdRef.current === e.pointerId) {
        activeDrawPointerIdRef.current = null;
      }
    };
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    return () => {
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
    };
  }, []);

  // --- Root Canvas Pointer Down ---
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (e.pointerType === "touch") {
        activeTouchIdsRef.current.add(e.pointerId);
        // If Pen-Only mode is enabled: touches from fingers are routed to panning & navigation
        if (penOnlyMode) {
          if (activeTouchIdsRef.current.size >= 2) {
            isMultiTouchGestureRef.current = true;
          }
          navPointerDown(e);
          return;
        }
        const touchCount = navTrackTouchDown(e);
        if (touchCount >= 2 || isMultiTouchGestureRef.current) {
          isMultiTouchGestureRef.current = true;
          abortSingleTouchForMultiTouch();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic / unsupported pointer capture errors
          }
          return;
        }
      }

      // Universal Stylus Adapter: hardware eraser tail, primary/secondary barrel button normalization
      let currentActiveTool = activeTool;
      if (e.pointerType === "pen") {
        penTipContactDownRef.current = true;
        const stylusTr = stylusMachineRef.current.processEvent(
          e,
          "down",
          activeTool,
          spenConfig,
          undefined,
          true
        );
        currentActiveTool = stylusTr.effectiveTool;
        stylusUsedEraserThisGestureRef.current =
          stylusMachineRef.current.isOverridden && currentActiveTool === "erase";
        if (stylusTr.nextActiveTool !== null) {
          setActiveTool(stylusTr.nextActiveTool);
        }
      } else {
        stylusUsedEraserThisGestureRef.current = false;
      }

      const rect = containerRef.current?.getBoundingClientRect() ?? containerRectRef.current ?? undefined;
      if (rect) {
        containerRectRef.current = rect;
      }
      const worldPos = screenToWorld(
        e.clientX,
        e.clientY,
        viewport.tx,
        viewport.ty,
        viewport.scale,
        rect
      );

      const isMiddleClick = e.pointerType !== "pen" && e.button === 1;
      const isPan = isSpacePressed || isMiddleClick || currentActiveTool === "pan";
      if (isPan) {
        navPointerDown(e, currentActiveTool === "pan");
        return;
      }

      // Select / Marquee
      if (
        currentActiveTool === null ||
        currentActiveTool === "select" ||
        currentActiveTool === "select:marquee"
      ) {
        setSelectedIds([]);
        setOrbitActiveId(null);
        const m = {
          sx: worldPos.x,
          sy: worldPos.y,
          x: worldPos.x,
          y: worldPos.y,
        };
        marqueeRectRef.current = m;
        setMarqueeRect(m);
        return;
      }

      // In continuous A4 mode: strictly only allow writing / drawing inside one of the paper sheets!
      if (isA4Format) {
        if (a4Opt) {
          const targetPage = getA4PageAtPoint(
            worldPos,
            pageCount,
            a4Opt.widthWorld,
            a4Opt.heightWorld,
            0.8
          );
          if (!targetPage) {
            // Cannot start writing, drawing, or placing objects outside the A4 paper sheets
            return;
          }
          activeDrawPageRef.current = targetPage;
        }
      } else {
        activeDrawPageRef.current = currentPage;
      }

      // Contact Eraser
      if (currentActiveTool === "erase") {
        activeDrawPointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore synthetic / unsupported pointer capture errors
        }
        lastEraserWorldRef.current = worldPos;
        checkEraserCollision(worldPos, pageElements, viewport.scale, (id) => {
          eraserDidEraseRef.current = true;
          dispatcher.deleteObjects([id]);
        });
        return;
      }

      // Formula Tool (`formula` / `text.write`)
      if (currentActiveTool === "formula" || currentActiveTool === "text.write") {
        e.stopPropagation();
        setMathSession({
          worldPos,
          initialLatex: "",
        });
        return;
      }

      // Point Tool (`point` / `geometry.point`)
      if (currentActiveTool === "point" || currentActiveTool === "geometry.point") {
        // If clicking directly on an existing vertex or point, select it instead of creating a duplicate overlapping point
        const nearPt = findNearestPoint(worldPos, 14);
        if (nearPt) {
          if (autoSwitchTarget === "select") {
            if (nearPt.id && byId.has(nearPt.id)) {
              setSelectedIds([nearPt.id]);
            } else if (nearPt.polygonId && byId.has(nearPt.polygonId)) {
              setSelectedIds([nearPt.polygonId]);
            }
          }
          resetToolAfterCreation();
          return;
        }

        const snapped = snapPointAtCursor(worldPos, 16);
        const preferredPool =
          snapped.constraint.kind !== "free"
            ? ["M", "N", "P", "Q", "K", "H", "E", "F", "I", "J"]
            : [];
        const name = getNextPointName(pageElements, preferredPool);
        dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "GeomPoint",
            transform: {
              x: snapped.point.x,
              y: snapped.point.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            style: { stroke: currentStyle.stroke ?? "#2563eb", width: 2 },
            props: { name, constraint: snapped.constraint },
          },
        });
        return;
      }

      // Segment / Dashed / Line / Ray / Vector / Circle (drag or 2-click)
      if (
        (typeof currentActiveTool === "string" &&
          SEGMENT_LIKE_TOOLS.has(currentActiveTool)) ||
        currentActiveTool === "circle"
      ) {
        if (draftTwoPtRef.current && !draftTwoPtRef.current.dragging) {
          const endRes = resolveTwoPointEnd(
            draftTwoPtRef.current.start,
            worldPos,
            currentActiveTool,
            e.altKey
          );
          commitTwoPointShape(
            currentActiveTool,
            draftTwoPtRef.current.start,
            endRes.point,
            draftTwoPtRef.current.startId,
            endRes.snapId
          );
          draftTwoPtRef.current = null;
          setDraftPreviewLine(null);
          return;
        }
        const snap = findNearestPoint(worldPos, 24);
        const startPt = snap?.pos ?? worldPos;
        draftTwoPtRef.current = {
          tool: currentActiveTool,
          start: startPt,
          startId: snap?.id,
          dragging: true,
        };
        setDraftPreviewLine({ from: startPt, to: startPt, kind: currentActiveTool });
        return;
      }

      // Arbitrary Polygon (`polygon`)
      if (currentActiveTool === "polygon") {
        const snap = findNearestPoint(worldPos, 22);
        const clickPt = snap?.pos ?? worldPos;
        if (draftPolygonPts.length >= 3) {
          const first = draftPolygonPts[0];
          if (dist2D(clickPt, first) <= 22 / (viewport.scale || 45)) {
            commitDraftPolygon();
            return;
          }
        }
        setDraftPolygonPts((prev) => [...prev, clickPt]);
        return;
      }

      // Special Triangles
      if (typeof currentActiveTool === "string" && TRIANGLE_TOOL_KINDS[currentActiveTool]) {
        const triEl = createSpecialTrianglePreset(
          TRIANGLE_TOOL_KINDS[currentActiveTool],
          worldPos,
          pageElements,
          {
            style: currentStyle,
            page: currentPage,
            marksEnabled: getConstructMarksEnabled(),
          }
        );
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            id: triEl.id,
            type: triEl.type,
            transform: triEl.transform,
            style: triEl.style,
            props: triEl.props,
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Special Quadrilaterals
      if (typeof currentActiveTool === "string" && QUAD_TOOL_KINDS[currentActiveTool]) {
        const quadEl = createSpecialQuadPreset(
          QUAD_TOOL_KINDS[currentActiveTool],
          worldPos,
          pageElements,
          {
            style: currentStyle,
            page: currentPage,
            marksEnabled: getConstructMarksEnabled(),
          }
        );
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            id: quadEl.id,
            type: quadEl.type,
            transform: quadEl.transform,
            style: quadEl.style,
            props: quadEl.props,
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Flood Fill (`Tô màu`)
      if (
        currentActiveTool === "floodFill" ||
        (typeof currentActiveTool === "string" && currentActiveTool.startsWith("fill:"))
      ) {
        const activeFill =
          typeof currentActiveTool === "string" && currentActiveTool.startsWith("fill:")
            ? currentActiveTool.slice(5)
            : fillColor;
        const fillStyleValue =
          activeFill === "none" ? "transparent" : activeFill;

        // 1. Check 3D solid faces
        for (const el of pageElements) {
          if (el.type !== "Solid3D") continue;
          const ptIds = Array.isArray(el.props.points)
            ? (el.props.points as string[])
            : [];
          const kind = (el.props.kind ?? "pyramid") as Solid3DKind;
          const pts2d = ptIds
            .map((id) => hydratedPts.get(id))
            .filter((p): p is Point2D => Boolean(p));
          const lift =
            pts2d.length === ptIds.length ? liftSolidTo3D(kind, pts2d) : null;
          if (lift) {
            const hitFace = lift.faces.find((face) => {
              const poly = face.map((idx) => pts2d[idx]).filter(Boolean);
              return poly.length >= 3 && pointInPolygon2D(poly, worldPos);
            });
            if (hitFace) {
              const key = hitFace
                .map((idx) => ptIds[idx] ?? String(idx))
                .join("|");
              const nextFaceFill = {
                ...((el.props.faceFill as Record<string, string>) ?? {}),
                [key]: fillStyleValue,
              };
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: el.id,
                  props: { ...el.props, faceFill: nextFaceFill },
                },
              });
              return;
            }
          }
        }

        // 2. Planar flood fill cycle
        const region = findFloodFillRegion(
          pageElements,
          hydratedPts,
          worldPos,
          0.15,
          solved3D.p3
        );
        if (region) {
          dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "FillRegion",
              style: {
                fill: fillStyleValue,
                opacity: activeFill === "none" ? 0 : 0.35,
              },
              props: {
                bounds: region.bounds,
                cycle: region.cycle,
                seed: [worldPos.x, worldPos.y],
                gap: 0.15,
              },
            },
          });
          return;
        }

        // 3. Fallback: direct polygon interior fill
        for (const el of pageElements) {
          if (el.type !== "GeomPolygon") continue;
          const coords: Point2D[] = Array.isArray(el.props.points)
            ? (el.props.points as EmbeddedVertex[]).map((v) => ({
                x: v.x + el.transform.x,
                y: v.y + el.transform.y,
              }))
            : [];
          if (coords.length >= 3 && pointInPolygon2D(coords, worldPos)) {
            dispatcher.dispatch({
              type: "style.set",
              params: {
                id: el.id,
                style: { fill: fillStyleValue, opacity: 0.35 },
              },
            });
            return;
          }
        }
        return;
      }

      // 3D Solids
      if (typeof currentActiveTool === "string" && SOLID_TOOL_SPECS[currentActiveTool]) {
        const spec = SOLID_TOOL_SPECS[currentActiveTool];
        const solidEl = createSolid3DElement(
          spec.kind,
          worldPos,
          pageElements,
          { sides: spec.sides, page: currentPage }
        );
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            id: solidEl.id,
            type: solidEl.type,
            transform: solidEl.transform,
            style: solidEl.style,
            props: solidEl.props,
          },
        });
        const newId = res.created?.[0];
        if (autoSwitchTarget === "select" && newId) {
          setSelectedIds([newId]);
          setOrbitActiveId(newId);
        }
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Oxyz 3D Coordinate Axes
      if (currentActiveTool === "p3:axes") {
        const axesEl = createOxyzElement(worldPos, { page: currentPage });
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            id: axesEl.id,
            type: axesEl.type,
            transform: axesEl.transform,
            style: axesEl.style,
            props: axesEl.props,
          },
        });
        const newId = res.created?.[0];
        if (autoSwitchTarget === "select" && newId) {
          setSelectedIds([newId]);
          setOrbitActiveId(newId);
        }
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // 2D Oxy Axes
      if (currentActiveTool === "p3:oxy") {
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Axes2D",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            style: { stroke: "#475569", width: 1.5 },
            props: { size: 5, grid: true, ticks: "int", legend: true },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Variation Table / Sign Table / Empty VarTable
      if (
        currentActiveTool === "bang-bien-thien" ||
        currentActiveTool === "bang-xet-dau" ||
        currentActiveTool === "bang-trong"
      ) {
        const tableData =
          currentActiveTool === "bang-bien-thien"
            ? buildVarTableFromExpr("x^3 - 3x + 1")
            : currentActiveTool === "bang-xet-dau"
              ? buildSignTableFromExpr("x^2 - 4")
              : {
                  xs: ["-\\infty", "x_1", "x_2", "+\\infty"],
                  rows: [
                    { kind: "sign", label: "y'", cells: ["", "", "0", "", "0", "", ""] },
                    {
                      kind: "variation",
                      label: "y",
                      cells: [
                        { v: [{ latex: "", level: "bottom" }] },
                        { v: [{ latex: "", level: "top" }] },
                        { v: [{ latex: "", level: "bottom" }] },
                        { v: [{ latex: "", level: "top" }] },
                      ],
                    },
                  ],
                };
        const propsObj =
          "error" in tableData
            ? { xs: ["-\\infty", "0", "+\\infty"], rows: [] }
            : { ...tableData };
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "VarTable",
            transform: {
              x: worldPos.x - 3,
              y: worldPos.y + 1.8,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: propsObj,
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Trigonometric Circle
      if (currentActiveTool === "trig-circle") {
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "TrigCircle",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: {
              angle: Math.PI / 6,
              unit: "rad",
              show: { sin: true, cos: true, tan: true, cot: true, special: true },
            },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Combinatorics / Probability / Venn / Network
      if (
        currentActiveTool === "count-perm" ||
        currentActiveTool === "count-arr" ||
        currentActiveTool === "count-comb"
      ) {
        const kind =
          currentActiveTool === "count-perm"
            ? "perm"
            : currentActiveTool === "count-arr"
              ? "arr"
              : "comb";
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Counting",
            transform: {
              x: worldPos.x - 3,
              y: worldPos.y + 1.5,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: { kind, items: ["A", "B", "C", "D"], k: 2 },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      if (currentActiveTool === "tree") {
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "TreeDiagram",
            transform: {
              x: worldPos.x - 3,
              y: worldPos.y + 1.5,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: {
              root: {
                label: "Ω",
                children: [
                  {
                    label: "A",
                    p: "0,6",
                    children: [
                      { label: "B", p: "0,7" },
                      { label: "B̄", p: "0,3" },
                    ],
                  },
                  {
                    label: "Ā",
                    p: "0,4",
                    children: [
                      { label: "B", p: "0,2" },
                      { label: "B̄", p: "0,8" },
                    ],
                  },
                ],
              },
            },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      if (currentActiveTool === "venn") {
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Venn",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: { labels: ["A", "B"], universe: "U", shade: [] },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      if (currentActiveTool === "network") {
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Network",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: {
              nodes: [
                { id: "1", label: "A", x: -1.8, y: 1.2 },
                { id: "2", label: "B", x: 1.8, y: 1.2 },
                { id: "3", label: "C", x: 1.8, y: -1.2 },
                { id: "4", label: "D", x: -1.8, y: -1.2 },
              ],
              edges: [
                { a: "1", b: "2" },
                { a: "2", b: "3" },
                { a: "3", b: "4" },
                { a: "4", b: "1" },
                { a: "1", b: "3" },
              ],
            },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // Table Tool (`table:RxC`)
      if (typeof currentActiveTool === "string" && currentActiveTool.startsWith("table:")) {
        const [rStr, cStr] = currentActiveTool.slice(6).split("x");
        const rows = Math.max(1, Math.min(8, Number(rStr) || 3));
        const cols = Math.max(1, Math.min(8, Number(cStr) || 3));
        const cells = Array.from({ length: rows }, () =>
          Array.from({ length: cols }, () => "")
        );
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "Table",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: { cells },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        return;
      }

      // Real-World Object Placement (`realworld:<iconId>`)
      if (
        typeof currentActiveTool === "string" &&
        currentActiveTool.startsWith("realworld:")
      ) {
        const iconId = currentActiveTool.slice(10);
        const res = dispatcher.dispatch({
          type: "object.create",
          params: {
            type: "RealObject",
            transform: {
              x: worldPos.x,
              y: worldPos.y,
              scale: 1,
              rotation: 0,
              z: 0,
            },
            props: { icon: iconId, from: "", to: "", width: 1 },
          },
        });
        if (autoSwitchTarget === "select" && res.created?.[0]) setSelectedIds([res.created[0]]);
        resetToolAfterCreation();
        setStatusHint(null);
        return;
      }

      // 2D & 3D Constructions
      if (typeof currentActiveTool === "string") {
        if (handleConstructionClick(currentActiveTool, worldPos)) {
          return;
        }
      }

      // Ink / Multi-nib Pens
      if (isPenTool(currentActiveTool)) {
        if (e.pointerType === "touch") {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic / unsupported pointer capture errors
          }
        }
        startInkStrokeAt(
          currentActiveTool,
          worldPos,
          e.nativeEvent.timeStamp || performance.now(),
          e.pressure || 0.5,
          rect,
          e.clientX,
          e.clientY,
          e.pointerId
        );
      }
    },
    [
      containerRef,
      viewport,
      isSpacePressed,
      activeTool,
      navPointerDown,
      navTrackTouchDown,
      abortSingleTouchForMultiTouch,
      pageElements,
      dispatcher,
      hydratedPts,
      currentStyle,
      findNearestPoint,
      resolveTwoPointEnd,
      snapPointAtCursor,
      commitTwoPointShape,
      commitDraftPolygon,
      draftPolygonPts,
      currentPage,
      fillColor,
      solved3D.p3,
      handleConstructionClick,
      penOnlyMode,
      isA4Format,
      a4Opt,
      byId,
      pageCount,
      autoSwitchTarget,
      resetToolAfterCreation,
      spenConfig,
      startInkStrokeAt,
    ]
  );

  // --- Root Canvas Pointer Move ---
  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (
        e.pointerType === "touch" &&
        (isMultiTouchGestureRef.current || activeTouchIdsRef.current.size >= 2)
      ) {
        navPointerMove(e);
        return;
      }

      const rect = containerRectRef.current || containerRef.current?.getBoundingClientRect();
      if (!containerRectRef.current && rect) {
        containerRectRef.current = rect;
      }
      const worldPos = screenToWorld(
        e.clientX,
        e.clientY,
        viewport.tx,
        viewport.ty,
        viewport.scale,
        rect
      );

      // Universal Stylus Adapter mid-stroke / hover transition handling
      let currentActiveTool = activeTool;
      if (e.pointerType === "pen") {
        const stylusTr = stylusMachineRef.current.processEvent(
          e,
          "move",
          activeTool,
          spenConfig,
          undefined,
          penTipContactDownRef.current
        );
        currentActiveTool = stylusTr.effectiveTool;
        if (
          penTipContactDownRef.current &&
          ((stylusMachineRef.current.isOverridden && currentActiveTool === "erase") ||
            stylusTr.exitedTemporary)
        ) {
          stylusUsedEraserThisGestureRef.current = true;
        }
        if (stylusTr.nextActiveTool !== null) {
          setActiveTool(stylusTr.nextActiveTool);
        }
        if (stylusTr.enteredTemporary || stylusTr.exitedTemporary) {
          if (liveStrokeStyleRef.current || liveStroke) {
            if (
        activeDrawPointerIdRef.current === null ||
        e.pointerId === activeDrawPointerIdRef.current
      ) {
        commitLiveInkStroke();
        activeDrawPointerIdRef.current = null;
      }
          }
          if (marqueeRectRef.current) {
            finishActiveMarquee();
          }
          if (stylusTr.exitedTemporary) {
            lastEraserWorldRef.current = null;
          }
          navStopPan();

          if (penTipContactDownRef.current || isStylusTipInContact(e)) {
            if (currentActiveTool === "pan") {
              navPointerDown(e, true);
              return;
            }
            if (currentActiveTool === "select" || currentActiveTool === "select:marquee") {
              const m = { sx: worldPos.x, sy: worldPos.y, x: worldPos.x, y: worldPos.y };
              marqueeRectRef.current = m;
              setMarqueeRect(m);
              return;
            }
            if (currentActiveTool === "erase") {
              lastEraserWorldRef.current = worldPos;
              checkEraserCollision(worldPos, pageElements, viewport.scale, (id) => {
                eraserDidEraseRef.current = true;
                dispatcher.deleteObjects([id]);
              });
              return;
            }
            if (isPenTool(currentActiveTool)) {
              startInkStrokeAt(
                currentActiveTool,
                worldPos,
                e.nativeEvent.timeStamp || performance.now(),
                e.pressure || 0.5,
                rect,
                e.clientX,
                e.clientY,
                e.pointerId
              );
              return;
            }
          }
        }
      }

      navPointerMove(e);

      // Track laser screen position when active
      if (currentActiveTool === "ink:laser") {
        setLiveLaserScreenPos({
          x: e.clientX - (rect?.left ?? 0),
          y: e.clientY - (rect?.top ?? 0),
        });
        if (laserConfig.mode === "dot") {
          return;
        }
      } else if (liveLaserScreenPos !== null) {
        setLiveLaserScreenPos(null);
      }

      // 0. Label Drag (Point name offset)
      if (labelDragRef.current) {
        const { id, startWorld, initDx, initDy, element } = labelDragRef.current;
        const dx = Number((initDx + (worldPos.x - startWorld.x)).toFixed(3));
        const dy = Number((initDy + (worldPos.y - startWorld.y)).toFixed(3));
        dispatcher.dispatch({
          type: "object.update",
          params: { id, props: { ...element.props, labelDx: dx, labelDy: dy } },
        });
        return;
      }

      // 0. Axes2D 4-Tip Extension Handles
      if (axesResizeRef.current) {
        const { id, side, element } = axesResizeRef.current;
        const bounds = getAxesBounds(element);
        const relX = (worldPos.x - bounds.originX) / bounds.unitScale;
        const relY = (worldPos.y - bounds.originY) / bounds.unitScale;
        const snapHalf = (v: number) => Math.max(2, Math.min(25, Math.round(v * 2) / 2));
        const patch: Record<string, unknown> = { ...element.props };
        if (side === "xPos") patch.xPos = snapHalf(relX);
        else if (side === "xNeg") patch.xNeg = snapHalf(-relX);
        else if (side === "yPos") patch.yPos = snapHalf(relY);
        else if (side === "yNeg") patch.yNeg = snapHalf(-relY);
        dispatcher.dispatch({
          type: "object.update",
          params: { id, props: patch },
        });
        return;
      }

      // 1. Handle Resize
      if (resizeStartRef.current) {
        const { handle, initHandlePos, initialElements } =
          resizeStartRef.current;
        const { scaleX, scaleY } = calculateResizeFactors(
          handle,
          initHandlePos,
          worldPos
        );
        const avgScale = (scaleX + scaleY) / 2;
        const initById = new Map<string, CanvasElement>();
        for (const el of pageElements) initById.set(el.id, el);
        for (const el of initialElements) initById.set(el.id, el);
        const scaledPointIds = new Set<string>();
        const scalePointCoord = (p: Point2D, sx = scaleX, sy = scaleY): Point2D => ({
          x: handle.anchorX + (p.x - handle.anchorX) * sx,
          y: handle.anchorY + (p.y - handle.anchorY) * sy,
        });
        const scaleFreePointById = (ptId: unknown, sx = scaleX, sy = scaleY) => {
          if (typeof ptId !== "string" || scaledPointIds.has(ptId)) return;
          const ptEl = initById.get(ptId);
          if (!ptEl || (ptEl.type !== "GeomPoint" && ptEl.type !== "Point")) return;
          const kind = (ptEl.props?.constraint as { kind?: string } | undefined)?.kind ?? "free";
          if (kind !== "free") return;
          scaledPointIds.add(ptId);
          dispatcher.dispatch({
            type: "object.update",
            params: {
              id: ptEl.id,
              transform: {
                x: handle.anchorX + (ptEl.transform.x - handle.anchorX) * sx,
                y: handle.anchorY + (ptEl.transform.y - handle.anchorY) * sy,
              },
            },
          });
        };

        dispatcher.batch(() => {
          for (const initEl of initialElements) {
            if (initEl.type === "GeomPoint" || initEl.type === "Point") {
              scaleFreePointById(initEl.id);
            } else if (initEl.type === "Ink") {
              const pts = (initEl.props.points as number[]) || [];
              const scaledPoints: number[] = [];
              for (let i = 0; i + 1 < pts.length; i += 2) {
                const wx = initEl.transform.x + pts[i] * initEl.transform.scale;
                const wy =
                  initEl.transform.y + pts[i + 1] * initEl.transform.scale;
                scaledPoints.push(
                  handle.anchorX + (wx - handle.anchorX) * scaleX,
                  handle.anchorY + (wy - handle.anchorY) * scaleY
                );
              }
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: initEl.id,
                  transform: { x: 0, y: 0, scale: 1 },
                  props: { ...initEl.props, points: scaledPoints },
                },
              });
            } else if (initEl.type === "Rectangle") {
              const initW = (initEl.props.width as number) || 2.5;
              const initH = (initEl.props.height as number) || 1.8;
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: initEl.id,
                  transform: {
                    x:
                      handle.anchorX +
                      (initEl.transform.x - handle.anchorX) * scaleX,
                    y:
                      handle.anchorY +
                      (initEl.transform.y - handle.anchorY) * scaleY,
                  },
                  props: {
                    ...initEl.props,
                    width: Math.max(0.2, initW * Math.abs(scaleX)),
                    height: Math.max(0.2, initH * Math.abs(scaleY)),
                  },
                },
              });
            } else if (initEl.type === "Image") {
              const initW = (initEl.props.w as number) || 6;
              const initH = (initEl.props.h as number) || 4;
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: initEl.id,
                  transform: {
                    x:
                      handle.anchorX +
                      (initEl.transform.x - handle.anchorX) * scaleX,
                    y:
                      handle.anchorY +
                      (initEl.transform.y - handle.anchorY) * scaleY,
                  },
                  props: {
                    ...initEl.props,
                    w: Math.max(0.5, initW * Math.abs(scaleX)),
                    h: Math.max(0.5, initH * Math.abs(scaleY)),
                  },
                },
              });
            } else if (initEl.type === "GeomPolygon") {
              if (Array.isArray(initEl.props.points)) {
                const scaledPts = (initEl.props.points as EmbeddedVertex[]).map(
                  (v) => {
                    const wx = v.x + initEl.transform.x;
                    const wy = v.y + initEl.transform.y;
                    return {
                      ...v,
                      x:
                        handle.anchorX +
                        (wx - handle.anchorX) * scaleX -
                        initEl.transform.x,
                      y:
                        handle.anchorY +
                        (wy - handle.anchorY) * scaleY -
                        initEl.transform.y,
                    };
                  }
                );
                dispatcher.dispatch({
                  type: "object.update",
                  params: {
                    id: initEl.id,
                    props: { ...initEl.props, points: scaledPts },
                  },
                });
              } else if (Array.isArray(initEl.props.vertices)) {
                for (const vid of initEl.props.vertices) {
                  scaleFreePointById(vid);
                }
              }
            } else if (initEl.type === "GeomCircle") {
              const rad = initEl.props.radius as Record<string, unknown> | undefined;
              scaleFreePointById(initEl.props.center, scaleX, scaleY);
              if (rad?.kind === "through") {
                scaleFreePointById(rad.point, scaleX, scaleY);
              }
              const nextProps: Record<string, unknown> = { ...initEl.props };
              if (
                initEl.props.centerPt &&
                typeof initEl.props.centerPt === "object"
              ) {
                nextProps.centerPt = scalePointCoord(
                  initEl.props.centerPt as Point2D
                );
              }
              if (rad?.kind === "value" && typeof rad.v === "number") {
                nextProps.radius = {
                  kind: "value",
                  v: Math.max(0.2, rad.v * Math.abs(avgScale)),
                };
              }
              dispatcher.dispatch({
                type: "object.update",
                params: { id: initEl.id, props: nextProps },
              });
            } else if (
              initEl.type === "GeomSegment" ||
              initEl.type === "GeomVector" ||
              initEl.type === "GeomRay" ||
              (initEl.type === "GeomLine" && initEl.props.def === "through")
            ) {
              scaleFreePointById(initEl.props.from);
              scaleFreePointById(initEl.props.to);
              const nextProps: Record<string, unknown> = { ...initEl.props };
              let changed = false;
              if (initEl.props.fromPt && typeof initEl.props.fromPt === "object") {
                nextProps.fromPt = scalePointCoord(initEl.props.fromPt as Point2D);
                changed = true;
              }
              if (initEl.props.toPt && typeof initEl.props.toPt === "object") {
                nextProps.toPt = scalePointCoord(initEl.props.toPt as Point2D);
                changed = true;
              }
              if (changed) {
                dispatcher.dispatch({
                  type: "object.update",
                  params: { id: initEl.id, props: nextProps },
                });
              }
            } else if (initEl.type === "Solid3D") {
              const kind = initEl.props.kind as Solid3DKind | undefined;
              const isSphere = kind === "sphere";
              const sx = isSphere ? Math.abs(avgScale) : scaleX;
              const sy = isSphere ? Math.abs(avgScale) : scaleY;
              if (Array.isArray(initEl.props.points)) {
                for (const ptId of initEl.props.points) {
                  scaleFreePointById(ptId, sx, sy);
                }
              }
              const nextProps: Record<string, unknown> = { ...initEl.props };
              if (Array.isArray(initEl.props.pointCoords)) {
                nextProps.pointCoords = (
                  initEl.props.pointCoords as Point2D[]
                ).map((c) => {
                  const wx = c.x + initEl.transform.x;
                  const wy = c.y + initEl.transform.y;
                  return {
                    x:
                      handle.anchorX +
                      (wx - handle.anchorX) * sx -
                      initEl.transform.x,
                    y:
                      handle.anchorY +
                      (wy - handle.anchorY) * sy -
                      initEl.transform.y,
                  };
                });
              }
              if (typeof initEl.props.r === "number" && !initEl.props.through) {
                const rScale = isSphere ? Math.abs(avgScale) : Math.abs(scaleX);
                nextProps.r = Math.max(0.25, initEl.props.r * rScale);
              }
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: initEl.id,
                  props: nextProps,
                },
              });
            } else {
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: initEl.id,
                  transform: {
                    x:
                      handle.anchorX +
                      (initEl.transform.x - handle.anchorX) * scaleX,
                    y:
                      handle.anchorY +
                      (initEl.transform.y - handle.anchorY) * scaleY,
                    scale: Math.max(
                      0.25,
                      (initEl.transform.scale || 1) * avgScale
                    ),
                  },
                },
              });
            }
          }
        });
        return;
      }

      // 2. Drag Move Selected
      if (dragBoxStartRef.current) {
        const { startX, startY, initialTransforms } = dragBoxStartRef.current;
        const dx = worldPos.x - startX;
        const dy = worldPos.y - startY;
        dispatcher.batch(() => {
          for (const [id, init] of initialTransforms.entries()) {
            dispatcher.dispatch({
              type: "object.update",
              params: {
                id,
                transform: { x: init.x + dx, y: init.y + dy },
              },
            });
          }
        });
        return;
      }

      // 3. Marquee Drag
      if (marqueeRectRef.current) {
        marqueeRectRef.current = {
          ...marqueeRectRef.current,
          x: worldPos.x,
          y: worldPos.y,
        };
        setMarqueeRect({ ...marqueeRectRef.current });
        return;
      }

      // 4. Two-point drag preview
      if (draftTwoPtRef.current) {
        const endRes = resolveTwoPointEnd(
          draftTwoPtRef.current.start,
          worldPos,
          draftTwoPtRef.current.tool,
          e.altKey
        );
        setDraftPreviewLine({
          from: draftTwoPtRef.current.start,
          to: endRes.point,
          kind: draftTwoPtRef.current.tool,
          snappedMeasure: endRes.snappedMeasure,
          snappedValue: endRes.snappedValue,
        });
        return;
      }

      // 5. Eraser Sweep (supports stylus contact bitmasks & barrel-hold continuous drag even when pressure drops to 0)
      const isTipContact =
        e.pointerType === "pen"
          ? penTipContactDownRef.current || isStylusTipInContact(e)
          : (e.buttons & 1) !== 0;
      if (
        currentActiveTool === "erase" &&
        isTipContact &&
        (activeDrawPointerIdRef.current === null || e.pointerId === activeDrawPointerIdRef.current)
      ) {
        const prevPt = lastEraserWorldRef.current;
        const stepThreshold = 14 / (viewport.scale || 45);
        if (prevPt) {
          const dist = Math.hypot(worldPos.x - prevPt.x, worldPos.y - prevPt.y);
          const steps = Math.min(8, Math.max(1, Math.ceil(dist / stepThreshold)));
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            const interp = {
              x: prevPt.x + (worldPos.x - prevPt.x) * t,
              y: prevPt.y + (worldPos.y - prevPt.y) * t,
            };
            checkEraserCollision(interp, pageElements, viewport.scale, (id) => {
              eraserDidEraseRef.current = true;
              dispatcher.deleteObjects([id]);
            });
          }
        }
        lastEraserWorldRef.current = worldPos;
        checkEraserCollision(worldPos, pageElements, viewport.scale, (id) => {
          eraserDidEraseRef.current = true;
          dispatcher.deleteObjects([id]);
        });
        return;
      }

      // 6. Ink / Multi-nib Pens (Coalesced High-Refresh Input + Direct DOM rAF Path Update)
      if (
        isPenTool(currentActiveTool) &&
        isTipContact &&
        liveStrokePointsRef.current.length > 0 &&
        (activeDrawPointerIdRef.current === null || e.pointerId === activeDrawPointerIdRef.current)
      ) {
        if (liveStrokeOriginClientRef.current) {
          const travelPx = Math.hypot(
            e.clientX - liveStrokeOriginClientRef.current.x,
            e.clientY - liveStrokeOriginClientRef.current.y
          );
          if (travelPx > liveStrokeMaxTravelPxRef.current) {
            liveStrokeMaxTravelPxRef.current = travelPx;
          }
        }
        const nib = liveStrokeNibRef.current ?? resolvePenNib(currentActiveTool) ?? undefined;
        const smooth = nib === "fountain" || nib === "brush";
        const coalesced =
          typeof e.nativeEvent.getCoalescedEvents === "function"
            ? e.nativeEvent.getCoalescedEvents()
            : null;
        const events = coalesced && coalesced.length > 0 ? coalesced : [e.nativeEvent];
        const minWorldDist = 1.4 / (viewport.scale || 45);
        const ptsArr = liveStrokePointsRef.current;
        const pressArr = liveStrokePressuresRef.current;

        let movedBeyondThreshold = false;
        for (const ev of events) {
          const evWorld = screenToWorld(
            ev.clientX,
            ev.clientY,
            viewport.tx,
            viewport.ty,
            viewport.scale,
            rect
          );
          const drawPt = evWorld;
          const ts = ev.timeStamp || performance.now();
          const x = smooth
            ? filterXRef.current.filter(drawPt.x, ts)
            : drawPt.x;
          const y = smooth
            ? filterYRef.current.filter(drawPt.y, ts)
            : drawPt.y;
          const lastX = ptsArr[ptsArr.length - 2];
          const lastY = ptsArr[ptsArr.length - 1];
          const d = Math.hypot(x - lastX, y - lastY);
          const p = ev.pressure || 0.5;
          if (d >= minWorldDist) {
            ptsArr.push(x, y);
            pressArr.push(p);
            liveStrokeTipRef.current = null;
            movedBeyondThreshold = true;
          } else {
            liveStrokeTipRef.current = { x, y, pressure: p };
          }
        }
        if (movedBeyondThreshold) {
          liveStrokeSnappedRef.current = null;
          if (dwellTimerRef.current) {
            clearTimeout(dwellTimerRef.current);
            dwellTimerRef.current = null;
          }
        }
        if (
          inkToShape &&
          (nib === undefined || nib === "pencil") &&
          liveStrokePointsRef.current.length >= 8 &&
          !liveStrokeSnappedRef.current &&
          !dwellTimerRef.current
        ) {
          dwellTimerRef.current = setTimeout(() => {
            dwellTimerRef.current = null;
            if (liveStrokeRafRef.current) {
              cancelAnimationFrame(liveStrokeRafRef.current);
              liveStrokeRafRef.current = null;
            }
            const currentPts = liveStrokePointsRef.current;
            if (currentPts.length < 8 || !liveStrokeStyleRef.current) return;
            const shape = recognizeStrokeShape(currentPts);
            if (shape) {
              liveStrokeSnappedRef.current = shape;
              const previewPts = recognizedShapeToPreviewPoints(shape);
              if (previewPts.length >= 4) {
                const d = generateCatmullRomSpline(previewPts);
                if (d) {
                  liveStrokePathRef.current?.setAttribute("d", d);
                }
              }
            }
          }, inkToShapeHoldMs);
        }

        // Update live SVG <path d="..."> directly on requestAnimationFrame with zero React re-renders
        if (!liveStrokeRafRef.current) {
          liveStrokeRafRef.current = requestAnimationFrame(() => {
            liveStrokeRafRef.current = null;
            if (
              liveStrokePathRef.current &&
              liveStrokePointsRef.current.length > 0 &&
              liveStrokeStyleRef.current
            ) {
              const d = buildLiveStrokePathData();
              if (d) {
                liveStrokePathRef.current.setAttribute("d", d);
              }
            }
          });
        }
      }
    },
    [
      navPointerMove,
      navPointerDown,
      navStopPan,
      containerRef,
      viewport,
      dispatcher,
      activeTool,
      spenConfig,
      liveStroke,
      commitLiveInkStroke,
      finishActiveMarquee,
      startInkStrokeAt,
      pageElements,
      buildLiveStrokePathData,
      laserConfig,
      liveLaserScreenPos,
      inkToShape,
      inkToShapeHoldMs,
      resolveTwoPointEnd,
    ]
  );

  // --- Root Canvas Pointer Up ---
  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore synthetic / unsupported pointer capture errors
      }
      if (e.pointerType === "touch") {
        activeTouchIdsRef.current.delete(e.pointerId);
        if (isMultiTouchGestureRef.current) {
          navPointerUp(e);
          if (activeTouchIdsRef.current.size === 0) {
            isMultiTouchGestureRef.current = false;
          }
          return;
        }
      }
      penTipContactDownRef.current = false;
      lastEraserWorldRef.current = null;
      navPointerUp(e);

      const finishStylusUp = () => {
        if (e.pointerType !== "pen") return null;
        const tr = stylusMachineRef.current.processEvent(e, "up", activeTool, spenConfig);
        if (tr.nextActiveTool !== null) {
          setActiveTool(tr.nextActiveTool);
        }
        return tr;
      };

      if (labelDragRef.current) {
        labelDragRef.current = null;
        dispatcher.gesture(false);
        finishStylusUp();
        return;
      }
      if (axesResizeRef.current) {
        axesResizeRef.current = null;
        dispatcher.gesture(false);
        finishStylusUp();
        return;
      }
      if (resizeStartRef.current) {
        resizeStartRef.current = null;
        dispatcher.gesture(false);
        finishStylusUp();
        return;
      }
      if (dragBoxStartRef.current) {
        dragBoxStartRef.current = null;
        dispatcher.gesture(false);
        finishStylusUp();
        return;
      }
      if (marqueeRectRef.current) {
        finishActiveMarquee();
        finishStylusUp();
        return;
      }

      if (draftTwoPtRef.current) {
        const rect = containerRectRef.current || containerRef.current?.getBoundingClientRect();
      if (!containerRectRef.current && rect) {
        containerRectRef.current = rect;
      }
        const worldPos = screenToWorld(
          e.clientX,
          e.clientY,
          viewport.tx,
          viewport.ty,
          viewport.scale,
          rect
        );
        const endRes = resolveTwoPointEnd(
          draftTwoPtRef.current.start,
          worldPos,
          draftTwoPtRef.current.tool,
          e.altKey
        );
        const endPt = endRes.point;
        const dragPx =
          dist2D(draftTwoPtRef.current.start, endPt) * (viewport.scale || 45);
        if (dragPx >= 8) {
          commitTwoPointShape(
            draftTwoPtRef.current.tool,
            draftTwoPtRef.current.start,
            endPt,
            draftTwoPtRef.current.startId,
            endRes.snapId
          );
          draftTwoPtRef.current = null;
          setDraftPreviewLine(null);
        } else {
          // Keep anchor for 2-click placement
          draftTwoPtRef.current.dragging = false;
        }
        finishStylusUp();
        return;
      }

      if (activeTool === "ink:laser" && laserConfig.mode === "dot") {
        setIsLaserPressed(false);
      }

      if (
        activeDrawPointerIdRef.current === null ||
        e.pointerId === activeDrawPointerIdRef.current
      ) {
        commitLiveInkStroke();
        activeDrawPointerIdRef.current = null;
      }

      const stylusTr = finishStylusUp();
      const exitedStylusOverride = Boolean(stylusTr && stylusTr.exitedTemporary);
      const isStylusManagedEraser =
        stylusMachineRef.current.isOverridden ||
        exitedStylusOverride ||
        stylusUsedEraserThisGestureRef.current;
      stylusUsedEraserThisGestureRef.current = false;

      if (activeTool === "erase" && !isStylusManagedEraser) {
        if (eraserDidEraseRef.current) {
          eraserDidEraseRef.current = false;
          resetToolAfterEraser();
        }
      } else {
        eraserDidEraseRef.current = false;
      }
      containerRectRef.current = null;
    },
    [
      navPointerUp,
      dispatcher,
      viewport,
      containerRef,
      resolveTwoPointEnd,
      commitTwoPointShape,
      commitLiveInkStroke,
      finishActiveMarquee,
      activeTool,
      resetToolAfterEraser,
      spenConfig,
      laserConfig.mode,
    ]
  );

  const handleCanvasPointerCancel = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore synthetic / unsupported pointer capture errors
      }
      if (e.pointerType === "touch") {
        activeTouchIdsRef.current.delete(e.pointerId);
        if (isMultiTouchGestureRef.current) {
          navPointerCancel(e);
          if (activeTouchIdsRef.current.size === 0) {
            isMultiTouchGestureRef.current = false;
          }
          return;
        }
      }
      penTipContactDownRef.current = false;
      lastEraserWorldRef.current = null;
      stylusUsedEraserThisGestureRef.current = false;
      navPointerCancel(e);
      navStopPan();
      if (labelDragRef.current) {
        labelDragRef.current = null;
        dispatcher.gesture(false);
      }
      if (axesResizeRef.current) {
        axesResizeRef.current = null;
        dispatcher.gesture(false);
      }
      if (resizeStartRef.current) {
        resizeStartRef.current = null;
        dispatcher.gesture(false);
      }
      if (dragBoxStartRef.current) {
        dragBoxStartRef.current = null;
        dispatcher.gesture(false);
      }
      marqueeRectRef.current = null;
      setMarqueeRect(null);
      draftTwoPtRef.current = null;
      setDraftPreviewLine(null);
      if (activeTool === "ink:laser" && laserConfig.mode === "dot") {
        setIsLaserPressed(false);
      }

      if (
        activeDrawPointerIdRef.current === null ||
        e.pointerId === activeDrawPointerIdRef.current
      ) {
        commitLiveInkStroke();
        activeDrawPointerIdRef.current = null;
      }
      eraserDidEraseRef.current = false;
      containerRectRef.current = null;

      if (e.pointerType === "pen") {
        const tr = stylusMachineRef.current.processEvent(e, "cancel", activeTool, spenConfig);
        if (tr.nextActiveTool !== null) {
          setActiveTool(tr.nextActiveTool);
        }
      }
    },
    [navPointerCancel, navStopPan, dispatcher, commitLiveInkStroke, spenConfig, activeTool, laserConfig.mode]
  );

  // Drag-and-drop image or PDF file onto canvas
  const handleDropOnCanvas = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      const file = e.dataTransfer.files?.[0];
      if (!file) return;

      const isImage = file.type.startsWith("image/");
      const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
      if (!isImage && !isPdf) return;

      e.preventDefault();

      if (isPdf) {
        try {
          const res = await importPdfPages(file);
          handleInsertPdfPages(res.pages);
        } catch (err) {
          console.error("Lỗi đọc file PDF kéo thả:", err);
        }
        return;
      }
      const rect = containerRef.current?.getBoundingClientRect() ?? containerRectRef.current ?? undefined;
      if (rect) {
        containerRectRef.current = rect;
      }
      const pt = screenToWorld(
        e.clientX,
        e.clientY,
        viewport.tx,
        viewport.ty,
        viewport.scale,
        rect
      );

      if (isA4Format) {
        const a4Opt = BOARD_FORMAT_OPTIONS.find(
          (f) => f.id === currentBoardConfig?.format
        );
        if (a4Opt) {
          const hw = a4Opt.widthWorld / 2;
          const pageStep = a4Opt.heightWorld + 0.8;
          const pageIndex = Math.max(0, Math.floor(Math.max(0, -pt.y) / pageStep));
          const pageTopSvg = pageIndex * pageStep;
          const pageBottomSvg = pageTopSvg + a4Opt.heightWorld;
          pt.x = Math.max(-hw, Math.min(hw, pt.x));
          pt.y = Math.max(-pageBottomSvg, Math.min(-pageTopSvg, pt.y));
        }
      }

      if (isImage) {
        try {
          const img = await readImageFile(file);
          dispatcher.dispatch({
            type: "object.create",
            params: {
              type: "Image",
              transform: { x: pt.x, y: pt.y, scale: 1, rotation: 0, z: 0 },
              props: { src: img.src, w: img.w, h: img.h },
            },
          });
        } catch {
          // Ignore invalid dropped image
        }
      }
    },
    [containerRef, viewport, dispatcher, isA4Format, currentBoardConfig, handleInsertPdfPages]
  );

  // --- Shared Renderers (used in both Fullscreen Whiteboard & 50/50 Split Exam Mode) ---
  const renderBoardElement = useCallback(
    (rawEl: CanvasElement) => {
    if (rawEl.style?.hidden) return null;
    const el = adaptElementForBoard(rawEl, currentBoardTheme.isDark);
    const isSel =
      !rawEl.props?.locked &&
      !rawEl.style?.locked &&
      selectedIds.includes(el.id);

    switch (el.type) {
      case "Ink": {
        const inkProps = el.props as unknown as InkProps;
        return (
          <g
            key={el.id}
            data-id={el.id}
            data-oid={el.id}
            data-element-type="Ink"
            data-nib={inkProps?.nib}
            className={
              inkProps?.nib === "fountain"
                ? "wb-fountain-stroke"
                : "wb-ink-stroke"
            }
          >
            <InkElement
              id={el.id}
              transform={el.transform}
              style={el.style}
              props={inkProps}
              scale={viewport.scale}
              isSelected={isSel}
              onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            />
          </g>
        );
      }

      case "Point":
      case "GeomPoint":
        return (
          <PointElement
            key={el.id}
            element={el}
            position={hydratedPts.get(el.id)}
            scale={viewport.scale}
            labelScale={labelScale}
            dotScale={dotScale}
            isSelected={isSel}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
            onLabelPointerDown={(e, id) => {
              if (activeTool !== null && activeTool !== "select" && activeTool !== "select:marquee") {
                return;
              }
              if (e.pointerType === "touch") {
                activeTouchIdsRef.current.add(e.pointerId);
                if (penOnlyMode) {
                  if (activeTouchIdsRef.current.size >= 2) {
                    isMultiTouchGestureRef.current = true;
                  }
                  navPointerDown(e as unknown as React.PointerEvent<SVGSVGElement>);
                  return;
                }
                const touchCount = navTrackTouchDown(e as unknown as React.PointerEvent<SVGSVGElement>);
                if (touchCount >= 2 || isMultiTouchGestureRef.current) {
                  isMultiTouchGestureRef.current = true;
                  abortSingleTouchForMultiTouch();
                  e.stopPropagation();
                  return;
                }
              }
              e.stopPropagation();
              setSelectedIds([id]);
              const rect = containerRef.current?.getBoundingClientRect() ?? containerRectRef.current ?? undefined;
              if (rect) {
                containerRectRef.current = rect;
              }
              const startWorld = screenToWorld(
                e.clientX,
                e.clientY,
                viewport.tx,
                viewport.ty,
                viewport.scale,
                rect
              );
              const effScale =
                typeof el.props?.labelScale === "number" && el.props.labelScale > 0
                  ? el.props.labelScale
                  : labelScale;
              const initDx =
                typeof el.props?.labelDx === "number"
                  ? el.props.labelDx
                  : 0.18 * effScale;
              const initDy =
                typeof el.props?.labelDy === "number"
                  ? el.props.labelDy
                  : 0.12 * effScale;
              labelDragRef.current = {
                id,
                startWorld,
                initDx,
                initDy,
                element: el,
              };
              dispatcher.gesture(true);
            }}
            onLabelDoubleClick={(e, id) => {
              e.stopPropagation();
              setSelectedIds([id]);
              openPointRename([id]);
            }}
          />
        );

      case "Rectangle": {
        const w = (el.props?.width as number) || 2.5;
        const h = (el.props?.height as number) || 1.6;
        return (
          <g
            key={el.id}
            data-id={el.id}
            data-oid={el.id}
            data-element-type="Rectangle"
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            style={{ cursor: "pointer" }}
          >
            <rect
              x={el.transform.x - w / 2}
              y={-el.transform.y - h / 2}
              width={w}
              height={h}
              fill={el.style?.fill ?? "rgba(37,99,235,0.05)"}
              stroke={isSel ? "#f59e0b" : el.style?.stroke || "#111827"}
              strokeWidth={el.style?.width || 2}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      }

      case "GeomSegment":
      case "GeomVector":
      case "GeomRay":
      case "GeomLine":
        return (
          <SegmentElement
            key={el.id}
            element={el}
            points={hydratedPts}
            byId={byId}
            points3D={solved3D.p3}
            isSelected={isSel}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
          />
        );

      case "GeomCircle":
        return (
          <CircleElement
            key={el.id}
            element={el}
            points={hydratedPts}
            isSelected={isSel}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
          />
        );

      case "GeomPolygon":
      case "GeomAngle":
      case "FillRegion":
        return (
          <PolygonElement
            key={el.id}
            element={el}
            points={hydratedPts}
            byId={byId}
            points3D={solved3D.p3}
            scale={viewport.scale}
            labelScale={labelScale}
            dotScale={dotScale}
            isSelected={isSel}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
          />
        );

      case "GeomConstruction":
        return (
          <GeometryConstructionElement
            key={el.id}
            element={el}
            points={hydratedPts}
            byId={byId}
            scale={viewport.scale}
            labelScale={labelScale}
            dotScale={dotScale}
            isSelected={isSel}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
          />
        );

      case "Solid3D":
      case "Axes3D":
      case "RoundSection":
      case "SolidSection":
      case "SpaceFigure":
      case "OrthoViews":
      case "Revolution":
        return (
          <Solid3DElement
            key={el.id}
            element={el}
            points={hydratedPts}
            byId={byId}
            points3D={solved3D.p3}
            lifts={solved3D.lifts}
            scale={viewport.scale}
            labelScale={labelScale}
            dotScale={dotScale}
            orbitCam={
              orbitCamById[el.id] ??
              ((el.type === "RoundSection" || (el.type as string) === "SolidSection") && (el.props as Record<string, unknown>)?.solid
                ? orbitCamById[String((el.props as Record<string, unknown>).solid)]
                : undefined) ??
              (el.type === "SpaceFigure" && (el.props as Record<string, unknown>)?.axes
                ? orbitCamById[String((el.props as Record<string, unknown>).axes)]
                : undefined)
            }
            isSelected={isSel}
            selectedSubPart={activeSolidSubPart}
            onPointerDown={(e, id) => handleElementPointerDown(e, id)}
            onDoubleClick={(e, id) => {
              e.stopPropagation();
              setSelectedIds([id]);
              setSolidSubSel(null);
            }}
          />
        );

      case "MathText":
        return (
          <MathElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onDoubleClick={handleEditMathElement}
          />
        );

      case "Table":
        return (
          <TableElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateCells={handleUpdateTableCells}
          />
        );

      case "Image":
        return (
          <ImageElement
            key={el.id}
            element={el}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "Axes2D":
        return (
          <AxesElement
            key={el.id}
            element={el}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onResizeHandlePointerDown={(e, side) => {
              e.stopPropagation();
              axesResizeRef.current = { id: el.id, side, element: el };
              dispatcher.gesture(true);
            }}
          />
        );

      case "Plot":
        return (
          <PlotElement
            key={el.id}
            element={el}
            allElements={pageElements}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateExpr={handleUpdatePlotExpr}
            onUpdateParam={handleUpdatePlotParam}
          />
        );

      case "Slider":
        return (
          <SliderElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onChangeValue={handleChangeSliderValue}
          />
        );

      case "Conic":
        return (
          <ConicElement
            key={el.id}
            element={el}
            allElements={pageElements}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "Curve2D":
        return (
          <Curve2DElement
            key={el.id}
            element={el}
            allElements={pageElements}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "GraphTangent":
        return (
          <GraphTangentElement
            key={el.id}
            element={el}
            allElements={pageElements}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "GraphArea":
        return (
          <GraphAreaElement
            key={el.id}
            element={el}
            allElements={pageElements}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "VarTable":
        return (
          <VarTableElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdate={handleUpdateElementProps}
          />
        );

      case "TrigCircle":
        return (
          <TrigCircleElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateProps={handleUpdateElementProps}
          />
        );

      case "Chart":
        return (
          <ChartElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "TreeDiagram":
        return (
          <TreeDiagramElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "Venn":
        return (
          <VennElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateProps={handleUpdateElementProps}
          />
        );

      case "Counting":
        return (
          <CountingElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateProps={handleUpdateElementProps}
            onConvertToTree={handleConvertCountingToTree}
          />
        );

      case "NumberLine":
        return (
          <NumberLineElement
            key={el.id}
            element={el}
            scale={viewport.scale}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "Network":
        return (
          <NetworkElement
            key={el.id}
            element={el}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
            onUpdateProps={handleUpdateElementProps}
          />
        );

      case "RealObject":
        return (
          <RealObjectElement
            key={el.id}
            element={el}
            allElements={pageElements}
            points={hydratedPts}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      case "LineDecor":
        return (
          <LineDecorElement
            key={el.id}
            element={el}
            allElements={pageElements}
            points={hydratedPts}
            isSelected={isSel}
            onPointerDown={(e) => handleElementPointerDown(e, el.id)}
          />
        );

      default:
        return null;
    }
    },
    [
      currentBoardTheme.isDark,
      selectedIds,
      activeTool,
      viewport.scale,
      viewport.tx,
      viewport.ty,
      handleElementPointerDown,
      hydratedPts,
      labelScale,
      dotScale,
      penOnlyMode,
      navPointerDown,
      navTrackTouchDown,
      abortSingleTouchForMultiTouch,
      containerRef,
      dispatcher,
      openPointRename,
      byId,
      solved3D.p3,
      solved3D.lifts,
      orbitCamById,
      activeSolidSubPart,
      handleEditMathElement,
      handleUpdateTableCells,
      pageElements,
      handleUpdatePlotExpr,
      handleUpdatePlotParam,
      handleChangeSliderValue,
      handleUpdateElementProps,
      handleConvertCountingToTree,
    ]
  );

  const renderedBoardElements = useMemo(
    () =>
      [...pageElements]
        .sort((a, b) => (a.transform.z ?? 0) - (b.transform.z ?? 0))
        .map(renderBoardElement),
    [pageElements, renderBoardElement]
  );

  const infiniteContentBoundsY = useMemo(() => {
    if (isA4Format || pageElements.length === 0) return null;
    const box = getCompositeBoundingBox(pageElements, pageElements, viewport.scale);
    if (!box) return null;
    return { minY: box.minY, maxY: box.maxY };
  }, [isA4Format, pageElements, viewport.scale]);

  const renderCanvas = (contained = false) => (
    <SvgCanvas
      viewport={viewport}
      containerRef={containerRef}
      currentTool={activeTool}
      isPanning={isPanning}
      isSpacePressed={isSpacePressed}
      contained={contained}
      isSidebarOpen={!contained && pageSidebarOpen}
      boardConfig={currentBoardConfig}
      totalPages={pageCount}
      currentPage={currentPage}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerCancel}
      onPointerLeave={(e) => {
        navPointerLeave();
        setLiveLaserScreenPos(null);
        setIsLaserPressed(false);
        if (e.pointerType === "pen" && !penTipContactDownRef.current && !isStylusTipInContact(e)) {
          navStopPan();
          const tr = stylusMachineRef.current.processEvent(e, "leave", activeTool, spenConfig);
          if (tr.nextActiveTool !== null) {
            setActiveTool(tr.nextActiveTool);
          }
        }
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropOnCanvas}
      gridEnabled={gridEnabled}
      svgOverlay={
        <>
          {(selectionBBox || marqueeRect) && (
            <SelectionOverlay
              bbox={activeSolidSubPart ? null : selectionBBox}
              cameraScale={viewport.scale}
              marqueeRect={marqueeRect}
              interactive={
                activeTool === null ||
                activeTool === "select" ||
                activeTool === "select:marquee"
              }
              boxInteriorPassthrough={
                selectedElements.length === 1 &&
                (selectedElements[0].type === "Slider" ||
                  selectedElements[0].type === "Solid3D" ||
                  selectedElements[0].type === "VarTable" ||
                  selectedElements[0].type === "TrigCircle" ||
                  selectedElements[0].type === "Counting" ||
                  selectedElements[0].type === "Venn" ||
                  selectedElements[0].type === "Network" ||
                  selectedElements[0].type === "Table" ||
                  selectedElements[0].type === "Axes2D" ||
                  selectedElements[0].type === "GeomSegment" ||
                  selectedElements[0].type === "LineDecor")
              }
              onHandlePointerDown={handleHandlePointerDown}
              onBoxPointerDown={handleBoxPointerDown}
            />
          )}
          {draftPreviewLine && (() => {
            const d = dist2D(draftPreviewLine.from, draftPreviewLine.to);
            const isCircle = draftPreviewLine.kind === "circle";
            const isSnapped = Boolean(draftPreviewLine.snappedMeasure);
            const displayDist =
              isSnapped && draftPreviewLine.snappedValue != null
                ? draftPreviewLine.snappedValue
                : d;
            const showMeasure =
              d > 0.02 &&
              (isCircle ||
                draftPreviewLine.kind === "c:segment" ||
                draftPreviewLine.kind === "c:dseg" ||
                draftPreviewLine.kind === "segment" ||
                draftPreviewLine.kind === "c:vector");
            const invScale = 1 / (viewport.scale || 45);
            const midX = (draftPreviewLine.from.x + draftPreviewLine.to.x) / 2;
            const midY = -(draftPreviewLine.from.y + draftPreviewLine.to.y) / 2;
            const label = isCircle
              ? `R = ${formatMeasureNumber(displayDist)}`
              : `d = ${formatMeasureNumber(displayDist)}`;
            const pillW = Math.max(58, label.length * 7.6 + 18);
            const pillH = 22;

            return (
              <g style={{ pointerEvents: "none" }}>
                {isCircle ? (
                  <>
                    <circle
                      cx={draftPreviewLine.from.x}
                      cy={-draftPreviewLine.from.y}
                      r={Math.max(0.05, d)}
                      fill="none"
                      stroke="#2563eb"
                      strokeDasharray="5 4"
                      strokeWidth={1.6}
                      vectorEffect="non-scaling-stroke"
                    />
                    {d > 0.02 && (
                      <line
                        x1={draftPreviewLine.from.x}
                        y1={-draftPreviewLine.from.y}
                        x2={draftPreviewLine.to.x}
                        y2={-draftPreviewLine.to.y}
                        stroke="#3b82f6"
                        strokeDasharray="3 3"
                        strokeWidth={1.2}
                        opacity={0.75}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </>
                ) : (
                  <line
                    x1={draftPreviewLine.from.x}
                    y1={-draftPreviewLine.from.y}
                    x2={draftPreviewLine.to.x}
                    y2={-draftPreviewLine.to.y}
                    stroke="#2563eb"
                    strokeDasharray="5 4"
                    strokeWidth={1.6}
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {isSnapped && showMeasure && (
                  <circle
                    cx={draftPreviewLine.to.x}
                    cy={-draftPreviewLine.to.y}
                    r={4.2 * invScale}
                    fill="#10b981"
                    fillOpacity={0.22}
                    stroke="#10b981"
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {showMeasure && (
                  <g
                    data-wb-draft-measure="true"
                    data-snapped={isSnapped ? "true" : "false"}
                    transform={`translate(${midX}, ${midY}) scale(${invScale}) translate(0, -18)`}
                  >
                    <rect
                      x={-pillW / 2}
                      y={-pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx={11}
                      fill={
                        isSnapped
                          ? "rgba(6, 78, 59, 0.94)"
                          : "rgba(15, 23, 42, 0.88)"
                      }
                      stroke={
                        isSnapped ? "#34d399" : "rgba(255, 255, 255, 0.25)"
                      }
                      strokeWidth={isSnapped ? 1.4 : 1}
                    />
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      fill={isSnapped ? "#ecfdf5" : "#ffffff"}
                      fontSize={11.5}
                      fontWeight={700}
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {label}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}
          {hoveredLockedBox && (
            <rect
              x={hoveredLockedBox.minX - 0.12}
              y={-hoveredLockedBox.maxY - 0.12}
              width={Math.max(0.24, hoveredLockedBox.maxX - hoveredLockedBox.minX + 0.24)}
              height={Math.max(0.24, hoveredLockedBox.maxY - hoveredLockedBox.minY + 0.24)}
              fill="rgba(37, 99, 235, 0.12)"
              stroke="#2563eb"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
              style={{ pointerEvents: "none" }}
            />
          )}
          {draftPolygonPts.length > 0 && (
            <polyline
              points={draftPolygonPts.map((p) => `${p.x},${-p.y}`).join(" ")}
              fill="rgba(37,99,235,0.06)"
              stroke="#2563eb"
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {/* Isolated ephemeral fading Laser Pointer strokes */}
          <LaserStrokesLayer ref={laserLayerRef} scale={viewport.scale} />
        </>
      }
      cursorOverride={activeTool === "ink:laser" && laserConfig.mode === "dot" ? "none" : undefined}
      overlayChildren={
        <>
          <PeerCursors
            peers={peerCursors}
            viewport={viewport}
            peerCount={peerCount}
            showCounter={false}
          />
          {/* Live Single Dot Laser Pointer indicator with customizable size and halo glow */}
          {activeTool === "ink:laser" && laserConfig.mode === "dot" && liveLaserScreenPos && (
            <div
              data-laser-spot="true"
              data-export-skip="true"
              data-laser-pressed={isLaserPressed ? "true" : "false"}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                transform: `translate3d(${liveLaserScreenPos.x}px, ${liveLaserScreenPos.y}px, 0) translate(-50%, -50%) scale(${isLaserPressed ? 1.25 : 1})`,
                transition: "transform 60ms ease-out",
                pointerEvents: "none",
                zIndex: 99999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* Outer soft pulsing glow */}
              <div
                style={{
                  position: "absolute",
                  width: laserConfig.dotSize * (isLaserPressed ? 3.2 : 2.4),
                  height: laserConfig.dotSize * (isLaserPressed ? 3.2 : 2.4),
                  borderRadius: "50%",
                  background: laserConfig.color || "#ef4444",
                  opacity: isLaserPressed ? 0.45 : 0.28,
                  filter: "blur(5px)",
                  transition: "all 60ms ease-out",
                }}
              />
              {/* Middle bright halo */}
              <div
                style={{
                  position: "absolute",
                  width: laserConfig.dotSize * 1.5,
                  height: laserConfig.dotSize * 1.5,
                  borderRadius: "50%",
                  background: laserConfig.color || "#ef4444",
                  opacity: 0.55,
                  filter: "blur(2px)",
                }}
              />
              {/* Core intense laser spot */}
              <div
                style={{
                  width: laserConfig.dotSize,
                  height: laserConfig.dotSize,
                  borderRadius: "50%",
                  background: "#ffffff",
                  backgroundColor: laserConfig.color || "#ef4444",
                  boxShadow: `0 0 8px ${laserConfig.color || "#ef4444"}, 0 0 16px ${laserConfig.color || "#ef4444"}, 0 0 24px #fbbf24`,
                  border: "2px solid #ffffff",
                }}
              />
            </div>
          )}
        </>
      }
    >
      {renderedBoardElements}

      {liveStroke && (
        <InkElement
          id="live-in-progress-stroke"
          pathRef={liveStrokePathRef}
          transform={{ x: 0, y: 0, scale: 1, rotation: 0, z: 9999 }}
          style={{
            ...liveStroke.style,
            stroke: adaptStrokeForBoard(
              liveStroke.style?.stroke,
              currentBoardTheme.isDark
            ),
          }}
          props={{
            points: liveStroke.points,
            pressures: liveStroke.pressures,
            nib: liveStroke.nib,
          }}
          scale={viewport.scale}
        />
      )}
    </SvgCanvas>
  );

  const renderToolbar = (embedded = false) => (
    <Toolbar
      embedded={embedded}
      onCollapsedChange={embedded ? undefined : setToolbarCollapsed}
      activeTool={activeTool}
      onSelectTool={handleSelectTool}
      styleState={{
        current: {
          stroke: currentStyle.stroke ?? null,
          width: currentStyle.width ?? null,
          dash: currentStyle.dash ?? null,
        },
        selection: selectionStyleState,
      }}
      onPickStyle={handlePickStyle}
      fillColor={fillColor}
      onChangeFillColor={(c) => {
        setFillColor(c);
        handleSelectTool("floodFill");
      }}
      onConstructMarksChange={() => setConstructMarksTick((n) => n + 1)}
      canUndo={canUndo}
      canRedo={canRedo}
      onUndo={undo}
      onRedo={redo}
      isFullscreen={isFullscreen}
      onToggleFullscreen={handleToggleFullscreen}
      onM3Action={handleM3Action}
      onSelectQuickRealWorld={(item: RealWorldArtItem) => {
        recordRecentRealWorldId(item.id);
        handleSelectTool(`realworld:${item.id}`);
        setStatusHint(`Bấm lên bảng để đặt ${item.name}`);
      }}
      onOpenRealWorldDrawer={() => {
        handleSelectTool("select");
        setRealWorldDrawerOpen(true);
      }}
      onOpenPhysicsDrawer={() => {
        handleSelectTool("select");
        setMathDrawerOpen(false);
        setPhysicsDrawerOpen(true);
      }}
      onOpenMathDrawer={() => {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setChemistryDrawerOpen(false);
        setMathDrawerOpen(true);
      }}
      onOpenChemistryDrawer={() => {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setMathDrawerOpen(false);
        setChemistryDrawerOpen(true);
      }}
      onOpenSimLauncher={() => {
        handleSelectTool("select");
        setPhysicsDrawerOpen(false);
        setMathDrawerOpen(false);
        setChemistryDrawerOpen(false);
        setSimLauncherOpen(true);
      }}
      hasActiveSim={Boolean(activeSim)}
      onOpenCalculator={() => {
        if (!calculatorOpen) handleSelectTool("select");
        setCalculatorOpen((prev) => !prev);
      }}
      isCalculatorOpen={calculatorOpen}
      onGoHome={() => {
        handleSelectTool("select");
        setBoardManagerOpen(true);
      }}
      onOpenDecorHelp={() => {
        handleSelectTool("select");
        setStatusHint(
          "Chọn một đoạn thẳng trên bảng rồi dùng thanh Trang trí đoạn bên dưới."
        );
      }}
      onShare={() => {
        const url = buildShareUrl(activeRoomId);
        navigator.clipboard?.writeText(url).catch(() => {});
        setShareCopied(true);
        setShareModalOpen(true);
      }}
      shortcutMap={shortcutMap}
      penOnlyMode={penOnlyMode}
      onTogglePenOnly={handleTogglePenOnly}
      inkToShape={inkToShape}
      onToggleInkToShape={handleToggleInkToShape}
      laserConfig={laserConfig}
      onChangeLaserConfig={handleUpdateLaserConfig}
      onOpenLaserSettings={() => setLaserSettingsOpen(true)}
      toolbarVisibility={toolbarConfig}
      isSidebarOpen={pageSidebarOpen}
      isPortrait={isPortrait}
    />
  );

  const selectedLineDecor =
    selectedElements.length === 1 && selectedElements[0].type === "LineDecor"
      ? selectedElements[0]
      : null;

  const selectedSegment = (() => {
    if (selectedElements.length !== 1) return null;
    const sel = selectedElements[0];
    if (sel.type === "GeomSegment") return sel;
    if (sel.type === "LineDecor" && typeof sel.props?.target === "string") {
      const target = byId.get(sel.props.target);
      if (target && target.type === "GeomSegment") return target;
    }
    return null;
  })();

  const attachedSegmentDecors = selectedSegment
    ? pageElements.filter(
        (el) =>
          !el.style?.hidden &&
          el.type === "LineDecor" &&
          el.props?.target === selectedSegment.id
      )
    : [];

  return (
    <div
      data-wb-room={activeRoomId}
      data-room-id={activeRoomId}
      className="relative w-screen h-screen overflow-hidden select-none bg-[#FBFBFD]"
    >
      {/* Offline Banner */}
      <OfflineBanner isOffline={!isConnected} />

      {/* Exported File Notification Toast */}
      <ExportToast />

      {/* Main Whiteboard View */}
      <CanvasScrollbar
        viewport={viewport}
        setViewport={setViewport}
        containerRef={containerRef}
        isA4={isA4Format}
        totalPages={pageCount}
        currentPage={currentPage}
        pageHeightWorld={a4Opt?.heightWorld}
        pageGapWorld={0.8}
        contentBoundsY={infiniteContentBoundsY}
        isPortrait={isPortrait}
        isToolbarCollapsed={toolbarCollapsed}
      />
      <PageSidebar
        currentPage={currentPage}
        totalPages={pageCount}
        pagePdfStatus={pagePdfStatus}
        onTogglePagePdfLock={handleTogglePagePdfLock}
        isOpen={pageSidebarOpen}
        isPortrait={isPortrait}
        isToolbarCollapsed={toolbarCollapsed}
        onToggleOpen={() => setPageSidebarOpen((v) => !v)}
        onOpenPageManager={() => setPageManagerOpen(true)}
        onInsertPdfPages={handleInsertPdfPages}
        onOpenQuestionCrop={() => {
          handleSelectTool("select");
          setQuestionCropOpen(true);
        }}
        onOpenClassroomTools={() => setClassroomToolsOpen((v) => !v)}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        selectedCount={selectedElements.length}
        onDeleteSelected={handleDeleteSelected}
        onOpenSettings={() => {
          setSettingsInitialTab(undefined);
          setSettingsModalOpen(true);
        }}
        onOpenFeedback={() => {
          setSettingsInitialTab("feedback");
          setSettingsModalOpen(true);
        }}
        onOpenFeatureGuide={() => setFeatureGuideOpen(true)}
        onOpenBoardManager={() => {
          handleSelectTool("select");
          setBoardManagerOpen(true);
        }}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onSelectPage={(p) => {
          setYjsCurrentPage(doc, p);
          if (isA4Format) {
            scrollToPage(p);
          }
        }}
        onAddPage={() => {
          const added = addYjsPage(doc);
          if (isA4Format) {
            setTimeout(() => {
              scrollToPage(added.count);
            }, 40);
          }
        }}
        onDeletePage={(p) => {
          if (doc && pageCount > 1) {
            deleteYjsPages(doc, [p]);
          }
        }}
        onReorderPage={(from, to) => {
          if (doc && pageCount > 1) {
            const next = reorderYjsPage(doc, from, to);
            if (isA4Format) {
              setTimeout(() => {
                scrollToPage(next.current);
              }, 40);
            }
          }
        }}
      />
      {renderToolbar(false)}
      {renderCanvas(false)}

      {/* Tool & Feature Instruction Guide Bar */}
      {guideEnabled && (
        <InstructionGuideBar
          guide={activeGuideInfo}
          enabled={guideEnabled}
          onToggleEnabled={toggleGuide}
          isSidebarOpen={pageSidebarOpen}
          isPortrait={isPortrait}
          hasActiveStatusHint={Boolean(statusHint)}
          onClearStatusHint={() => {
            setStatusHint(null);
            setPickedItems([]);
            draftTwoPtRef.current = null;
            setDraftPreviewLine(null);
          }}
        />
      )}

      {/* Continuous A4 Overscroll Hold To Add Page Floating Indicator */}
      {isA4Format && overscrollState.isOverscrolling && (
        <div
          data-testid="overscroll-add-page-indicator"
          data-status={overscrollState.status}
          data-export-skip="true"
          style={{
            position: "fixed",
            bottom: 24,
            left: pageSidebarOpen ? "calc(50% + 70px)" : "50%",
            transform: "translateX(-50%)",
            zIndex: 85,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 18px",
            borderRadius: 9999,
            boxShadow:
              "0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border:
              overscrollState.status === "added"
                ? "1px solid #34d399"
                : "1px solid rgba(255, 255, 255, 0.2)",
            background:
              overscrollState.status === "added"
                ? "rgba(5, 150, 105, 0.95)"
                : "rgba(15, 23, 42, 0.92)",
            color: "#ffffff",
            pointerEvents: "none",
            userSelect: "none",
            transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            fontFamily:
              'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {overscrollState.status === "added" ? (
            <>
              <svg
                width="20"
                height="20"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.8}
                style={{ color: "#a7f3d0" }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: 0.2,
                }}
              >
                Đã thêm trang mới!
              </span>
            </>
          ) : (
            <>
              <div
                style={{
                  position: "relative",
                  width: 22,
                  height: 22,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  style={{ transform: "rotate(-90deg)" }}
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9.5"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.25)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="9.5"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 9.5}
                    strokeDashoffset={
                      2 * Math.PI * 9.5 * (1 - overscrollState.progress)
                    }
                    style={{ transition: "stroke-dashoffset 0.05s linear" }}
                  />
                </svg>
                <span
                  style={{
                    position: "absolute",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#7dd3fc",
                    lineHeight: 1,
                  }}
                >
                  +
                </span>
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "#f8fafc",
                }}
              >
                Giữ để thêm trang mới (
                {Math.round(overscrollState.progress * 100)}%)
              </span>
            </>
          )}
        </div>
      )}

      {/* Fallback Construction Status Hint Pill (when guide is disabled but active construction is in progress) */}
      {statusHint && !guideEnabled && (
        <div
          data-wb-construct-hint="true"
          data-export-skip="true"
          style={{
            position: "fixed",
            top: isPortrait ? 96 : 56,
            left: isPortrait ? "50%" : pageSidebarOpen ? "calc(50% + 70px)" : "50%",
            transform: "translateX(-50%)",
            zIndex: 70,
            background: "#0f172a",
            color: "#ffffff",
            padding: "6px 12px",
            borderRadius: 999,
            fontSize: 12.5,
            fontWeight: 500,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            boxShadow: "0 4px 16px rgba(15, 23, 42, 0.22)",
          }}
        >
          <span>{statusHint}</span>
          <button
            type="button"
            onClick={() => {
              setStatusHint(null);
              setPickedItems([]);
              draftTwoPtRef.current = null;
              setDraftPreviewLine(null);
            }}
            style={{
              border: "none",
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              borderRadius: 999,
              padding: "1px 7px",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Post-Snap Ink-to-Shape Quick Switch & Revert Floating Pill */}
      {lastInkSnap && (
        <div
          data-wb-ink-snap-pill="true"
          data-export-skip="true"
          style={{
            position: "fixed",
            bottom: 18,
            left: isPortrait ? "50%" : pageSidebarOpen ? "calc(50% + 70px)" : "50%",
            transform: "translateX(-50%)",
            zIndex: 72,
            background: "rgba(15, 23, 42, 0.94)",
            backdropFilter: "blur(12px)",
            color: "#ffffff",
            padding: "6px 12px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 500,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.28)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
          }}
        >
          <span style={{ color: "#93c5fd", fontWeight: 600 }}>
            ✨ {lastInkSnap.shapeType === "circle"
              ? "Hình tròn"
              : lastInkSnap.shapeType === "ellipse"
              ? "Hình elip"
              : lastInkSnap.shapeType === "rectangle"
              ? "Hình chữ nhật"
              : lastInkSnap.shapeType === "triangle"
              ? "Tam giác"
              : lastInkSnap.shapeType === "arrow"
              ? "Mũi tên"
              : "Đoạn thẳng"}
          </span>

          {(lastInkSnap.shapeType === "circle" || lastInkSnap.shapeType === "ellipse") &&
            lastInkSnap.rx &&
            lastInkSnap.ry && (
              <button
                type="button"
                data-action="toggle-circle-ellipse"
                onClick={() => {
                  const snap = lastInkSnap;
                  const nextType = snap.shapeType === "circle" ? "ellipse" : "circle";
                  if (nextType === "circle") {
                    const avgR = Number((((snap.rx ?? 1) + (snap.ry ?? 1)) / 2).toFixed(3));
                    dispatcher.dispatch({
                      type: "object.update",
                      params: {
                        id: snap.elementId,
                        props: {
                          radius: { kind: "value", v: avgR },
                          rx: undefined,
                          ry: undefined,
                          rotation: undefined,
                        },
                      },
                    });
                  } else {
                    const rxVal = Number((snap.rx ?? 1.4).toFixed(3));
                    const ryVal = Number(
                      (Math.abs((snap.rx ?? 1.4) - (snap.ry ?? 1.0)) < 0.05
                        ? rxVal * 0.65
                        : (snap.ry ?? 1.0)
                      ).toFixed(3)
                    );
                    dispatcher.dispatch({
                      type: "object.update",
                      params: {
                        id: snap.elementId,
                        props: {
                          radius: { kind: "value", v: Number(((rxVal + ryVal) / 2).toFixed(3)) },
                          rx: rxVal,
                          ry: ryVal,
                          rotation: snap.rotation ?? 0,
                        },
                      },
                    });
                  }
                  setLastInkSnap({ ...snap, shapeType: nextType });
                }}
                style={{
                  border: "1px solid rgba(56, 189, 248, 0.45)",
                  background: "rgba(56, 189, 248, 0.16)",
                  color: "#e0f2fe",
                  borderRadius: 999,
                  padding: "3px 10px",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {lastInkSnap.shapeType === "circle" ? "⬭ Đổi sang Elip" : "⭕ Đổi sang Hình tròn"}
              </button>
            )}

          <button
            type="button"
            data-action="revert-ink-snap"
            onClick={() => {
              const snap = lastInkSnap;
              if (lastInkSnapTimerRef.current) {
                clearTimeout(lastInkSnapTimerRef.current);
                lastInkSnapTimerRef.current = null;
              }
              setLastInkSnap(null);
              dispatcher.batch(() => {
                dispatcher.deleteObjects([snap.elementId]);
                dispatcher.dispatch({
                  type: "ink.stroke",
                  params: {
                    points: snap.rawPoints,
                    pressures: snap.rawPressures,
                    nib: snap.nib,
                    style: snap.style,
                    page: snap.page,
                  },
                });
              });
            }}
            style={{
              border: "none",
              background: "rgba(255, 255, 255, 0.14)",
              color: "#ffffff",
              borderRadius: 999,
              padding: "3px 10px",
              fontSize: 11.5,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            ↩ Giữ nét vẽ tay
          </button>

          <button
            type="button"
            aria-label="Đóng"
            onClick={() => setLastInkSnap(null)}
            style={{
              border: "none",
              background: "transparent",
              color: "#94a3b8",
              fontSize: 12,
              cursor: "pointer",
              padding: "0 4px",
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Flood-Fill Name-Input Helper Strip */}
      {activeTool === "floodFill" && (
        <div
          data-export-skip="true"
          style={{
            position: "fixed",
            bottom: 14,
            left: isPortrait ? "50%" : pageSidebarOpen ? "calc(50% + 70px)" : "50%",
            transform: "translateX(-50%)",
            zIndex: 62,
            background: "#0f172a",
            color: "#ffffff",
            padding: "6px 10px",
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12.5,
            boxShadow: "0 6px 20px rgba(15, 23, 42, 0.25)",
          }}
        >
          <span>Bấm vào trong vùng cần tô</span>
          <input
            data-wb-fill-names="true"
            placeholder="vd: ABC"
            value={fillNamesInput}
            onChange={(e) => setFillNamesInput(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter" && fillNamesInput.trim().length >= 3) {
                const chars = fillNamesInput
                  .trim()
                  .toUpperCase()
                  .split(/\s+|(?=[A-Z])/);
                const pts: Point2D[] = [];
                const ids: string[] = [];
                for (const name of chars) {
                  const ptEl = pageElements.find(
                    (el) =>
                      (el.type === "GeomPoint" || el.type === "Point") &&
                      String(el.props?.name ?? "").toUpperCase() === name
                  );
                  if (ptEl) {
                    const p = hydratedPts.get(ptEl.id);
                    if (p) {
                      pts.push(p);
                      ids.push(ptEl.id);
                    }
                  }
                }
                if (pts.length >= 3) {
                  const polyId = newElId("fillpoly");
                  const embedded: EmbeddedVertex[] = pts.map((pt, i) => ({
                    id: `${polyId}_v${i}`,
                    name: "",
                    x: pt.x,
                    y: pt.y,
                  }));
                  dispatcher.dispatch({
                    type: "object.create",
                    params: {
                      id: polyId,
                      type: "GeomPolygon",
                      style: {
                        stroke: "transparent",
                        fill: fillColor,
                        opacity: 0.35,
                      },
                      props: {
                        vertices: ids.length === pts.length ? ids : embedded.map((v) => v.id),
                        points: embedded,
                      },
                    },
                  });
                  setFillNamesInput("");
                }
              }
            }}
            style={{
              width: 74,
              height: 24,
              borderRadius: 6,
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#ffffff",
              padding: "0 6px",
              fontSize: 12,
            }}
          />
          <button
            type="button"
            onClick={() => handleSelectTool("select")}
            style={{
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              borderRadius: 7,
              padding: "4px 9px",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Thôi tô (✋ Chọn)
          </button>
        </div>
      )}

      {/* Contextual Segment Decoration Bar */}
      {selectedSegment && (
        <div
          data-export-skip="true"
          data-wb-segment-decor-bar="true"
          style={{
            position: "fixed",
            bottom: 64,
            left: pageSidebarOpen ? 152 : 38,
            zIndex: 85,
            maxWidth: `calc(100vw - ${(pageSidebarOpen ? 152 : 38) + 12}px)`,
            transition: "left 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: 10,
            padding: "5px 8px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
            boxShadow: "0 4px 14px rgba(15, 23, 42, 0.12)",
            fontSize: 12,
          }}
        >
          {(
            [
              { kind: "dim", label: "📏 Kích thước", text: "a", defaultSide: 1 as const },
              { kind: "label", label: "🏷 Ghi chữ", text: "cạnh", defaultSide: 1 as const },
              { kind: "ground", label: "▨ Mặt đất", text: "", defaultSide: -1 as const },
              { kind: "water", label: "〰 Mặt nước", text: "", defaultSide: -1 as const },
            ] as const
          ).map((d) => {
            const matchingDecors = attachedSegmentDecors.filter(
              (el) => el.props?.kind === d.kind
            );
            const isActive = matchingDecors.length > 0;
            return (
              <button
                key={d.kind}
                type="button"
                data-decor-kind={d.kind}
                data-active={isActive ? "true" : "false"}
                aria-pressed={isActive}
                title={
                  isActive
                    ? `Bấm để xoá trang trí ${d.label}`
                    : `Thêm trang trí ${d.label}`
                }
                onClick={() => {
                  if (isActive) {
                    const deleteIds = matchingDecors.map((el) => el.id);
                    dispatcher.deleteObjects(deleteIds);
                    if (
                      selectedLineDecor &&
                      deleteIds.includes(selectedLineDecor.id)
                    ) {
                      setSelectedIds([selectedSegment.id]);
                    }
                  } else {
                    dispatcher.dispatch({
                      type: "object.create",
                      params: {
                        type: "LineDecor",
                        props: {
                          target: selectedSegment.id,
                          kind: d.kind,
                          side: d.defaultSide,
                          ...(d.text ? { text: d.text } : {}),
                        },
                      },
                    });
                  }
                }}
                style={{
                  padding: "4px 8px",
                  borderRadius: 6,
                  border: isActive ? "1px solid #3b82f6" : "1px solid #e2e8f0",
                  background: isActive ? "#eff6ff" : "#f8fafc",
                  color: isActive ? "#1d4ed8" : "#1e293b",
                  cursor: "pointer",
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                {d.label}
              </button>
            );
          })}
          {attachedSegmentDecors.length > 0 && (
            <>
              <div
                style={{
                  width: 1,
                  alignSelf: "stretch",
                  background: "#e2e8f0",
                  margin: "2px 0",
                }}
              />
              <button
                type="button"
                data-action="line-decor-flip"
                title="Đảo mặt trang trí giữa mặt trên và mặt dưới đoạn thẳng"
                onClick={() => {
                  const targets = selectedLineDecor
                    ? [selectedLineDecor]
                    : attachedSegmentDecors;
                  dispatcher.batch(() => {
                    for (const decor of targets) {
                      const kindVal = decor.props?.kind as string | undefined;
                      const defSide: 1 | -1 =
                        kindVal === "ground" || kindVal === "water" ? -1 : 1;
                      const curSide: 1 | -1 =
                        decor.props?.side === -1
                          ? -1
                          : decor.props?.side === 1
                            ? 1
                            : defSide;
                      const nextSide: 1 | -1 = curSide === 1 ? -1 : 1;
                      dispatcher.dispatch({
                        type: "object.update",
                        params: {
                          id: decor.id,
                          props: { ...decor.props, side: nextSide },
                        },
                      });
                    }
                  });
                }}
                style={{
                  padding: "4px 8px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  cursor: "pointer",
                  fontWeight: 500,
                }}
              >
                ⇅ Đổi mặt
              </button>
              <button
                type="button"
                data-action="line-decor-clear"
                title="Xoá toàn bộ trang trí trên đoạn thẳng này"
                onClick={() => {
                  dispatcher.deleteObjects(
                    attachedSegmentDecors.map((el) => el.id)
                  );
                  if (selectedLineDecor) {
                    setSelectedIds([selectedSegment.id]);
                  }
                }}
                style={{
                  padding: "4px 8px",
                  borderRadius: 6,
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#dc2626",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                🗑 Xoá trang trí
              </button>
            </>
          )}
        </div>
      )}

      {/* Floating Selection Bar */}
      <SelectionBar
          sidebarOpen={pageSidebarOpen}
          isPortrait={isPortrait}
          selectedCount={selectedElements.length}
          hiddenCount={hiddenCount}
          lockedElements={lockedElements}
          onUnlockElement={handleUnlockElement}
          onUnlockAll={handleUnlockAllLocked}
          onHoverLockedElement={setHoveredLockedId}
          selectedAxes2D={selectedAxes2D}
          selectedAxes3D={
            selectedElements.length === 1 && selectedElements[0].type === "Axes3D"
              ? selectedElements[0]
              : null
          }
          selectedSolidEl={
            selectedElements.length === 1 && selectedElements[0].type === "Solid3D"
              ? selectedElements[0]
              : null
          }
          selectedPoints={selectedPoints}
          selectedMathText={
            selectedElements.length === 1 && selectedElements[0].type === "MathText"
              ? selectedElements[0]
              : null
          }
          onEditMath={() => {
            const mathEl =
              selectedElements.length === 1 && selectedElements[0].type === "MathText"
                ? selectedElements[0]
                : null;
            if (mathEl) handleEditMathElement(mathEl);
          }}
          onSolveEquation={() => {
            const mathEl =
              selectedElements.length === 1 && selectedElements[0].type === "MathText"
                ? selectedElements[0]
                : null;
            if (mathEl && typeof mathEl.props?.latex === "string") {
              handleSolveMathLatex(mathEl.props.latex);
            }
          }}
          selectedSolidSubPart={activeSolidSubPart}
          isSolidFaceFilled={Boolean(
            activeSolidSubPart?.kind === "face" &&
              (byId.get(activeSolidSubPart.solidId)?.props.faceFill as
                | Record<string, string>
                | undefined)?.[activeSolidSubPart.faceKey]
          )}
          isSolidEdgeMeasured={Boolean(
            activeSolidSubPart?.kind === "edge" &&
              (byId.get(activeSolidSubPart.solidId)?.props.edgeMeasures as
                | Record<string, boolean>
                | undefined)?.[activeSolidSubPart.edgeKey]
          )}
          labelScale={labelScale}
          dotScale={dotScale}
          onSolidUnfold={() => {
            const solid =
              selectedElements.length === 1 && selectedElements[0].type === "Solid3D"
                ? selectedElements[0]
                : null;
            if (!solid) return;
            const netRes = computeUnfoldedPolyhedronNet(solid.id, solved3D, pageElements);
            if (netRes && netRes.polygons.length > 0) {
              dispatcher.batch(() => {
                netRes.polygons.forEach((polyEl) => {
                  dispatcher.dispatch({
                    type: "object.create",
                    params: {
                      id: polyEl.id,
                      type: polyEl.type,
                      transform: polyEl.transform,
                      style: polyEl.style,
                      props: polyEl.props,
                    },
                  });
                });
                netRes.points?.forEach((ptEl) => {
                  dispatcher.dispatch({
                    type: "object.create",
                    params: {
                      id: ptEl.id,
                      type: ptEl.type,
                      transform: ptEl.transform,
                      style: ptEl.style,
                      props: ptEl.props,
                    },
                  });
                });
              });
              const ptsCount = netRes.points?.length ?? 0;
              setStatusHint(
                `✓ Đã trải phẳng ${netRes.polygons.length} mặt của khối${ptsCount > 0 ? ` cùng ${ptsCount} điểm đặc biệt` : ""}`
              );
            } else {
              setStatusHint("Không thể trải phẳng khối này (chỉ hỗ trợ hình chóp, lăng trụ, hộp chữ nhật, lập phương)");
            }
          }}
          onSolidSelectWhole={() => setSolidSubSel(null)}
          onSolidFaceFlatten={() => {
            if (activeSolidSubPart?.kind !== "face") return;
            const flat = computeFlattenedFace(
              activeSolidSubPart.vertIds,
              solved3D,
              pageElements,
              { x: 2.2, y: 0 }
            );
            if (!flat) return;
            const polyEl = flat.polygonElement;
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: polyEl.id,
                type: polyEl.type,
                transform: polyEl.transform,
                style: polyEl.style,
                props: polyEl.props,
              },
            });
          }}
          onSolidFaceFill={() => {
            if (activeSolidSubPart?.kind !== "face") return;
            const solid = byId.get(activeSolidSubPart.solidId);
            if (!solid) return;
            const prevFill =
              (solid.props.faceFill as Record<string, string> | undefined) ?? {};
            const nextFill = { ...prevFill };
            if (nextFill[activeSolidSubPart.faceKey]) {
              delete nextFill[activeSolidSubPart.faceKey];
            } else {
              nextFill[activeSolidSubPart.faceKey] =
                fillColor && fillColor !== "none"
                  ? `${fillColor}38`
                  : "rgba(37, 99, 235, 0.22)";
            }
            handleUpdateElementProps(solid.id, { faceFill: nextFill });
          }}
          onSolidFaceExtendPlane={() => {
            if (activeSolidSubPart?.kind !== "face") return;
            const pts2 = activeSolidSubPart.vertIds
              .map((id) => hydratedPts.get(id))
              .filter((p): p is Point2D => Boolean(p));
            if (pts2.length < 3) return;
            const cx = pts2.reduce((s, p) => s + p.x, 0) / pts2.length;
            const cy = pts2.reduce((s, p) => s + p.y, 0) / pts2.length;
            const expanded =
              pts2.length === 3
                ? [
                    pts2[0],
                    pts2[1],
                    {
                      x: pts2[1].x + (pts2[2].x - pts2[0].x),
                      y: pts2[1].y + (pts2[2].y - pts2[0].y),
                    },
                    pts2[2],
                  ].map((p) => ({
                    x: cx + (p.x - cx) * 1.45,
                    y: cy + (p.y - cy) * 1.45,
                  }))
                : pts2.map((p) => ({
                    x: cx + (p.x - cx) * 1.45,
                    y: cy + (p.y - cy) * 1.45,
                  }));
            const polyId = newElId("plane");
            const embedded: EmbeddedVertex[] = expanded.map((p, idx) => ({
              id: `${polyId}_v${idx}`,
              name: "",
              x: p.x,
              y: p.y,
            }));
            dispatcher.dispatch({
              type: "object.create",
              params: {
                id: polyId,
                type: "GeomPolygon",
                transform: { x: 0, y: 0, scale: 1, rotation: 0, z: -1 },
                style: {
                  stroke: "#64748b",
                  fill: "rgba(148, 163, 184, 0.14)",
                  width: 1.5,
                  dash: true,
                },
                props: {
                  vertices: embedded.map((v) => v.id),
                  points: embedded,
                  label: `(${activeSolidSubPart.faceLabel})`,
                },
              },
            });
          }}
          onSolidFaceCenter={() => {
            if (activeSolidSubPart?.kind !== "face") return;
            const refs = activeSolidSubPart.vertIds;
            const pts2 = refs
              .map((id) => hydratedPts.get(id))
              .filter((p): p is Point2D => Boolean(p));
            if (refs.length < 3 || pts2.length === 0) return;
            const cx = pts2.reduce((s, p) => s + p.x, 0) / pts2.length;
            const cy = pts2.reduce((s, p) => s + p.y, 0) / pts2.length;
            const name = getNextPointName(pageElements, ["O", "I", "G", "M"]);
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomPoint",
                transform: { x: cx, y: cy, scale: 1, rotation: 0, z: 0 },
                props: {
                  name,
                  constraint: {
                    kind: "combo",
                    refs,
                    w: refs.map(() => 1 / refs.length),
                  },
                },
              },
            });
            if (res.created?.[0]) {
              setSolidSubSel(null);
              setSelectedIds([res.created[0]]);
            }
          }}
          onSolidEdgeMeasure={() => {
            if (activeSolidSubPart?.kind !== "edge") return;
            const solid = byId.get(activeSolidSubPart.solidId);
            if (!solid) return;
            const prevMeasures =
              (solid.props.edgeMeasures as Record<string, boolean> | undefined) ??
              {};
            handleUpdateElementProps(solid.id, {
              edgeMeasures: {
                ...prevMeasures,
                [activeSolidSubPart.edgeKey]: !prevMeasures[activeSolidSubPart.edgeKey],
              },
            });
          }}
          onSolidEdgeMidpoint={() => {
            if (activeSolidSubPart?.kind !== "edge") return;
            const pA = hydratedPts.get(activeSolidSubPart.aId);
            const pB = hydratedPts.get(activeSolidSubPart.bId);
            if (!pA || !pB) return;
            const mid = midpoint2D(pA, pB);
            const name = getNextPointName(pageElements, ["M", "N", "I", "K"]);
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomPoint",
                transform: { x: mid.x, y: mid.y, scale: 1, rotation: 0, z: 0 },
                props: {
                  name,
                  constraint: {
                    kind: "midpointOf",
                    a: activeSolidSubPart.aId,
                    b: activeSolidSubPart.bId,
                  },
                },
              },
            });
            if (res.created?.[0]) {
              setSolidSubSel(null);
              setSelectedIds([res.created[0]]);
            }
          }}
          onSolidEdgePoint={() => {
            if (activeSolidSubPart?.kind !== "edge") return;
            const pA = hydratedPts.get(activeSolidSubPart.aId);
            const pB = hydratedPts.get(activeSolidSubPart.bId);
            if (!pA || !pB) return;
            const usedTs = new Set(
              pageElements
                .filter(
                  (el) =>
                    el.type === "GeomPoint" &&
                    (el.props?.constraint as { kind?: string; a?: string; b?: string } | undefined)
                      ?.kind === "onLine" &&
                    ((el.props?.constraint as { a?: string; b?: string }).a ===
                      activeSolidSubPart.aId &&
                      (el.props?.constraint as { a?: string; b?: string }).b ===
                        activeSolidSubPart.bId)
                )
                .map((el) =>
                  Number((el.props?.constraint as { t?: number }).t ?? 0.35).toFixed(2)
                )
            );
            const t =
              [0.35, 0.65, 0.25, 0.75, 0.5].find((cand) => !usedTs.has(cand.toFixed(2))) ??
              0.35;
            const pos = { x: pA.x + t * (pB.x - pA.x), y: pA.y + t * (pB.y - pA.y) };
            const name = getNextPointName(pageElements, ["M", "N", "P", "Q"]);
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomPoint",
                transform: { x: pos.x, y: pos.y, scale: 1, rotation: 0, z: 0 },
                props: {
                  name,
                  constraint: {
                    kind: "onLine",
                    a: activeSolidSubPart.aId,
                    b: activeSolidSubPart.bId,
                    t,
                  },
                },
              },
            });
            if (res.created?.[0]) {
              setSolidSubSel(null);
              setSelectedIds([res.created[0]]);
            }
          }}
          onSolidEdgePerpBisector={() => {
            if (activeSolidSubPart?.kind !== "edge") return;
            const pA = hydratedPts.get(activeSolidSubPart.aId);
            const pB = hydratedPts.get(activeSolidSubPart.bId);
            if (!pA || !pB) return;
            const mid = midpoint2D(pA, pB);
            const dx = pB.x - pA.x;
            const dy = pB.y - pA.y;
            const len = Math.hypot(dx, dy) || 1;
            const span = Math.max(1.2, Math.min(len * 0.65, 5.5));
            const nx = -dy / len;
            const ny = dx / len;
            const res = dispatcher.dispatch({
              type: "object.create",
              params: {
                type: "GeomConstruction",
                props: {
                  kind: "perpBisector",
                  sideA: activeSolidSubPart.aId,
                  sideB: activeSolidSubPart.bId,
                  fromPt: { x: mid.x - nx * span, y: mid.y - ny * span },
                  toPt: { x: mid.x + nx * span, y: mid.y + ny * span },
                  sideAPt: pA,
                  sideBPt: pB,
                },
              },
            });
            if (res.created?.[0]) {
              setSolidSubSel(null);
              setSelectedIds([res.created[0]]);
            }
          }}
          onDelete={handleDeleteSelected}
          onDuplicate={handleDuplicateSelected}
          onCopy={handleCopySelected}
          onCut={handleCutSelected}
          onHide={handleHideSelected}
          onUnhideAll={handleUnhideAll}
          onPointRename={() => openPointRename(selectedPoints.map((pt) => pt.id))}
          onPointToggleHideName={() => {
            if (selectedPoints.length === 0) return;
            const allHidden = selectedPoints.every((pt) => pt.props?.hideName === true);
            dispatcher.batch(() => {
              for (const pt of selectedPoints) {
                handleUpdateElementProps(pt.id, { hideName: !allHidden });
              }
            });
          }}
          onPointCycleDot={() => {
            if (selectedPoints.length === 0) return;
            const cur =
              selectedPoints[0].props?.dot === "cross"
                ? "cross"
                : selectedPoints[0].props?.dot === "none"
                ? "none"
                : "dot";
            const next = cur === "dot" ? "cross" : cur === "cross" ? "none" : "dot";
            dispatcher.batch(() => {
              for (const pt of selectedPoints) {
                handleUpdateElementProps(pt.id, { dot: next });
              }
            });
          }}
          onPointChangeDotSize={(delta) => {
            if (selectedPoints.length === 0) return;
            dispatcher.batch(() => {
              for (const pt of selectedPoints) {
                const cur =
                  typeof pt.props?.dotSize === "number" && pt.props.dotSize > 0
                    ? pt.props.dotSize
                    : dotScale;
                const next = Math.max(0.5, Math.min(3.0, Number((cur + delta).toFixed(2))));
                handleUpdateElementProps(pt.id, { dotSize: next });
              }
            });
          }}
          onPointResetDotSize={() => {
            if (selectedPoints.length === 0) return;
            dispatcher.batch(() => {
              for (const pt of selectedPoints) {
                handleUpdateElementProps(pt.id, { dotSize: DEFAULT_DOT_SCALE });
              }
            });
          }}
          onChangeLabelScale={setLabelScale}
          onAxesPlot={() => setPlotDialogOpen(true)}
          onAxesAddPoint={() => setAxesPointDialogOpen(true)}
          onAxesToggleGrid={() => {
            if (!selectedAxes2D) return;
            handleUpdateElementProps(selectedAxes2D.id, {
              grid: selectedAxes2D.props?.grid === false,
            });
          }}
          onAxesToggleTicks={() => {
            if (!selectedAxes2D) return;
            const nextTicks =
              selectedAxes2D.props?.ticks === "pi" ? "int" : "pi";
            handleUpdateElementProps(selectedAxes2D.id, { ticks: nextTicks });
          }}
          onAxesAddVector={() => setAxesVectorDialogOpen(true)}
          onAxes3DAddPoint={() => setAxes3DPointDialogOpen(true)}
          onAxes3DAddVector={() => setAxes3DVectorDialogOpen(true)}
          onAxes3DAddPlane={() => setAxes3DFigureDialogKind("plane")}
          onAxes3DAddLine={() => setAxes3DFigureDialogKind("line")}
          onAxes3DAddSphere={() => setAxes3DFigureDialogKind("sphere")}
          onAxesOpenConic={() => setConicDialogKind("ellipse")}
          onAxesOpenEquation={() => setCurve2dDialogMode("equation")}
          onAxesOpenInequality={() => setCurve2dDialogMode("inequality")}
          onAxesOpenParametric={() => setCurve2dDialogMode("parametric")}
          onAxesOpenSequence={() => setCurve2dDialogMode("sequence")}
          onRotateSelection={(deltaDeg) => {
            if (selectedElements.length === 0) return;
            const bbox = getCompositeBoundingBox(selectedElements, pageElements, viewport.scale);
            const center: Point2D = bbox
              ? { x: bbox.centerX, y: bbox.centerY }
              : {
                  x:
                    selectedElements.reduce((sum, e) => sum + e.transform.x, 0) /
                    selectedElements.length,
                  y:
                    selectedElements.reduce((sum, e) => sum + e.transform.y, 0) /
                    selectedElements.length,
                };

            const rotatedPointIds = new Set<string>();
            const rotateFreePointById = (ptId: unknown) => {
              if (typeof ptId !== "string" || rotatedPointIds.has(ptId)) return;
              const ptEl = byId.get(ptId);
              if (!ptEl || (ptEl.type !== "GeomPoint" && ptEl.type !== "Point")) return;
              const kind = (ptEl.props?.constraint as { kind?: string } | undefined)?.kind ?? "free";
              if (kind !== "free") return;
              rotatedPointIds.add(ptId);
              const p = rotatePointAround(
                { x: ptEl.transform.x, y: ptEl.transform.y },
                center,
                deltaDeg
              );
              dispatcher.dispatch({
                type: "object.update",
                params: {
                  id: ptEl.id,
                  transform: { x: p.x, y: p.y },
                },
              });
            };

            dispatcher.batch(() => {
              for (const el of selectedElements) {
                if (el.type === "Solid3D" || el.type === "Axes3D") {
                  const sProps = el.props as Partial<Solid3DProps>;
                  const curAz = typeof sProps.azimuth === "number" ? sProps.azimuth : 26;
                  const curEl = typeof sProps.elevation === "number" ? sProps.elevation : 17;
                  let nextAz = Math.round(curAz + deltaDeg);
                  while (nextAz > 180) nextAz -= 360;
                  while (nextAz < -180) nextAz += 360;
                  const nextCam = azimuthElevationToCamera(nextAz, curEl);
                  setOrbitCamById((prev) => ({ ...prev, [el.id]: nextCam }));
                  dispatcher.dispatch({
                    type: "object.update",
                    params: {
                      id: el.id,
                      props: { ...el.props, azimuth: nextAz, elevation: curEl },
                    },
                  });
                } else if (el.type === "GeomPoint" || el.type === "Point") {
                  rotateFreePointById(el.id);
                } else if (el.type === "GeomPolygon") {
                  if (Array.isArray(el.props.points)) {
                    const rotatedPts = (el.props.points as EmbeddedVertex[]).map((v) => {
                      const wx = v.x + el.transform.x;
                      const wy = v.y + el.transform.y;
                      const r = rotatePointAround({ x: wx, y: wy }, center, deltaDeg);
                      return {
                        ...v,
                        x: r.x - el.transform.x,
                        y: r.y - el.transform.y,
                      };
                    });
                    dispatcher.dispatch({
                      type: "object.update",
                      params: {
                        id: el.id,
                        props: { ...el.props, points: rotatedPts },
                      },
                    });
                  } else if (Array.isArray(el.props.vertices)) {
                    for (const vid of el.props.vertices) {
                      rotateFreePointById(vid);
                    }
                  }
                } else if (el.type === "GeomCircle") {
                  rotateFreePointById(el.props.center);
                  const rad = el.props.radius as Record<string, unknown> | undefined;
                  if (rad?.kind === "through") {
                    rotateFreePointById(rad.point);
                  }
                  if (el.props.centerPt && typeof el.props.centerPt === "object") {
                    const nextCenter = rotatePointAround(el.props.centerPt as Point2D, center, deltaDeg);
                    dispatcher.dispatch({
                      type: "object.update",
                      params: {
                        id: el.id,
                        props: { ...el.props, centerPt: nextCenter },
                      },
                    });
                  }
                } else if (
                  el.type === "GeomSegment" ||
                  el.type === "GeomVector" ||
                  el.type === "GeomRay" ||
                  (el.type === "GeomLine" && el.props.def === "through")
                ) {
                  rotateFreePointById(el.props.from);
                  rotateFreePointById(el.props.to);
                  const nextProps: Record<string, unknown> = { ...el.props };
                  let changed = false;
                  if (el.props.fromPt && typeof el.props.fromPt === "object") {
                    nextProps.fromPt = rotatePointAround(el.props.fromPt as Point2D, center, deltaDeg);
                    changed = true;
                  }
                  if (el.props.toPt && typeof el.props.toPt === "object") {
                    nextProps.toPt = rotatePointAround(el.props.toPt as Point2D, center, deltaDeg);
                    changed = true;
                  }
                  if (changed) {
                    dispatcher.dispatch({
                      type: "object.update",
                      params: { id: el.id, props: nextProps },
                    });
                  }
                } else if (el.type === "Ink") {
                  const pts = (el.props.points as number[]) || [];
                  const rotatedPoints: number[] = [];
                  for (let i = 0; i + 1 < pts.length; i += 2) {
                    const wx = el.transform.x + pts[i] * el.transform.scale;
                    const wy = el.transform.y + pts[i + 1] * el.transform.scale;
                    const r = rotatePointAround({ x: wx, y: wy }, center, deltaDeg);
                    rotatedPoints.push(r.x, r.y);
                  }
                  dispatcher.dispatch({
                    type: "object.update",
                    params: {
                      id: el.id,
                      transform: { x: 0, y: 0, scale: 1 },
                      props: { ...el.props, points: rotatedPoints },
                    },
                  });
                } else {
                  const r = rotatePointAround({ x: el.transform.x, y: el.transform.y }, center, deltaDeg);
                  dispatcher.dispatch({
                    type: "object.update",
                    params: {
                      id: el.id,
                      transform: {
                        ...el.transform,
                        x: r.x,
                        y: r.y,
                        rotation: Math.round(((el.transform.rotation || 0) + deltaDeg) % 360),
                      },
                    },
                  });
                }
              }
            });
          }}
          onLockSelection={handleLockSelection}
        />

      {/* 3D Orbital Controls Bar */}
      {activeOrbitElement && (
        <OrbitBar
          visible={true}
          isPortrait={isPortrait}
          azimuth={activeOrbitAngles.azimuth}
          elevation={activeOrbitAngles.elevation}
          isAutoSpin={isAutoSpin}
          onChangeAzimuth={(deg) =>
            applyOrbitCamera(
              activeOrbitElement,
              azimuthElevationToCamera(deg, activeOrbitAngles.elevation)
            )
          }
          onChangeElevation={(deg) =>
            applyOrbitCamera(
              activeOrbitElement,
              azimuthElevationToCamera(activeOrbitAngles.azimuth, deg)
            )
          }
          onOrbitDrag={(dx, dy) =>
            applyOrbitCamera(
              activeOrbitElement,
              orbitCamera(activeOrbitCam, -dx * 0.012, dy * 0.012)
            )
          }
          onReset={() => {
            const defCam = defaultCameraForSolid(
              activeOrbitElement.type === "Axes3D"
                ? "axes"
                : ((activeOrbitElement.props as Partial<Solid3DProps>).kind ??
                    "pyramid")
            );
            applyOrbitCamera(activeOrbitElement, defCam);
            setIsAutoSpin(false);
          }}
          onToggleSpin={() => setIsAutoSpin((v) => !v)}
          onDone={() => {
            setIsAutoSpin(false);
            setOrbitActiveId(null);
          }}
        />
      )}

      <WhiteboardOverlays
        activeRoomId={activeRoomId}
        doc={doc}
        dispatcher={dispatcher}
        currentPage={currentPage}
        pageCount={pageCount}
        pageElements={pageElements}
        byId={byId}
        selectedElements={selectedElements}
        selectedAxes2D={selectedAxes2D}
        viewport={viewport}
        currentStyle={currentStyle}
        isA4Format={isA4Format}
        currentBoardConfig={currentBoardConfig}
        getBoardElement={() => containerRef.current}
        getViewCenter={getViewCenter}
        setSelectedIds={setSelectedIds}
        handleSelectTool={handleSelectTool}
        resetToolAfterCreation={resetToolAfterCreation}
        setStatusHint={setStatusHint}
        mathSession={mathSession}
        setMathSession={setMathSession}
        handleSolveMathLatex={handleSolveMathLatex}
        equationModalOpen={equationModalOpen}
        setEquationModalOpen={setEquationModalOpen}
        equationSolution={equationSolution}
        ensureAxes2D={ensureAxes2D}
        ensureAxes3D={ensureAxes3D}
        handleSubmitPlot={handleSubmitPlot}
        plotDialogOpen={plotDialogOpen}
        setPlotDialogOpen={setPlotDialogOpen}
        axesPointDialogOpen={axesPointDialogOpen}
        setAxesPointDialogOpen={setAxesPointDialogOpen}
        axesVectorDialogOpen={axesVectorDialogOpen}
        setAxesVectorDialogOpen={setAxesVectorDialogOpen}
        axes3DPointDialogOpen={axes3DPointDialogOpen}
        setAxes3DPointDialogOpen={setAxes3DPointDialogOpen}
        axes3DVectorDialogOpen={axes3DVectorDialogOpen}
        setAxes3DVectorDialogOpen={setAxes3DVectorDialogOpen}
        axes3DFigureDialogKind={axes3DFigureDialogKind}
        setAxes3DFigureDialogKind={setAxes3DFigureDialogKind}
        curve2dDialogMode={curve2dDialogMode}
        setCurve2dDialogMode={setCurve2dDialogMode}
        conicDialogKind={conicDialogKind}
        setConicDialogKind={setConicDialogKind}
        varTableDialogMode={varTableDialogMode}
        setVarTableDialogMode={setVarTableDialogMode}
        chartDialogOpen={chartDialogOpen}
        setChartDialogOpen={setChartDialogOpen}
        bayesDialogOpen={bayesDialogOpen}
        setBayesDialogOpen={setBayesDialogOpen}
        numberLineDialogOpen={numberLineDialogOpen}
        setNumberLineDialogOpen={setNumberLineDialogOpen}
        pointRenameSession={pointRenameSession}
        setPointRenameSession={setPointRenameSession}
        handleSubmitPointRename={handleSubmitPointRename}
        angleDialog={angleDialog}
        setAngleDialog={setAngleDialog}
        angleDegInput={angleDegInput}
        setAngleDegInput={setAngleDegInput}
        physicsDrawerOpen={physicsDrawerOpen}
        setPhysicsDrawerOpen={setPhysicsDrawerOpen}
        mathDrawerOpen={mathDrawerOpen}
        setMathDrawerOpen={setMathDrawerOpen}
        chemistryDrawerOpen={chemistryDrawerOpen}
        setChemistryDrawerOpen={setChemistryDrawerOpen}
        realWorldDrawerOpen={realWorldDrawerOpen}
        setRealWorldDrawerOpen={setRealWorldDrawerOpen}
        calculatorOpen={calculatorOpen}
        setCalculatorOpen={setCalculatorOpen}
        classroomToolsOpen={classroomToolsOpen}
        setClassroomToolsOpen={setClassroomToolsOpen}
        featureGuideOpen={featureGuideOpen}
        setFeatureGuideOpen={setFeatureGuideOpen}
        pdfManualOpen={pdfManualOpen}
        setPdfManualOpen={setPdfManualOpen}
        onOpenTutorialBoard={handleOpenTutorialBoard}
        onRestoreTutorials={() => restoreTutorialNotebooks()}
        simLauncherOpen={simLauncherOpen}
        setSimLauncherOpen={setSimLauncherOpen}
        activeSim={activeSim}
        simMinimized={simMinimized}
        setSimMinimized={setSimMinimized}
        onLaunchSimSession={handleLaunchSimSession}
        onCloseSimSession={handleCloseSimSession}
        questionCropOpen={questionCropOpen}
        setQuestionCropOpen={setQuestionCropOpen}
        pageManagerOpen={pageManagerOpen}
        setPageManagerOpen={setPageManagerOpen}
        exportPdfModalOpen={exportPdfModalOpen}
        setExportPdfModalOpen={setExportPdfModalOpen}
        laserSettingsOpen={laserSettingsOpen}
        setLaserSettingsOpen={setLaserSettingsOpen}
        laserConfig={laserConfig}
        onUpdateLaserConfig={handleUpdateLaserConfig}
        settingsModalOpen={settingsModalOpen}
        settingsInitialTab={settingsInitialTab}
        closeSettingsModal={() => setSettingsModalOpen(false)}
        toolbarConfig={toolbarConfig}
        onUpdateToolbarConfig={handleUpdateToolbarConfig}
        autoSwitchTarget={autoSwitchTarget}
        onChangeAutoSwitchTarget={(target) => {
          setAutoSwitchTarget(target);
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem("physboard_auto_switch_target", target);
            } catch {
              // Ignore
            }
          }
        }}
        inkToShape={inkToShape}
        onChangeInkToShape={handleToggleInkToShape}
        inkToShapeHoldMs={inkToShapeHoldMs}
        onChangeInkToShapeHoldMs={handleChangeInkToShapeHoldMs}
        penOnlyMode={penOnlyMode}
        onChangePenOnlyMode={handleTogglePenOnly}
        spenConfig={spenConfig}
        onUpdateSPenConfig={handleUpdateSPenConfig}
        onChangeGridEnabled={setGridEnabled}
        guideEnabled={guideEnabled}
        onToggleGuide={toggleGuide}
        labelScale={labelScale}
        onChangeLabelScale={setLabelScale}
        dotScale={dotScale}
        onChangeDotScale={setDotScale}
        shareModalOpen={shareModalOpen}
        setShareModalOpen={setShareModalOpen}
        shareCopied={shareCopied}
        setShareCopied={setShareCopied}
        commandPaletteOpen={commandPaletteOpen}
        setCommandPaletteOpen={setCommandPaletteOpen}
        shortcutMap={shortcutMap}
        onChangeShortcutMap={setShortcutMap}
        executeCommand={executeCommand}
        boardManagerOpen={boardManagerOpen}
        setBoardManagerOpen={setBoardManagerOpen}
        onInsertPdfPages={handleInsertPdfPages}
        openSettingsModal={(tab) => {
          setSettingsInitialTab(tab);
          setSettingsModalOpen(true);
        }}
      />

      {/* Live Coordinate & Zoom HUD */}
      <div
        data-wb-hud="true"
          data-export-skip="true"
          style={{
            position: "fixed",
            bottom: 12,
            right: 12,
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: "rgba(255, 255, 255, 0.92)",
            backdropFilter: "blur(8px)",
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
            padding: "4px 8px",
            fontSize: 11,
            fontFamily: "sans-serif",
            color: "#64748b",
            pointerEvents: "auto",
            zIndex: 40,
            userSelect: "none",
          }}
        >
          {cursorWorld ? (
            <span style={{ fontFamily: "monospace", color: "#94a3b8", fontSize: 10 }}>
              X: {cursorWorld.x.toFixed(1)} | Y: {cursorWorld.y.toFixed(1)} |{" "}
            </span>
          ) : null}

          {isA4Format && (
            <button
              type="button"
              onClick={toggleFitLock}
              style={{
                width: 28,
                height: 28,
                padding: 0,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                background: isFitLocked ? "#dbeafe" : "#f1f5f9",
                color: isFitLocked ? "#1d4ed8" : "#475569",
                border: `1px solid ${isFitLocked ? "#93c5fd" : "#cbd5e1"}`,
                borderRadius: 6,
                fontSize: 13,
                cursor: "pointer",
              }}
              title={
                isFitLocked
                  ? "Đang khóa vừa màn hình (Bấm để mở khóa thu phóng)"
                  : "Tự động vừa màn hình & Khóa thu phóng"
              }
            >
              <span aria-hidden="true">{isFitLocked ? "🔒" : "🔓"}</span>
            </button>
          )}

          {!isFitLocked && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <button
                type="button"
                onClick={zoomOut}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#475569",
                  fontWeight: 700,
                  fontSize: 15,
                  minWidth: 26,
                  minHeight: 28,
                  cursor: "pointer",
                  padding: "0 4px",
                }}
                title="Thu nhỏ"
              >
                −
              </button>
              <button
                type="button"
                onClick={resetView}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#334155",
                  fontWeight: 600,
                  fontSize: 12,
                  minHeight: 28,
                  cursor: "pointer",
                  fontVariantNumeric: "tabular-nums",
                }}
                title="Đặt lại mức thu phóng"
              >
                {Math.round(viewport.scale)}
              </button>
              <button
                type="button"
                onClick={zoomIn}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#475569",
                  fontWeight: 700,
                  fontSize: 15,
                  minWidth: 26,
                  minHeight: 28,
                  cursor: "pointer",
                  padding: "0 4px",
                }}
                title="Phóng to"
              >
                +
              </button>
            </div>
          )}
          {isFitLocked && (
            <span style={{ fontVariantNumeric: "tabular-nums", color: "#64748b", fontSize: 11 }}>
              Zoom: {Math.round(viewport.scale)}
            </span>
          )}
        </div>

    </div>
  );
}
