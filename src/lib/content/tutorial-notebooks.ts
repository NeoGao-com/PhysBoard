import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import {
  type BoardFolder,
  type BoardItem,
  loadBoards,
  loadFolders,
  saveBoards,
  saveFolders,
} from "@/lib/board/board-manager";
import { BOARD_PAGES_YMAP, writePageBoardConfig } from "@/lib/board/board-themes";
import { WhiteboardCommandDispatcher } from "@/lib/canvas/dispatcher";
import { sanitizeRoomId } from "@/lib/canvas/room";
import { buildVarTableFromExpr } from "@/lib/math/math-eval";
import { createOxyzElement, createSolid3DElement } from "@/lib/geometry/geometry3d";

export const TUTORIAL_FOLDER_ID = "folder_physboard_tutorials";
export const TUTORIAL_FOLDER_NAME = "📘 Sổ tay Hướng dẫn & Thực hành mẫu";
export const TUTORIAL_MASTER_ID = "tut_master_guide";
export const TUTORIAL_MASTER_PAGE_COUNT = 12;
export const TUTORIAL_SEED_VERSION_KEY = "physboard_tutorial_seed_v2";

export const LEGACY_TUTORIAL_IDS = [
  "tut_01_basics",
  "tut_02_plane_2d",
  "tut_03_space_3d",
  "tut_04_section_3d",
  "tut_05_oxyz",
  "tut_06_calculus_oxy",
  "tut_07_stats_bayes",
  "tut_08_realworld_stem",
  "tut_09_exam_a4",
] as const;

export const LEGACY_TUTORIAL_PAGE_MAP: Record<string, number> = {
  tut_01_basics: 2,
  tut_02_plane_2d: 4,
  tut_03_space_3d: 5,
  tut_04_section_3d: 6,
  tut_05_oxyz: 7,
  tut_06_calculus_oxy: 8,
  tut_07_stats_bayes: 9,
  tut_08_realworld_stem: 10,
  tut_09_exam_a4: 12,
};

export function resolveTutorialTarget(
  boardOrLegacyId?: string,
  page?: number
): { boardId: string; page: number } {
  let resolvedPage = 1;
  if (typeof page === "number" && Number.isFinite(page)) {
    resolvedPage = Math.max(
      1,
      Math.min(TUTORIAL_MASTER_PAGE_COUNT, Math.floor(page))
    );
  } else if (boardOrLegacyId && boardOrLegacyId in LEGACY_TUTORIAL_PAGE_MAP) {
    resolvedPage = LEGACY_TUTORIAL_PAGE_MAP[boardOrLegacyId];
  }
  return { boardId: TUTORIAL_MASTER_ID, page: resolvedPage };
}

export interface TutorialNotebookDefinition {
  id: string;
  name: string;
  pageCount: number;
  cover: BoardItem["cover"];
  populate: (doc: Y.Doc, dispatcher: WhiteboardCommandDispatcher) => void;
}

interface CardColors {
  title?: string;
  body?: string;
}

