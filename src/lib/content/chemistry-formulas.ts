/**
 * Grade 10–12 (GDPT 2018) Chemistry LaTeX Formula Bank organized by topic,
 * plus widely used exam shortcuts & extended formulas.
 */

import { normalizeVietnameseQuery } from "@/lib/content/physics-formulas";

export type ChemistryTopicCategory =
  | "mol_solution"
  | "atomic_thermochem"
  | "equilibrium_ph"
  | "electrochem"
  | "organic"
  | "conservation";

export interface ChemistryTopicGroupMeta {
  id: ChemistryTopicCategory;
  label: string;
}

export const CHEMISTRY_TOPIC_GROUPS: ReadonlyArray<ChemistryTopicGroupMeta> = [
  { id: "mol_solution", label: "Mol & Dung dịch" },
  { id: "atomic_thermochem", label: "Nguyên tử & Nhiệt hoá" },
  { id: "equilibrium_ph", label: "Cân bằng & pH" },
  { id: "electrochem", label: "Điện hoá & OXH-K" },
  { id: "organic", label: "Hoá hữu cơ" },
  { id: "conservation", label: "Bảo toàn & Giải nhanh" },
];

export interface ChemistryFormulaItem {
  id: string;
  category: ChemistryTopicCategory;
  topic: string;
  name: string;
  latex: string;
  note: string;
  keywords: string[];
}