function addInstructionCard(
  dispatcher: WhiteboardCommandDispatcher,
  x: number,
  y: number,
  title: string,
  steps: string[],
  locked = true,
  colors?: CardColors
) {
  const esc = (s: string) =>
    s
      .replace(/\\/g, "\\textbackslash{}")
      .replace(/([{}%$&#_])/g, "\\$1");

  const titleColor = colors?.title ?? "#1d4ed8";
  const bodyColor = colors?.body ?? "#334155";

  dispatcher.dispatch({
    type: "object.create",
    params: {
      type: "MathText",
      transform: { x, y, scale: 0.72, rotation: 0, z: 0 },
      style: locked
        ? { stroke: titleColor, locked: true }
        : { stroke: titleColor },
      props: {
        latex: `\\textbf{\\text{${esc(title)}}}`,
        locked,
      },
    },
  });

  steps.forEach((step, idx) => {
    dispatcher.dispatch({
      type: "object.create",
      params: {
        type: "MathText",
        transform: {
          x,
          y: Number((y - 0.52 * (idx + 1)).toFixed(2)),
          scale: 0.58,
          rotation: 0,
          z: 0,
        },
        style: locked
          ? { stroke: bodyColor, locked: true }
          : { stroke: bodyColor },
        props: {
          latex: `\\text{${esc(step)}}`,
          locked,
        },
      },
    });
  });
}

function setBoardPage(
  doc: Y.Doc,
  dispatcher: WhiteboardCommandDispatcher,
  page: number,
  surface: "white" | "greenboard" | "blackboard" | "cream" | "dark",
  pattern: "none" | "grid" | "dots" | "ruled" | "graph"
) {
  dispatcher.setPage(page);
  writePageBoardConfig(doc, page, {
    surface,
    pattern,
    gridSize: "md",
    format: "infinite",
  });
}

export const TUTORIAL_NOTEBOOKS: TutorialNotebookDefinition[] = [
  {
    id: TUTORIAL_MASTER_ID,
    name: "Sổ tay Hướng dẫn & Thực hành PhysBoard Toàn tập (12 trang)",
    pageCount: TUTORIAL_MASTER_PAGE_COUNT,
    cover: {
      kind: "pattern",
      presetId: "grid",
      color: "#2563eb",
      layout: "header",
      sticker: "📘",
    },
    populate: (doc, dispatcher) => {
      // ------------------------------------------------------------------
      // TRANG 1: MỤC LỤC 12 TRANG & THAO TÁC NHANH
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 1, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "📘 TRANG 1/12 — MỤC LỤC SỔ TAY HƯỚNG DẪN PHYSBOARD TOÀN TẬP",
        [
          "• Trang 2: Bút viết, Tẩy S-Pen & Tự nắn hình   |   Trang 3: Điểm, Đoạn, Tròn & Khựng nhẹ số đẹp",
          "• Trang 4: Hình phẳng 2D động & Ký hiệu SGK    |   Trang 5: Không gian 3D, Tách mặt & Trải phẳng",
          "• Trang 6: Thiết diện, Giao tuyến & Khoảng cách |   Trang 7: Hệ trục toạ độ Oxyz (Toán 12)",
          "• Trang 8: Công thức, Giải PT, Đồ thị & BBT     |   Trang 9: Thống kê, Cây Bayes, Venn & Đồ thị",
          "• Trang 10: Thực tế, Toán–Lý–Hoá & Casio 580    |   Trang 11: Thí nghiệm, Lớp học & Phím tắt",
          "• Trang 12: Khổ A4, Chèn/Cắt đề PDF, Xuất PDF & Sao lưu dữ liệu",
        ],
        true
      );

      addInstructionCard(
        dispatcher,
        -7.2,
        0.7,
        "⚡ MẸO THAO TÁC NHANH (MÁY TÍNH & MÁY TÍNH BẢNG)",
        [
          "① Di chuyển & Zoom: Giữ Space + Kéo (hoặc công cụ Bàn tay H); máy tính bảng dùng 2 ngón tay để kéo & thu phóng.",
          "② Sao chép thông minh: Ctrl+C rồi Ctrl+V sẽ dán đúng tại VỊ TRÍ CON TRỎ CHUỘT hiện tại; bấm Ctrl+D để nhân bản nhanh.",
          "③ Tìm nhanh mọi lệnh: Bấm Ctrl+K (hoặc nút Phím tắt ở thanh SỔ TAY) để tìm & gán phím tắt riêng.",
          "④ Kéo thả đổi thứ tự trang: Kéo trực tiếp thumbnail trong thanh SỔ TAY hoặc thẻ trang trong 'Quản lý trang'.",
        ],
        true
      );

      // 2 unlocked sample objects to practice select / copy / paste
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p1_card1",
          type: "MathText",
          transform: { x: -6.8, y: -2.4, scale: 0.85, rotation: 0, z: 1 },
          style: { stroke: "#059669" },
          props: { latex: "\\boxed{\\text{Thử kéo tôi hoặc bấm Ctrl+C rồi Ctrl+V!}}" },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p1_card2",
          type: "MathText",
          transform: { x: 1.5, y: -2.4, scale: 0.85, rotation: 0, z: 1 },
          style: { stroke: "#7c3aed" },
          props: { latex: "\\boxed{\\text{Chọn tôi → bấm Ctrl+D để nhân bản!}}" },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 2: BÚT VIẾT, TẨY S-PEN, TỰ NẮN HÌNH & KHOÁ KHỐI
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 2, "white", "ruled");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "✒️ TRANG 2/12 — BÚT VIẾT, TẨY S-PEN, TỰ NẮN HÌNH & KHOÁ KHỐI",
        [
          "① 6 loại ngòi bút: Bút bi (P), Bút máy thanh đậm (B), Bút chì, Dạ quang, Bút lông & Bút nét đứt.",
          "② Tự nắn hình chuẩn: Viết bằng Bút bi/chì thành đường thẳng, tròn, tam giác rồi GIỮ YÊN đầu bút 0,34s.",
          "③ Tẩy (E) & S-Pen: Giữ nút thân bút S-Pen để tẩy liên tục nhiều nét; bật 'Chỉ bút' để tỳ tay không lem.",
          "④ Laser chỉ bảng & Khoá khối: Dòng hướng dẫn này đã Khoá (🔒) nên bạn tẩy nét đỏ bên dưới không lo mất!",
        ],
        true
      );

      dispatcher.dispatch({
        type: "ink.stroke",
        params: {
          points: [-5.5, 1.3, -4.0, 2.2, -2.5, 1.2, -1.0, 2.1, 0.5, 1.3, 2.0, 2.1],
          pressures: [0.4, 0.75, 0.9, 0.65, 0.8, 0.45],
          nib: "fountain",
          style: { stroke: "#dc2626", width: 3.6 },
        },
      });
      dispatcher.dispatch({
        type: "ink.stroke",
        params: {
          points: [-5.5, -0.5, 3.2, -0.5],
          nib: "highlighter",
          style: { stroke: "#facc15", width: 12, opacity: 0.45 },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p2_hl_text",
          type: "MathText",
          transform: { x: -5.3, y: -0.5, scale: 0.95, rotation: 0, z: 1 },
          style: { stroke: "#0f172a" },
          props: { latex: "\\text{Gạch nổi bật từ khoá bằng Bút dạ quang}" },
        },
      });
      dispatcher.dispatch({
        type: "ink.stroke",
        params: {
          points: [-5.5, -2.0, -2.0, -2.0, 1.5, -2.0],
          nib: "dashed",
          style: { stroke: "#2563eb", width: 2.6, dash: true },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p2_dash_label",
          type: "MathText",
          transform: { x: 2.0, y: -2.0, scale: 0.72, rotation: 0, z: 1 },
          style: { stroke: "#1d4ed8" },
          props: { latex: "\\text{← Nét đứt vẽ tay}" },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 3: ĐIỂM, ĐOẠN THẲNG, ĐƯỜNG TRÒN & KHỰNG NHẸ SỐ ĐẸP
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 3, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "📏 TRANG 3/12 — ĐIỂM, ĐOẠN THẲNG, ĐƯỜNG TRÒN & KHỰNG NHẸ SỐ ĐẸP",
        [
          "① Chấm điểm (.): Tự đánh tên A, B, C...; chọn điểm → bấm A+ / A- trên thanh ngữ cảnh để đổi cỡ nhãn.",
          "② Kéo thả hoặc bấm 2 điểm: Đoạn (L), Nét đứt, Đường thẳng (Shift+L), Tia (R), Vectơ (Shift+V), Tròn (C), Đa giác (Shift+P).",
          "③ Khựng nhẹ số đẹp: Khi kéo gần 1; 1,5; 2; 2,5... nhãn đo sáng XANH NGỌC và khựng nhẹ! Giữ phím Alt để bỏ khựng.",
          "④ Bắt dính thông minh: Kéo sát đỉnh/cạnh có sẵn (trong 24px) sẽ tự nối khít chính xác vào hình gốc.",
        ],
        true
      );

      // Segment of exact length 4
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_seg_a",
          type: "GeomPoint",
          transform: { x: -5.5, y: 1.0, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#2563eb", fill: "#2563eb" },
          props: { name: "A", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_seg_b",
          type: "GeomPoint",
          transform: { x: -1.5, y: 1.0, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#2563eb", fill: "#2563eb" },
          props: { name: "B", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_seg",
          type: "GeomSegment",
          style: { stroke: "#2563eb", width: 2.2 },
          props: { from: "tut_p3_seg_a", to: "tut_p3_seg_b", measure: true },
        },
      });

      // Vector CD
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_vec_c",
          type: "GeomPoint",
          transform: { x: -5.5, y: -1.2, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#7c3aed", fill: "#7c3aed" },
          props: { name: "C", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_vec_d",
          type: "GeomPoint",
          transform: { x: -2.0, y: -0.2, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#7c3aed", fill: "#7c3aed" },
          props: { name: "D", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_vec",
          type: "GeomVector",
          style: { stroke: "#7c3aed", width: 2.2 },
          props: { from: "tut_p3_vec_c", to: "tut_p3_vec_d", measure: true },
        },
      });

      // Circle (O; R = 2)
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_circ_o",
          type: "GeomPoint",
          transform: { x: 3.5, y: 0.2, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#0891b2", fill: "#0891b2" },
          props: { name: "O", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_circ",
          type: "GeomCircle",
          style: { stroke: "#0891b2", width: 2.2 },
          props: { center: "tut_p3_circ_o", radius: { kind: "value", v: 2 } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut_p3_pt_m",
          type: "GeomPoint",
          transform: { x: 5.5, y: 0.2, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#db2777", fill: "#db2777" },
          props: { name: "M", constraint: { kind: "free" } },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 4: HÌNH HỌC PHẲNG 2D ĐỘNG & KÝ HIỆU SGK
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 4, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "📐 TRANG 4/12 — HÌNH HỌC PHẲNG 2D ĐỘNG & KÝ HIỆU SGK",
        [
          "① Chọn (V) → kéo thử đỉnh A của tam giác ABC: Đường cao AH và Trọng tâm G tự động chạy theo!",
          "② Menu 'Hình phẳng ▾': Tam giác vuông/cân/đều, Tứ giác đặc biệt, Trung trực (Alt+T), Vuông góc (Alt+V), Song song (Alt+S).",
          "③ Tâm tam giác: Đường cao (Alt+1), Trung tuyến (Alt+2), Phân giác (Alt+3), Trọng tâm (Alt+G), Trực tâm (Alt+H), Ngoại/Nội tiếp (Alt+O/I).",
          "④ Ký hiệu SGK & Tô màu: Bật/tắt tự vẽ ký hiệu vuông góc/bằng nhau; dùng Thùng sơn (G) tô màu miền kín.",
        ],
        true
      );

      const polyId = "tut4_tri";
      const ptA = { id: `${polyId}_v0`, name: "A", x: -1.0, y: 1.9 };
      const ptB = { id: `${polyId}_v1`, name: "B", x: -3.5, y: -2.2 };
      const ptC = { id: `${polyId}_v2`, name: "C", x: 2.9, y: -2.2 };

      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: polyId,
          type: "GeomPolygon",
          style: { stroke: "#2563eb", fill: "rgba(37,99,235,0.06)", width: 2.2 },
          props: {
            vertices: [ptA.id, ptB.id, ptC.id],
            points: [ptA, ptB, ptC],
            marksEnabled: true,
          },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut4_alt",
          type: "GeomConstruction",
          style: { stroke: "#dc2626", width: 2 },
          props: {
            kind: "altitude",
            from: ptA.id,
            sideA: ptB.id,
            sideB: ptC.id,
            fromPt: { x: ptA.x, y: ptA.y },
            toPt: { x: ptA.x, y: -2.2 },
            sideAPt: { x: ptB.x, y: ptB.y },
            sideBPt: { x: ptC.x, y: ptC.y },
            marksEnabled: true,
          },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut4_centroid",
          type: "GeomPoint",
          transform: {
            x: (ptA.x + ptB.x + ptC.x) / 3,
            y: (ptA.y + ptB.y + ptC.y) / 3,
            scale: 1,
            rotation: 0,
            z: 2,
          },
          style: { stroke: "#16a34a", fill: "#16a34a" },
          props: {
            name: "G",
            constraint: { kind: "centroid", pts: [ptA.id, ptB.id, ptC.id] },
          },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut4_circ_o",
          type: "GeomPoint",
          transform: { x: 5.8, y: -0.2, scale: 1, rotation: 0, z: 2 },
          style: { stroke: "#0891b2", fill: "#0891b2" },
          props: { name: "O", constraint: { kind: "free" } },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut4_circ",
          type: "GeomCircle",
          style: { stroke: "#0891b2", width: 2 },
          props: { center: "tut4_circ_o", radius: { kind: "value", v: 2.1 } },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 5: HÌNH KHÔNG GIAN 3D, XOAY GÓC CHIẾU, TÁCH MẶT & TRẢI PHẲNG
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 5, "white", "dots");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "🧊 TRANG 5/12 — HÌNH KHÔNG GIAN 3D, TÁCH MẶT & TRẢI PHẲNG NET 2D",
        [
          "① Menu 'Không gian ▾': Chèn nhanh Chóp, Hộp, Lập phương, Lăng trụ, Chóp cụt, Hình trụ, Nón, Cầu (tự nét khuất nét đứt).",
          "② Xoay góc chiếu 3D: Bấm Chọn (V) → bấm khối S.ABCD để mở thanh 'Xoay hình 3D' bên phải.",
          "③ Tách mặt phẳng thật: Bấm vào 1 mặt bên (vd SAB) → chọn 'Tách mặt phẳng' để hiện hình phẳng đúng kích thước.",
          "④ Trải phẳng (Net 2D): Chọn Lập phương hoặc Chóp → bấm 'Trải phẳng (Net 2D)' để minh hoạ diện tích xung quanh.",
        ],
        true
      );

      const p5Pyr = createSolid3DElement("pyramid", { x: -4.2, y: -0.9 }, [], {
        id: "tut5_pyr",
        sides: 4,
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p5Pyr.id,
          type: p5Pyr.type,
          transform: p5Pyr.transform,
          style: p5Pyr.style,
          props: p5Pyr.props,
        },
      });
      const p5Cube = createSolid3DElement("cube", { x: 1.2, y: -0.9 }, [p5Pyr], {
        id: "tut5_cube",
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p5Cube.id,
          type: p5Cube.type,
          transform: p5Cube.transform,
          style: p5Cube.style,
          props: p5Cube.props,
        },
      });
      const p5Cyl = createSolid3DElement("cylinder", { x: 5.8, y: -0.9 }, [p5Pyr, p5Cube], {
        id: "tut5_cyl",
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p5Cyl.id,
          type: p5Cyl.type,
          transform: p5Cyl.transform,
          style: p5Cyl.style,
          props: p5Cyl.props,
        },
      });

      // ------------------------------------------------------------------
      // TRANG 6: THIẾT DIỆN, GIAO TUYẾN, GÓC & KHOẢNG CÁCH 3D
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 6, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "▱ TRANG 6/12 — THIẾT DIỆN, GIAO TUYẾN, GÓC & KHOẢNG CÁCH 3D",
        [
          "① Thiết diện: Mở 'Không gian ▾' → 'Thiết diện' → bấm lần lượt 3 điểm M, N, P trên các cạnh bên.",
          "② Giao tuyến & Giao đường–mặt: Chọn 3 điểm mặt (P) và 3 điểm mặt (Q) để tự dựng giao tuyến sắc nét.",
          "③ Hình chiếu & Khoảng cách: Bấm đỉnh S rồi 3 đỉnh đáy A, B, C để hạ đường cao & đo khoảng cách.",
          "④ Mở rộng: Đoạn vuông góc chung, Góc đường–mặt, Góc 2 mặt phẳng & Mặt cầu ngoại tiếp khối đa diện.",
        ],
        true
      );

      const p6Pyr = createSolid3DElement("pyramid", { x: 0, y: -1.0 }, [], {
        id: "tut6_pyr",
        sides: 4,
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p6Pyr.id,
          type: p6Pyr.type,
          transform: p6Pyr.transform,
          style: p6Pyr.style,
          props: p6Pyr.props,
        },
      });
      const p6Pts = (p6Pyr.props.points as Array<{ id: string; name: string; x: number; y: number }>) ?? [];
      const [s6, a6, b6, , d6] = p6Pts;
      if (s6 && a6 && b6 && d6) {
        const mkEdgePt = (id: string, name: string, p1: typeof s6, p2: typeof s6, t: number) => {
          dispatcher.dispatch({
            type: "object.create",
            params: {
              id,
              type: "GeomPoint",
              transform: {
                x: p1.x + (p2.x - p1.x) * t,
                y: p1.y + (p2.y - p1.y) * t,
                scale: 1,
                rotation: 0,
                z: 2,
              },
              style: { stroke: "#dc2626", fill: "#dc2626" },
              props: {
                name,
                constraint: { kind: "onEdge", a: p1.id, b: p2.id, t },
              },
            },
          });
        };
        mkEdgePt("tut6_pt_m", "M", s6, a6, 0.5);
        mkEdgePt("tut6_pt_n", "N", s6, b6, 0.45);
        mkEdgePt("tut6_pt_p", "P", s6, d6, 0.65);
      }

      // ------------------------------------------------------------------
      // TRANG 7: HỆ TRỤC TOẠ ĐỘ KHÔNG GIAN OXYZ (TOÁN 12)
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 7, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "🛰️ TRANG 7/12 — HỆ TRỤC TOẠ ĐỘ KHÔNG GIAN OXYZ (TOÁN 12)",
        [
          "① Bấm Chọn (V) → chọn hệ trục Oxyz để mở thanh tạo nhanh: + Điểm, + Vectơ, Mặt phẳng, Đường thẳng, Mặt cầu.",
          "② Nhập phương trình dạng chuẩn (vd x + y + z - 2 = 0) để vẽ tự động trên đúng hệ trục.",
          "③ Dùng thanh 'Xoay hình 3D' bên phải để quay góc nhìn không gian thuận tiện nhất cho học sinh.",
          "④ Kết hợp với công cụ Điểm / Trung điểm / Khoảng cách để giải nhanh bài toán Oxyz trắc nghiệm.",
        ],
        true
      );

      const p7Axes = createOxyzElement({ x: 0, y: -1.1 }, { id: "tut7_oxyz", size: 4.3 });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p7Axes.id,
          type: p7Axes.type,
          transform: p7Axes.transform,
          style: p7Axes.style,
          props: p7Axes.props,
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut7_plane",
          type: "SpaceFigure",
          transform: { ...p7Axes.transform, z: -1 },
          style: { stroke: "#7c3aed", width: 2 },
          props: {
            axes: p7Axes.id,
            def: { kind: "plane", a: 1, b: 1, c: 1, d: -2 },
            name: "(P): x + y + z - 2 = 0",
            color: "#7c3aed",
          },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 8: CÔNG THỨC LATEX, GIẢI PT, ĐỒ THỊ OXY & BẢNG BIẾN THIÊN
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 8, "white", "graph");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "📈 TRANG 8/12 — CÔNG THỨC, GIẢI PT, ĐỒ THỊ OXY & BẢNG BIẾN THIÊN",
        [
          "① Công thức (T): Nhấp đúp phương trình x² - 5x + 6 = 0 bên dưới để mở hộp thoại Giải PT / Hệ PT.",
          "② Vẽ đồ thị (F): Kéo thanh trượt 'm' để xem đồ thị y = x³ - 3mx + 1 biến đổi trực tiếp theo tham số!",
          "③ Chọn hệ trục Oxy để đổi bước vạch chia số nguyên / bội của π, bật tắt lưới & nhãn trục.",
          "④ Menu 'Hàm số ▾': Tạo nhanh Bảng biến thiên, Bảng xét dấu, Đường tròn lượng giác, Cônic & BPT gạch miền.",
        ],
        true
      );

      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut8_eq",
          type: "MathText",
          transform: { x: -7.2, y: 1.9, scale: 1.0, rotation: 0, z: 1 },
          style: { stroke: "#1d4ed8" },
          props: { latex: "x^2 - 5x + 6 = 0" },
        },
      });
      const p8AxesId = "tut8_oxy";
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: p8AxesId,
          type: "Axes2D",
          transform: { x: -1.4, y: -1.6, scale: 0.88, rotation: 0, z: 0 },
          style: { stroke: "#475569", width: 1.5 },
          props: { size: 4.5, grid: true, ticks: "int", legend: true },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut8_plot",
          type: "Plot",
          transform: { x: -1.4, y: -1.6, scale: 0.88, rotation: 0, z: 1 },
          style: { stroke: "#2563eb", width: 2.4 },
          props: {
            exprLatex: "x^3 - 3*m*x + 1",
            params: [{ name: "m", min: -3, max: 3, step: 0.2, value: 1 }],
            axes: p8AxesId,
            color: "#2563eb",
            marks: { roots: true, extrema: true, yIntercept: true },
          },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut8_slider_m",
          type: "Slider",
          transform: { x: -8.2, y: 0.6, scale: 1, rotation: 0, z: 1 },
          props: { name: "m", min: -3, max: 3, step: 0.2, value: 1 },
        },
      });
      const p8VarData = buildVarTableFromExpr("x^3 - 3x + 1");
      if (!("error" in p8VarData)) {
        dispatcher.dispatch({
          type: "object.create",
          params: {
            id: "tut8_vartable",
            type: "VarTable",
            transform: { x: 3.3, y: 0.9, scale: 0.88, rotation: 0, z: 1 },
            props: { ...p8VarData },
          },
        });
      }

      // ------------------------------------------------------------------
      // TRANG 9: THỐNG KÊ, CÂY XÁC SUẤT BAYES, VENN & ĐỒ THỊ
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 9, "white", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "📊 TRANG 9/12 — THỐNG KÊ, CÂY XÁC SUẤT BAYES, VENN & ĐỒ THỊ",
        [
          "① Menu 'Thống kê ▾': Tạo Biểu đồ cột / tròn / Histogram / Boxplot từ bảng số liệu.",
          "② Xác suất (Toán 12): Chèn nhanh Cây xác suất Bayes, Biểu đồ Venn 2–3 tập & phép đếm Hoán vị / Chỉnh hợp / Tổ hợp.",
          "③ Tập hợp & Đồ thị: Biểu diễn giao/hợp/hiệu trên Trục số và sơ đồ đỉnh–cạnh (Network).",
          "④ Kéo thả hoặc bấm đúp từng mô hình bên dưới để chỉnh sửa số liệu & nhãn hiển thị.",
        ],
        true
      );

      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut9_tree",
          type: "TreeDiagram",
          transform: { x: -7.8, y: 1.5, scale: 0.92, rotation: 0, z: 1 },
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
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut9_venn",
          type: "Venn",
          transform: { x: 0.2, y: 1.0, scale: 0.92, rotation: 0, z: 1 },
          props: { labels: ["A", "B"], universe: "Ω", shade: ["AB"] },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut9_network",
          type: "Network",
          transform: { x: 5.5, y: 1.0, scale: 0.92, rotation: 0, z: 1 },
          props: {
            nodes: [
              { id: "1", label: "A", x: -1.4, y: 1.0 },
              { id: "2", label: "B", x: 1.4, y: 1.0 },
              { id: "3", label: "C", x: 1.4, y: -1.0 },
              { id: "4", label: "D", x: -1.4, y: -1.0 },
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
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut9_numline",
          type: "NumberLine",
          transform: { x: -3.2, y: -3.2, scale: 0.95, rotation: 0, z: 1 },
          props: { set: "(-2; 3] \\cap [0; 5)" },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 10: THỰC TẾ, CÔNG THỨC TOÁN–LÝ–HOÁ & CASIO FX-580VN
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 10, "greenboard", "grid");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "🏞️ TRANG 10/12 — BÀI TOÁN THỰC TẾ, TOÁN · LÝ · HOÁ & CASIO 580",
        [
          "① Nền bảng xanh phấn: Bạn có thể đổi 6 mẫu nền bảng (Trắng, Xanh phấn, Đen, Kem, Tối, Tự chọn) trong Cài đặt.",
          "② Hình Thực tế: Chèn Cây, Toà nhà, Thuyền, Cột cờ... để minh hoạ bài toán lượng giác thực tế sinh động.",
          "③ 3 Ngăn kéo công thức THPT: Toán (57 CT), Vật lý (51 CT + 16 hằng số + đổi đơn vị), Hoá học (45 CT + Bảng tuần hoàn 118 NT).",
          "④ Máy tính Casio fx-580VN: Mở ngay ở góc trên phải để bấm tính trực tiếp khi giảng bài.",
        ],
        true,
        { title: "#fde68a", body: "#f8fafc" }
      );

      const p10A = { id: "tut10_v0", name: "A", x: -1.8, y: 1.4 };
      const p10B = { id: "tut10_v1", name: "B", x: -1.8, y: -2.2 };
      const p10C = { id: "tut10_v2", name: "C", x: 3.0, y: -2.2 };
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut10_tri",
          type: "GeomPolygon",
          style: { stroke: "#fde68a", fill: "rgba(253,230,138,0.12)", width: 2.2 },
          props: { vertices: [p10A.id, p10B.id, p10C.id], points: [p10A, p10B, p10C], marksEnabled: true },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut10_tree",
          type: "RealObject",
          transform: { x: -4.2, y: -0.6, scale: 1.2, rotation: 0, z: 1 },
          props: { icon: "tree", from: "", to: "", width: 1.2 },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut10_math_f",
          type: "MathText",
          transform: { x: 4.0, y: 1.0, scale: 0.9, rotation: 0, z: 1 },
          style: { stroke: "#93c5fd" },
          props: { latex: "\\text{Toán: } \\int_a^b f(x)\\,dx = F(b) - F(a)" },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut10_phys_f",
          type: "MathText",
          transform: { x: 4.0, y: -0.3, scale: 0.9, rotation: 0, z: 1 },
          style: { stroke: "#fde68a" },
          props: { latex: "\\text{Lý: } T = 2\\pi\\sqrt{\\frac{l}{g}},\\quad \\vec{F} = m\\vec{a}" },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut10_chem_f",
          type: "MathText",
          transform: { x: 4.0, y: -1.6, scale: 0.9, rotation: 0, z: 1 },
          style: { stroke: "#86efac" },
          props: { latex: "\\text{Hoá: } n = \\frac{m}{M},\\quad \\text{pH} = -\\log[\\text{H}^+]" },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 11: THÍ NGHIỆM, CÔNG CỤ LỚP HỌC & PHÍM TẮT TUỲ BIẾN
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 11, "cream", "ruled");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "⚗️ TRANG 11/12 — THÍ NGHIỆM, LỚP HỌC, PHÍM TẮT & KÉO THẢ TRANG",
        [
          "① Thí nghiệm mô phỏng (PhET & HTML): Mở nút 'Thí nghiệm' trên thanh công cụ; hỗ trợ thu nhỏ giữ nguyên trạng thái.",
          "② Công cụ Lớp học: Bấm 'Lớp học' ở thanh bên SỔ TAY để dùng Đồng hồ đếm ngược có chuông & Gọi tên ngẫu nhiên.",
          "③ Cửa sổ lệnh & Phím tắt (Ctrl+K): Tìm nhanh không dấu mọi chức năng và bấm 'Gán' để đổi phím tắt theo thói quen.",
          "④ Cài đặt (⚙): Ẩn/hiện các nhóm nút trên thanh công cụ, chỉnh cỡ nút cho máy chiếu & cấu hình nút S-Pen.",
          "⑤ Sắp xếp trang dễ dàng: Kéo thả trực tiếp thumbnail trong thanh SỔ TAY hoặc thẻ trang trong 'Quản lý trang'.",
        ],
        true
      );

      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut11_shortcuts_box",
          type: "MathText",
          transform: { x: -6.8, y: 0.6, scale: 0.85, rotation: 0, z: 1 },
          style: { stroke: "#0f172a" },
          props: {
            latex: "\\boxed{\\text{Phím tắt nhanh: } V\\text{ Chọn} \\cdot P\\text{ Bút} \\cdot E\\text{ Tẩy} \\cdot L\\text{ Đoạn} \\cdot C\\text{ Tròn} \\cdot T\\text{ CT} \\cdot F\\text{ Đồ thị}}",
          },
        },
      });
      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut11_page_box",
          type: "MathText",
          transform: { x: -6.8, y: -0.9, scale: 0.85, rotation: 0, z: 1 },
          style: { stroke: "#1d4ed8" },
          props: {
            latex: "\\boxed{\\text{Điều hướng: PageUp/PageDown Đổi trang} \\cdot \\text{Alt+N Thêm trang} \\cdot \\text{Alt+Enter Toàn màn hình}}",
          },
        },
      });

      // ------------------------------------------------------------------
      // TRANG 12: KHỔ A4, CHÈN & CẮT ĐỀ PDF, XUẤT PDF & SAO LƯU
      // ------------------------------------------------------------------
      setBoardPage(doc, dispatcher, 12, "white", "ruled");
      addInstructionCard(
        dispatcher,
        -7.2,
        4.7,
        "✂️ TRANG 12/12 — KHỔ A4, CHÈN & CẮT ĐỀ PDF, XUẤT PDF & SAO LƯU",
        [
          "① Khổ giấy A4 Dọc/Ngang: Chuyển trong Cài đặt → 'Khổ & Nền bảng'; cuộn giữ đáy trang 0,4s để tự thêm trang A4 mới.",
          "② Chèn PDF: Bấm 'Chèn PDF' ở thanh SỔ TAY — file tự khoá cố định vào giấy (bấm nút 🔒/🔓 để mở khoá di chuyển).",
          "③ Cắt đề từ PDF / Ảnh: Bấm 'Cắt đề' → nạp PDF/Ảnh hoặc dán Ctrl+V → khoanh cắt tay hoặc bấm AI tự tách câu hỏi.",
          "④ Xuất PNG / PDF in ấn: Chọn trang hiện tại, toàn bộ hoặc dải trang (vd 1-3, 5) với nền giấy trắng sạch đẹp.",
          "⑤ Sao lưu & Phản hồi: Xuất file .physbackup.json ở Trang chủ Sổ tay; gặp lỗi bấm 'Báo lỗi' (Zalo: 0853 769 246).",
        ],
        true
      );

      dispatcher.dispatch({
        type: "object.create",
        params: {
          id: "tut12_sample_q",
          type: "MathText",
          transform: { x: -6.8, y: 0.8, scale: 1.0, rotation: 0, z: 1 },
          style: { stroke: "#0f172a" },
          props: {
            latex: "\\text{Câu 1 (Thực hành viết lời giải): Giải phương trình } \\sqrt{2x + 1} = x - 1",
          },
        },
      });
    },
  },
];

async function populateSingleTutorialRoom(
  def: TutorialNotebookDefinition,
  initialPage = 1
): Promise<void> {
  const safeId = sanitizeRoomId(def.id);
  const clampedCur = Math.max(1, Math.min(def.pageCount, Math.floor(initialPage)));
  const ydoc = new Y.Doc();
  const persistence = new IndexeddbPersistence(`whiteboard-v2-${safeId}`, ydoc);
  try {
    await persistence.whenSynced;
    // Clear previous state if restoring
    const objectsArray = ydoc.getArray<Y.Map<unknown>>("objects");
    const boardPagesMap = ydoc.getMap<unknown>(BOARD_PAGES_YMAP);
    ydoc.transact(() => {
      if (objectsArray.length > 0) {
        objectsArray.delete(0, objectsArray.length);
      }
      boardPagesMap.clear();
      const pagesMap = ydoc.getMap<number>("pages");
      pagesMap.set("count", def.pageCount);
      pagesMap.set("cur", 1);
    });
    const dispatcher = new WhiteboardCommandDispatcher({
      doc: ydoc,
      actor: { id: "physboard-guide", name: "PhysBoard Mẫu" },
    });
    def.populate(ydoc, dispatcher);
    const pagesMap = ydoc.getMap<number>("pages");
    ydoc.transact(() => {
      pagesMap.set("count", def.pageCount);
      pagesMap.set("cur", clampedCur);
    });
    await new Promise((r) => setTimeout(r, 70));
  } finally {
    await persistence.destroy().catch(() => {});
    ydoc.destroy();
  }
}