export const CHEMISTRY_FORMULAS: ReadonlyArray<ChemistryFormulaItem> = [
  // --- MOL & DUNG DỊCH ---
  {
    id: "c_mol",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Công thức tính số mol (n)",
    latex: "n = \\frac{m}{M} = \\frac{V_{\\text{đkc}}}{24{,}79} = \\frac{N}{N_A}",
    note: "ĐKC (25°C, 1 bar): 24,79 L/mol; ĐKTC (0°C, 1 atm): 22,4 L/mol; Nₐ = 6,022×10²³",
    keywords: ["so mol", "khoi luong", "the tich", "dkc", "avogadro"],
  },
  {
    id: "c_tikhoi",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Tỉ khối của chất khí & M trung bình",
    latex: "d_{A/B} = \\frac{M_A}{M_B},\\quad d_{A/\\text{kk}} = \\frac{M_A}{29},\\quad \\overline{M} = \\frac{\\sum m_i}{\\sum n_i}",
    note: "M_kk ≈ 29 g/mol (hỗn hợp ~78% N₂, 21% O₂)",
    keywords: ["ti khoi", "chat khi", "khong khi", "phan tu khoi", "trung binh"],
  },
  {
    id: "c_pct_elem",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Thành phần % khối lượng nguyên tố",
    latex: "\\%m_A = \\frac{x \\cdot M_A}{M_{A_x B_y}} \\cdot 100\\%",
    note: "Dùng lập công thức đơn giản nhất từ phổ nguyên tố",
    keywords: ["phan tram", "khoi luong", "cong thuc don gian"],
  },
  {
    id: "c_nongdo",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Nồng độ phần trăm (C%) & Nồng độ mol (C_M)",
    latex: "C\\% = \\frac{m_{ct}}{m_{dd}} \\cdot 100\\%,\\quad C_M = \\frac{n}{V_{dd}}",
    note: "m_dd = m_ct + m_dm = D · V_dd (V_dd tính bằng lít cho C_M)",
    keywords: ["nong do", "phan tram", "mol", "dung dich"],
  },
  {
    id: "c_lienhe_c",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Liên hệ giữa C_M, C% và khối lượng riêng D",
    latex: "C_M = \\frac{10 \\cdot D \\cdot C\\%}{M},\\quad C\\% = \\frac{C_M \\cdot M}{10 \\cdot D}",
    note: "D tính theo g/mL (hoặc g/cm³), M là khối lượng mol (g/mol)",
    keywords: ["lien he", "nong do", "khoi luong rieng", "doi nong do"],
  },
  {
    id: "c_dilute_cross",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Pha loãng dung dịch & Quy tắc đường chéo",
    latex: "C_1 V_1 = C_2 V_2,\\quad \\frac{m_1}{m_2} = \\frac{|C_2 - C|}{|C - C_1|}",
    note: "Trộn 2 dung dịch (hoặc 2 khí) C₁ < C < C₂ thu nồng độ C",
    keywords: ["pha loang", "duong cheo", "tron dung dich"],
  },
  {
    id: "c_dotan",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Độ tan (S) & Nồng độ dung dịch bão hoà",
    latex: "S = \\frac{m_{ct}}{m_{H_2O}} \\cdot 100,\\quad C\\%_{\\text{bh}} = \\frac{S}{100 + S} \\cdot 100\\%",
    note: "S (g/100g nước) phụ thuộc nhiệt độ",
    keywords: ["do tan", "bao hoa", "ket tinh", "dung dich"],
  },
  {
    id: "c_hieusuat",
    category: "mol_solution",
    topic: "Mol & Dung dịch",
    name: "Hiệu suất phản ứng (H%) & Độ rượu",
    latex: "H\\% = \\frac{n_{\\text{tt}}}{n_{\\text{lt}}} \\cdot 100\\%,\\quad D^{\\circ} = \\frac{V_{C_2H_5OH}}{V_{dd}}\\cdot 100^{\\circ}",
    note: "H%: thuận nhân, nghịch chia; ρ(ethanol) ≈ 0,8 g/mL",
    keywords: ["hieu suat", "do ruou", "ethanol", "phan ung"],
  },

  // --- NGUYÊN TỬ & NHIỆT HOÁ HỌC ---
  {
    id: "c_ntk_tb",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Số khối & Nguyên tử khối trung bình",
    latex: "A = Z + N,\\quad \\overline{A} = \\frac{a_1 A_1 + a_2 A_2 + \\dots + a_n A_n}{100}",
    note: "aᵢ là % số nguyên tử đồng vị thứ i (∑aᵢ = 100%)",
    keywords: ["dong vi", "so khoi", "nguyen tu khoi", "trung binh"],
  },
  {
    id: "c_hat_ben",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Tổng số hạt cơ bản & Điều kiện bền hạt nhân",
    latex: "S = 2Z + N,\\quad 1 \\le \\frac{N}{Z} \\le 1{,}52\\quad (Z \\le 82)",
    note: "Giải nhanh: S/3,5 ≤ Z ≤ S/3 (mở rộng)",
    keywords: ["tong so hat", "proton", "neutron", "electron", "ben"],
  },
  {
    id: "c_radius_rho",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Bán kính & Khối lượng riêng nguyên tử (Mở rộng)",
    latex: "V = \\frac{4}{3}\\pi R^3,\\quad D = \\frac{M}{N_A \\cdot V} \\cdot 0{,}74",
    note: "Mô hình tinh thể đặc khít chiếm 74% thể tích (1 Å = 10⁻⁸ cm)",
    keywords: ["ban kinh nguyen tu", "khoi luong rieng", "dac khit", "mo rong"],
  },
  {
    id: "c_enthalpy_f",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Biến thiên Enthalpy theo nhiệt tạo thành chuẩn",
    latex: "\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{sp}) - \\sum \\Delta_f H^\\circ_{298}(\\text{cđ})",
    note: "ΔrH° < 0: toả nhiệt; ΔrH° > 0: thu nhiệt; đơn chất bền có ΔfH° = 0",
    keywords: ["enthalpy", "nhiet tao thanh", "toa nhiet", "thu nhiet"],
  },
  {
    id: "c_enthalpy_eb",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Biến thiên Enthalpy theo năng lượng liên kết (E_b)",
    latex: "\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{cđ}) - \\sum E_b(\\text{sp})",
    note: "Áp dụng cho phản ứng các chất ở thể khí (chất đầu trừ sản phẩm)",
    keywords: ["enthalpy", "nang luong lien ket", "eb"],
  },
  {
    id: "c_hess_gibbs",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Định luật Hess & Năng lượng tự do Gibbs (Mở rộng)",
    latex: "\\Delta_r G^\\circ = \\Delta_r H^\\circ - T\\Delta_r S^\\circ",
    note: "ΔrG° < 0: phản ứng tự xảy ra; ΔrG° = 0: hệ ở trạng thái cân bằng",
    keywords: ["hess", "gibbs", "entropy", "tu xay ra", "mo rong"],
  },
  {
    id: "c_tocdo",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Tốc độ phản ứng & Định luật tác dụng khối lượng",
    latex: "\\bar{v} = -\\frac{1}{a}\\frac{\\Delta C_A}{\\Delta t} = \\frac{1}{m}\\frac{\\Delta C_M}{\\Delta t},\\quad v = k \\cdot C_A^a C_B^b",
    note: "Cho phản ứng đơn giản aA + bB → mM + nN",
    keywords: ["toc do phan ung", "hang so toc do", "tac dung khoi luong"],
  },
  {
    id: "c_vanthoff",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Quy tắc nhiệt độ Van 't Hoff",
    latex: "\\frac{v_{T_2}}{v_{T_1}} = \\gamma^{\\frac{T_2 - T_1}{10}}",
    note: "γ là hệ số nhiệt độ Van 't Hoff (thường 2 ≤ γ ≤ 4)",
    keywords: ["van t hoff", "he so nhiet do", "toc do phan ung"],
  },
  {
    id: "c_arrhenius",
    category: "atomic_thermochem",
    topic: "Nguyên tử & Nhiệt hoá",
    name: "Phương trình Arrhenius & Bán hủy bậc 1 (Mở rộng)",
    latex: "k = A\\,e^{-E_a/(RT)},\\quad t_{1/2} = \\frac{\\ln 2}{k}",
    note: "Eₐ là năng lượng hoạt hóa (J/mol); k càng lớn phản ứng càng nhanh",
    keywords: ["arrhenius", "nang luong hoat hoa", "ban huy", "mo rong"],
  },

  // --- CÂN BẰNG & pH ---
  {
    id: "c_kc",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Hằng số cân bằng K_C & Liên hệ K_p",
    latex: "K_C = \\frac{[C]^c [D]^d}{[A]^a [B]^b},\\quad K_p = K_C(RT)^{\\Delta n}",
    note: "Δn = (c+d) − (a+b) chỉ tính chất khí; bỏ qua chất rắn/lỏng nguyên chất",
    keywords: ["hang so can bang", "kc", "kp", "thuan nghich"],
  },
  {
    id: "c_ph",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Tích số ion của nước & Công thức pH",
    latex: "[H^+][OH^-] = 10^{-14},\\quad \\text{pH} = -\\lg[H^+],\\quad \\text{pH} + \\text{pOH} = 14",
    note: "25°C: pH < 7 (axit), pH = 7 (trung tính), pH > 7 (bazơ)",
    keywords: ["ph", "poh", "tich so ion", "axit", "bazo"],
  },
  {
    id: "c_dienli",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Độ điện li (α) & Hằng số axit yếu (K_a)",
    latex: "\\alpha = \\frac{n_{\\text{pl}}}{n_0},\\quad K_a = \\frac{\\alpha^2 C}{1 - \\alpha},\\quad [H^+] \\approx \\sqrt{K_a C}",
    note: "Chất điện li yếu: 0 < α < 1; base yếu: [OH⁻] ≈ √(K_b · C)",
    keywords: ["do dien li", "hang so axit", "ostwald", "dien li yeu"],
  },
  {
    id: "c_buffer",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Dung dịch đệm (Henderson–Hasselbalch, Mở rộng)",
    latex: "\\text{pH} = \\text{p}K_a + \\lg\\frac{[A^-]}{[HA]}",
    note: "pKₐ = −lg Kₐ; giữ pH ổn định khi thêm ít acid/base",
    keywords: ["dung dich dem", "henderson", "pka", "mo rong"],
  },
  {
    id: "c_titration",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Chuẩn độ acid – base & Tích số tan K_sp",
    latex: "C_a V_a = C_b V_b,\\quad K_{sp}(A_m B_n) = [A]^{m}[B]^{n}",
    note: "Điểm tương đương: n_H⁺ = n_OH⁻; K_sp dùng xét tạo kết tủa (mở rộng)",
    keywords: ["chuan do", "diem tuong duong", "tich so tan", "ksp"],
  },
  {
    id: "c_khilytuong",
    category: "equilibrium_ph",
    topic: "Cân bằng & pH",
    name: "Phương trình trạng thái khí lý tưởng",
    latex: "P \\cdot V = n \\cdot R \\cdot T",
    note: "R = 0,082 (atm·L)/(mol·K) hoặc 8,314 J/(mol·K); T(K) = t(°C) + 273",
    keywords: ["khi ly tuong", "ap suat", "pv nrt"],
  },

  // --- ĐIỆN HOÁ & OXI HOÁ - KHỬ ---
  {
    id: "c_bte",
    category: "electrochem",
    topic: "Điện hoá & OXH-K",
    name: "Định luật Bảo toàn electron",
    latex: "\\sum n_{e\\text{ nhường}} = \\sum n_{e\\text{ nhận}}",
    note: "Tổng số mol e chất khử nhường bằng tổng số mol e chất oxi hoá nhận",
    keywords: ["bao toan electron", "oxi hoa khu", "nhuong nhan"],
  },
  {
    id: "c_pin",
    category: "electrochem",
    topic: "Điện hoá & OXH-K",
    name: "Suất điện động chuẩn của Pin điện hoá (Galvani)",
    latex: "E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = E^\\circ_{(+)} - E^\\circ_{(-)}",
    note: "Tự xảy ra khi E°_pin > 0; Anode (−) oxi hoá, Cathode (+) khử",
    keywords: ["pin dien hoa", "galvani", "suat dien dong", "the dien cuc"],
  },
  {
    id: "c_nernst",
    category: "electrochem",
    topic: "Điện hoá & OXH-K",
    name: "Phương trình Nernst & ΔG° điện hóa (Mở rộng)",
    latex: "E = E^\\circ + \\frac{0{,}059}{n}\\lg\\frac{[\\text{ox}]}{[\\text{khử}]},\\quad \\Delta_r G^\\circ = -nFE^\\circ_{\\text{pin}}",
    note: "Ở 25°C (298 K); F = 96 500 C/mol",
    keywords: ["nernst", "the dien cuc", "gibbs", "mo rong"],
  },
  {
    id: "c_faraday",
    category: "electrochem",
    topic: "Điện hoá & OXH-K",
    name: "Định luật Faraday về điện phân",
    latex: "m = \\frac{A \\cdot I \\cdot t}{n \\cdot F},\\quad n_e = \\frac{I \\cdot t}{F}",
    note: "F = 96500 C/mol; I (A), t (s), n là số electron trao đổi",
    keywords: ["dien phan", "faraday", "cuong do dong dien", "so mol e"],
  },
  {
    id: "c_hno3_fast",
    category: "electrochem",
    topic: "Điện hoá & OXH-K",
    name: "Tính nhanh KL + HNO₃ (Muối nitrat & n_HNO₃)",
    latex: "n_{HNO_3} = 4n_{NO} + 2n_{NO_2} + 10n_{N_2O} + 12n_{N_2} + 10n_{NH_4NO_3}",
    note: "m_muối nitrat = m_KL + 62·n_e(tạo khí) + 80·n_NH₄NO₃",
    keywords: ["hno3", "muoi nitrat", "tinh nhanh", "kim loai"],
  },

  // --- HOÁ HỮU CƠ ---
  {
    id: "c_homolog",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Công thức chung các dãy đồng đẳng hữu cơ",
    latex: "\\text{Ankan: } C_nH_{2n+2},\\quad \\text{Anken: } C_nH_{2n},\\quad \\text{Ankin: } C_nH_{2n-2},\\quad \\text{Este đ/c: } C_nH_{2n}O_2",
    note: "Ancol no đ/c: CₙH₂ₙ₊₂O; Anđehit/Axit no đ/c: CₙH₂ₙO / CₙH₂ₙO₂",
    keywords: ["dong dang", "ankan", "anken", "ankin", "este", "ancol"],
  },
  {
    id: "c_k_unstat",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Độ bất bão hoà (k) của hợp chất hữu cơ",
    latex: "k = \\frac{2C + 2 - H + N - X}{2} = \\pi + v",
    note: "C_xH_yO_zN_tX_u: k bằng tổng số liên kết π và số vòng (v)",
    keywords: ["do bat bao hoa", "lien ket pi", "vong", "huu co"],
  },
  {
    id: "c_hc_dotchay",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Quan hệ đốt cháy hợp chất hữu cơ",
    latex: "n_{CO_2} - n_{H_2O} = (k - 1) \\cdot n_X,\\quad n_{O_2\\text{ pư}} = n_{CO_2} + \\frac{n_{H_2O} - n_{O(X)}}{2}",
    note: "Ankan (k=0): n_X = n_H₂O − n_CO₂; Anken (k=1): n_CO₂ = n_H₂O",
    keywords: ["dot chay", "hidrocacbon", "ankan", "anken", "ankin"],
  },
  {
    id: "c_add_pi",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Phản ứng cộng H₂ / Br₂ & Quy đổi no",
    latex: "n_{\\text{khí giảm}} = n_{H_2\\text{ pư}},\\quad n_{\\pi} = n_{Br_2\\text{ pư}} + n_{H_2\\text{ pư}}",
    note: "Áp dụng cho hỗn hợp hiđrocacbon không no; bảo toàn m_trước = m_sau",
    keywords: ["cong h2", "cong br2", "pi", "khi giam", "giai nhanh"],
  },
  {
    id: "c_silver_mirror",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Tráng bạc (Aldehyde / Glucose) & Lên men rượu",
    latex: "n_{Ag} = 2n_{RCHO}\\ (4n_{HCHO}),\\quad C_6H_{12}O_6 \\xrightarrow{\\text{men}} 2C_2H_5OH + 2CO_2",
    note: "1 mol Glucose / Fructose → 2 mol Ag; tinh bột (162) → 2 C₂H₅OH",
    keywords: ["trang bac", "glucose", "aldehyde", "len men", "ruou"],
  },
  {
    id: "c_este",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Phản ứng xà phòng hoá Este & Chất béo",
    latex: "m_{\\text{este}} + m_{\\text{kiềm}} = m_{\\text{muối}} + m_{\\text{ancol}},\\quad n_{C_3H_5(OH)_3} = \\frac{1}{3}n_{NaOH}",
    note: "Este đơn chức (không phải phenol): n_NaOH = n_este = n_ancol",
    keywords: ["este", "chat beo", "xa phong hoa", "glixerol"],
  },
  {
    id: "c_fat_br2",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Đốt cháy, cộng Br₂ & Chỉ số chất béo (Mở rộng)",
    latex: "n_{CO_2} - n_{H_2O} = (k - 1)n_{X} = n_{Br_2} + 2n_X",
    note: "Chất béo no có k = 3 (3 nhóm COO); chỉ số acid = mg KOH / g chất béo",
    keywords: ["chat beo", "triglyceride", "chi so acid", "br2", "mo rong"],
  },
  {
    id: "c_peptit",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Thuỷ phân Peptit trong môi trường kiềm / axit",
    latex: "\\text{Peptit } X_n + nNaOH \\rightarrow \\text{Muối} + H_2O,\\quad \\text{Peptit } X_n + (n-1)H_2O + nHCl \\rightarrow \\text{Muối}",
    note: "Số liên kết peptit = n − 1; M(Xₙ) = ∑M(aa) − 18(n−1)",
    keywords: ["peptit", "amino acid", "thuy phan", "protein"],
  },
  {
    id: "c_polymer_amine",
    category: "organic",
    topic: "Hoá hữu cơ",
    name: "Hệ số trùng hợp Polymer & Amine + HCl",
    latex: "n_{\\text{trùng hợp}} = \\frac{M_{\\text{polymer}}}{M_{\\text{monomer}}},\\quad m_{\\text{muối}} = m_{\\text{amine}} + 36{,}5\\,n_{HCl}",
    note: "n_HCl = n_N (amine mạch hở); amino acid: n_HCl = n_NH₂, n_NaOH = n_COOH",
    keywords: ["polymer", "trung hop", "amine", "hcl", "muoi"],
  },

  // --- BẢO TOÀN & GIẢI NHANH ---
  {
    id: "c_btkl",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Định luật Bảo toàn khối lượng & Tăng giảm khối lượng",
    latex: "\\sum m_{\\text{tg}} = \\sum m_{\\text{sp}},\\quad m_{dd\\text{ sau}} = m_{\\text{trước}} - m_{\\downarrow} - m_{\\uparrow}",
    note: "Δm_KL = m_bám − m_tan (dùng giải nhanh KL đẩy muối)",
    keywords: ["bao toan khoi luong", "btkl", "tang giam", "ket tua"],
  },
  {
    id: "c_btnt",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Định luật Bảo toàn nguyên tố (C, H, N, O)",
    latex: "n_C = n_{CO_2},\\quad n_H = 2n_{H_2O},\\quad n_N = 2n_{N_2}",
    note: "Bảo toàn O: n_O(X) + 2n_O₂ = 2n_CO₂ + n_H₂O",
    keywords: ["bao toan nguyen to", "btnt", "carbon", "hidro", "oxi"],
  },
  {
    id: "c_btdt",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Định luật Bảo toàn điện tích (dung dịch ion)",
    latex: "\\sum (n_{\\text{cation}} \\cdot z^+) = \\sum (n_{\\text{anion}} \\cdot z^-)",
    note: "Dung dịch luôn trung hoà về điện; m_muối = ∑m_cation + ∑m_anion",
    keywords: ["bao toan dien tich", "btdt", "ion", "dung dich"],
  },
  {
    id: "c_muoi_axit",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Tính nhanh muối (KL + HCl / H₂SO₄ loãng & đặc)",
    latex: "m_{\\text{muối Cl}} = m_{KL} + 71\\,n_{H_2},\\quad m_{\\text{muối }SO_4} = m_{KL} + 96\\,n_{H_2}",
    note: "Với H₂SO₄ đặc nóng: n_H₂SO₄ = 2n_SO₂ + 4n_S + 5n_H₂S",
    keywords: ["tinh nhanh", "muoi", "kim loai", "hcl", "h2so4"],
  },
  {
    id: "c_co2_alkali",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Giải nhanh CO₂ / SO₂ + dung dịch kiềm (OH⁻)",
    latex: "T = \\frac{n_{OH^-}}{n_{CO_2}},\\quad n_{CO_3^{2-}} = n_{OH^-} - n_{CO_2}\\ (1 < T < 2)",
    note: "T≤1: chỉ HCO₃⁻; T≥2: chỉ CO₃²⁻; n_HCO₃⁻ = 2n_CO₂ − n_OH⁻",
    keywords: ["co2", "so2", "kiem", "muoi cacbonat", "giai nhanh"],
  },
  {
    id: "c_hplus_co3",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Cho từ từ H⁺ vào CO₃²⁻ / HCO₃⁻ (Giải nhanh)",
    latex: "n_{CO_2} = n_{H^+} - n_{CO_3^{2-}}",
    note: "Áp dụng khi n_CO₃²⁻ < n_H⁺ < 2n_CO₃²⁻ + n_HCO₃⁻",
    keywords: ["cho tu tu", "h+", "co3", "hco3", "giai nhanh"],
  },
  {
    id: "c_oh_al",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "OH⁻ + Al³⁺ / Zn²⁺ tạo kết tủa cực đại & hòa tan",
    latex: "n_{OH^-\\min} = 3n_{\\downarrow},\\quad n_{OH^-\\max} = 4n_{Al^{3+}} - n_{\\downarrow}",
    note: "Với Zn²⁺: n_OH⁻ max = 4n_Zn²⁺ − 2n_↓",
    keywords: ["al3+", "zn2+", "oh-", "ket tua", "luong tinh", "giai nhanh"],
  },
  {
    id: "c_fe_oxit",
    category: "conservation",
    topic: "Bảo toàn & Giải nhanh",
    name: "Quy đổi hỗn hợp oxit sắt (Fe, O) & Muối + Acid",
    latex: "3n_{Fe} = 2n_O + n_{e\\text{ nhận}},\\quad m_{\\text{muối Cl}} = m_{\\text{cacbonat}} + 11\\,n_{CO_2}",
    note: "m_Fe = 0,7·m_oxit + 5,6·n_e(nhận) (quy đổi sắt cực nhanh)",
    keywords: ["quy doi", "oxit sat", "fe o", "cacbonat", "giai nhanh"],
  },
];

export function filterChemistryFormulas(
  query: string,
  category: ChemistryTopicCategory | "all"
): ChemistryFormulaItem[] {
  const q = normalizeVietnameseQuery(query);
  return CHEMISTRY_FORMULAS.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (!q) return true;
    const hay = normalizeVietnameseQuery(
      `${item.name} ${item.topic} ${item.note} ${item.keywords.join(" ")}`
    );
    return hay.includes(q);
  });
}