function upsertTutorialCatalogEntries(): BoardItem[] {
  const now = Date.now();
  const folders = loadFolders();
  if (!folders.some((f) => f.id === TUTORIAL_FOLDER_ID)) {
    const tutorialFolder: BoardFolder = {
      id: TUTORIAL_FOLDER_ID,
      name: TUTORIAL_FOLDER_NAME,
      createdAt: now,
      parentId: null,
      color: "#2563eb",
    };
    saveFolders([...folders, tutorialFolder]);
  }

  const legacySet = new Set<string>(LEGACY_TUTORIAL_IDS);
  const existingBoards = loadBoards().filter((b) => !legacySet.has(b.id));
  const boardMap = new Map(existingBoards.map((b) => [b.id, b]));

  for (const def of TUTORIAL_NOTEBOOKS) {
    const prev = boardMap.get(def.id);
    boardMap.set(def.id, {
      id: def.id,
      name: def.name,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
      folderId: TUTORIAL_FOLDER_ID,
      trashed: false,
      favorite: true,
      cover: def.cover,
    });
  }

  const nextBoards = Array.from(boardMap.values());
  saveBoards(nextBoards);
  return nextBoards;
}

let seedInFlight: Promise<boolean> | null = null;

/**
 * Seeds the folder "📘 Sổ tay Hướng dẫn & Thực hành mẫu" with 1 unified
 * 12-page interactive tutorial notebook, automatically removing legacy 9 boards.
 * Never modifies the default active board ("default").
 */
export async function ensureTutorialNotebooksSeeded(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const legacySet = new Set<string>(LEGACY_TUTORIAL_IDS);
  try {
    if (window.localStorage.getItem(TUTORIAL_SEED_VERSION_KEY) === "2") {
      const boards = loadBoards();
      const hasMaster = boards.some((b) => b.id === TUTORIAL_MASTER_ID);
      const hasLegacy = boards.some((b) => legacySet.has(b.id));
      if (hasMaster && !hasLegacy) {
        return false;
      }
    }
  } catch {
    return false;
  }

  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    try {
      upsertTutorialCatalogEntries();
      for (const def of TUTORIAL_NOTEBOOKS) {
        await populateSingleTutorialRoom(def, 1);
      }
      try {
        window.localStorage.setItem(TUTORIAL_SEED_VERSION_KEY, "2");
      } catch {
        // Ignore storage error
      }
      return true;
    } catch {
      return false;
    } finally {
      seedInFlight = null;
    }
  })();

  return seedInFlight;
}

/**
 * Restores the unified 12-page tutorial notebook to its clean initial state,
 * optionally opening a specific target page (1..12) or legacy tutorial ID.
 */
export async function restoreTutorialNotebooks(
  targetBoardId?: string,
  initialPage?: number
): Promise<void> {
  if (typeof window === "undefined") return;
  const target = resolveTutorialTarget(targetBoardId, initialPage);
  upsertTutorialCatalogEntries();
  for (const def of TUTORIAL_NOTEBOOKS) {
    await populateSingleTutorialRoom(def, target.page);
  }
  try {
    window.localStorage.setItem(TUTORIAL_SEED_VERSION_KEY, "2");
  } catch {
    // Ignore storage error
  }
}
