/**
 * Grade 10–12 (GDPT 2018) Physics LaTeX Formula Bank, Fundamental Constants,
 * and Quick Unit Converter helpers, plus widely used exam shortcuts & extended formulas.
 */

import type {
  PhysicsConstantItem,
  PhysicsFormulaItem,
  PhysicsGrade,
} from "@/types/physics";

export function normalizeVietnameseQuery(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export const PHYSICS_FORMULAS: ReadonlyArray<PhysicsFormulaItem> = [
  // --- LỚP 10 ---
  {
    id: "f10_bdd_v",
    grade: 10,
    topic: "Động học",
    name: "Vận tốc & Quãng đường thẳng BĐĐ",
    latex: "v = v_0 + at,\\quad d = v_0 t + \\frac{1}{2}at^2,\\quad v^2 - v_0^2 = 2ad",
    note: "v₀: m/s, a: m/s², t: s",
    keywords: ["van toc", "gia toc", "quang duong", "thang bdd"],
  },
  {
    id: "f10_rel_vel",
    grade: 10,
    topic: "Động học",
    name: "Cộng vận tốc & Sai số phép đo",
    latex: "\\vec{v}_{1,3} = \\vec{v}_{1,2} + \\vec{v}_{2,3},\\quad \\delta A = \\frac{\\Delta A}{\\overline{A}}\\cdot 100\\%",
    note: "ΔA = ΔĀ + ΔA_dc (sai số ngẫu nhiên + sai số dụng cụ)",
    keywords: ["cong van toc", "sai so", "tuong doi", "tuyet doi"],
  },
  {
    id: "f10_roi",
    grade: 10,
    topic: "Động học",
    name: "Rơi tự do",
    latex: "h = \\frac{1}{2}gt^2,\\quad v = gt = \\sqrt{2gh}",
    note: "g ≈ 9,8 m/s² (hoặc 10 m/s²)",
    keywords: ["roi tu do", "do cao", "trong truong"],
  },
  {
    id: "f10_nem",
    grade: 10,
    topic: "Động học",
    name: "Ném xiên (Tầm xa & Độ cao cực đại)",
    latex: "L = \\frac{v_0^2 \\sin(2\\alpha)}{g},\\quad H_{\\max} = \\frac{v_0^2 \\sin^2\\alpha}{2g}",
    note: "Ném ngang: α = 0, t = √(2h/g), L = v₀√(2h/g)",
    keywords: ["nem xien", "nem ngang", "tam xa", "quy dao"],
  },
  {
    id: "f10_nemngang",
    grade: 10,
    topic: "Động học",
    name: "Phương trình quỹ đạo Ném ngang",
    latex: "y = \\frac{g}{2v_0^2}x^2,\\quad v = \\sqrt{v_0^2 + (gt)^2},\\quad \\tan\\theta = \\frac{gt}{v_0}",
    note: "θ là góc hợp bởi vectơ vận tốc với phương ngang",
    keywords: ["nem ngang", "quy dao", "parabol", "van toc"],
  },
  {
    id: "f10_newton2",
    grade: 10,
    topic: "Động lực học",
    name: "Định luật II Newton & Lực ma sát",
    latex: "\\vec{F}_{\\text{hl}} = m\\vec{a},\\quad F_{ms} = \\mu N",
    note: "Mặt phẳng nghiêng α: N = mg cosα; kéo xuống: mg sinα",
    keywords: ["newton", "luc ma sat", "hop luc", "mat nghieng"],
  },
  {
    id: "f10_hooke_arch",
    grade: 10,
    topic: "Động lực học",
    name: "Định luật Hooke & Lực đẩy Archimedes",
    latex: "F_{\\text{đh}} = k|\\Delta l|,\\quad F_A = \\rho g V_{\\text{chìm}},\\quad p = p_0 + \\rho gh",
    note: "p: áp suất chất lỏng; ρ: khối lượng riêng (kg/m³)",
    keywords: ["hooke", "dan hoi", "archimedes", "ap suat", "chat long"],
  },
  {
    id: "f10_grav",
    grade: 10,
    topic: "Động lực học",
    name: "Vạn vật hấp dẫn & Tốc độ vũ trụ cấp I (Mở rộng)",
    latex: "F_{hd} = G\\frac{m_1 m_2}{r^2},\\quad g = \\frac{GM}{(R+h)^2},\\quad v_1 = \\sqrt{gR} \\approx 7{,}9\\text{ km/s}",
    note: "R là bán kính Trái Đất (~6400 km)",
    keywords: ["hap dan", "ve tinh", "toc do vu tru", "mo rong"],
  },
  {
    id: "f10_moment",
    grade: 10,
    topic: "Tĩnh học",
    name: "Moment lực & Điều kiện cân bằng",
    latex: "M = F\\cdot d,\\quad \\sum M_{\\text{thuận}} = \\sum M_{\\text{ngược}}",
    note: "d: cánh tay đòn (m); ngẫu lực: M = F·d",
    keywords: ["moment", "can bang", "canh tay don", "ngau luc"],
  },
  {
    id: "f10_energy",
    grade: 10,
    topic: "Năng lượng",
    name: "Công, Động năng, Thế năng & Bảo toàn cơ năng",
    latex: "A = Fs\\cos\\alpha,\\quad W_\\text{đ} = \\frac{1}{2}mv^2,\\quad W_t = mgh,\\quad W = W_\\text{đ} + W_t = \\text{const}",
    note: "Định lý động năng: A = ΔWđ",
    keywords: ["cong", "dong nang", "the nang", "co nang", "bao toan"],
  },
  {
    id: "f10_power",
    grade: 10,
    topic: "Năng lượng",
    name: "Công suất & Hiệu suất cơ học",
    latex: "\\mathcal{P} = \\frac{A}{t} = Fv\\cos\\alpha,\\quad H = \\frac{A_{\\text{có ích}}}{A_{\\text{toàn phần}}}\\cdot 100\\%",
    note: "1 W = 1 J/s; 1 kW = 1000 W; 1 hp ≈ 746 W",
    keywords: ["cong suat", "hieu suat", "co hoc"],
  },
  {
    id: "f10_momentum",
    grade: 10,
    topic: "Động lượng",
    name: "Động lượng & Định luật bảo toàn",
    latex: "\\vec{p} = m\\vec{v},\\quad m_1\\vec{v}_1 + m_2\\vec{v}_2 = m_1\\vec{v}_1' + m_2\\vec{v}_2'",
    note: "Xung lượng: F·Δt = Δp; va chạm mềm: v' = (m₁v₁+m₂v₂)/(m₁+m₂)",
    keywords: ["dong luong", "va cham", "xung luong"],
  },
  {
    id: "f10_circular",
    grade: 10,
    topic: "Chuyển động tròn",
    name: "Chuyển động tròn đều & Lực hướng tâm",
    latex: "v = \\omega r = \\frac{2\\pi r}{T},\\quad a_{ht} = \\frac{v^2}{r} = \\omega^2 r,\\quad F_{ht} = m\\omega^2 r",
    note: "ω = 2πf (rad/s); f = 1/T (Hz)",
    keywords: ["tron deu", "huong tam", "toc do goc"],
  },
  {
    id: "f10_density_young",
    grade: 10,
    topic: "Tĩnh học",
    name: "Khối lượng riêng & Biến dạng cơ (Suất Young)",
    latex: "\\rho = \\frac{m}{V},\\quad \\frac{F}{S} = E\\frac{|\\Delta l|}{l_0}",
    note: "E là suất đàn hồi Young (Pa) (mở rộng)",
    keywords: ["khoi luong rieng", "suat young", "bien dang", "mo rong"],
  },

  // --- LỚP 11 ---
  {
    id: "f11_dddh",
    grade: 11,
    topic: "Dao động",
    name: "Phương trình Dao động điều hòa (x, v, a)",
    latex: "x = A\\cos(\\omega t + \\varphi),\\quad v = -\\omega A\\sin(\\omega t + \\varphi),\\quad a = -\\omega^2 x",
    note: "v sớm pha π/2 so với x; a ngược pha x",
    keywords: ["dao dong dieu hoa", "li do", "van toc", "gia toc"],
  },
  {
    id: "f11_doclap",
    grade: 11,
    topic: "Dao động",
    name: "Hệ thức độc lập thời gian & Năng lượng DĐĐH",
    latex: "A^2 = x^2 + \\frac{v^2}{\\omega^2},\\quad \\frac{v^2}{v_{\\max}^2} + \\frac{a^2}{a_{\\max}^2} = 1,\\quad W = \\frac{1}{2}m\\omega^2 A^2",
    note: "v_max = ωA; a_max = ω²A; Wđ + Wt = W",
    keywords: ["doc lap thoi gian", "co nang", "dao dong", "vmax", "amax"],
  },
  {
    id: "f11_conlac",
    grade: 11,
    topic: "Dao động",
    name: "Chu kỳ Con lắc lò xo & Con lắc đơn",
    latex: "T_{lx} = 2\\pi\\sqrt{\\frac{m}{k}},\\quad T_\\text{đơn} = 2\\pi\\sqrt{\\frac{l}{g}},\\quad \\Delta l_0 = \\frac{mg}{k}",
    note: "Con lắc lò xo thẳng đứng: ω = √(g / Δl₀)",
    keywords: ["con lac lo xo", "con lac don", "chu ky", "do gian"],
  },
  {
    id: "f11_force_lx",
    grade: 11,
    topic: "Dao động",
    name: "Lực kéo về & Lực đàn hồi con lắc lò xo",
    latex: "F_{kv} = -kx,\\quad F_{\\text{đh},\\max} = k(\\Delta l_0 + A),\\quad F_{\\text{đh},\\min} = \\begin{cases} 0 & A \\ge \\Delta l_0 \\\\ k(\\Delta l_0 - A) & A < \\Delta l_0 \\end{cases}",
    note: "Lực kéo về luôn hướng về vị trí cân bằng",
    keywords: ["luc keo ve", "luc dan hoi", "con lac lo xo"],
  },
  {
    id: "f11_tonghop",
    grade: 11,
    topic: "Dao động",
    name: "Tổng hợp hai dao động điều hòa cùng tần số",
    latex: "A^2 = A_1^2 + A_2^2 + 2A_1 A_2\\cos\\Delta\\varphi,\\quad \\tan\\varphi = \\frac{A_1\\sin\\varphi_1 + A_2\\sin\\varphi_2}{A_1\\cos\\varphi_1 + A_2\\cos\\varphi_2}",
    note: "Cùng pha: A = A₁+A₂; ngược pha: A = |A₁−A₂|",
    keywords: ["tong hop dao dong", "bien do", "lech pha"],
  },
  {
    id: "f11_song",
    grade: 11,
    topic: "Sóng",
    name: "Bước sóng, Giao thoa sóng & Sóng dừng",
    latex: "\\lambda = vT = \\frac{v}{f},\\quad d_2 - d_1 = k\\lambda,\\quad l = k\\frac{\\lambda}{2}",
    note: "1 đầu cố định – 1 đầu tự do: l = (2k+1)λ/4; Δφ = 2πd/λ",
    keywords: ["buoc song", "song dung", "giao thoa song", "cuc dai"],
  },
  {
    id: "f11_song_pt",
    grade: 11,
    topic: "Sóng",
    name: "Phương trình sóng & Giao thoa (Biên độ, số cực đại)",
    latex: "u_M = A\\cos\\left(\\omega t - \\frac{2\\pi x}{\\lambda}\\right),\\quad A_M = 2A\\left|\\cos\\frac{\\pi(d_2 - d_1)}{\\lambda}\\right|",
    note: "Số cực đại trên AB (2 nguồn cùng pha): −AB/λ < k < AB/λ",
    keywords: ["phuong trinh song", "bien do giao thoa", "so cuc dai"],
  },
  {
    id: "f11_sound",
    grade: 11,
    topic: "Sóng",
    name: "Sóng âm (Cường độ & Mức cường độ âm)",
    latex: "I = \\frac{P}{4\\pi r^2},\\quad L(\\text{dB}) = 10\\lg\\frac{I}{I_0},\\quad L_2 - L_1 = 20\\lg\\frac{r_1}{r_2}",
    note: "I₀ = 10⁻¹² W/m² (ngưỡng nghe ở 1000 Hz) (mở rộng)",
    keywords: ["song am", "cuong do am", "decibel", "mo rong"],
  },
  {
    id: "f11_yang",
    grade: 11,
    topic: "Sóng ánh sáng",
    name: "Giao thoa Y-âng (Khoảng vân & Vị trí vân)",
    latex: "i = \\frac{\\lambda D}{a},\\quad x_s = k\\frac{\\lambda D}{a},\\quad x_t = (k + 0{,}5)\\frac{\\lambda D}{a}",
    note: "λ: μm, a: mm, D: m ⇒ i: mm; vân trùng: k₁λ₁ = k₂λ₂",
    keywords: ["yang", "khoang van", "giao thoa anh sang", "van sang", "trung van"],
  },
  {
    id: "f11_em_wave",
    grade: 11,
    topic: "Sóng ánh sáng",
    name: "Tốc độ sóng điện từ & Bước sóng ánh sáng",
    latex: "c = \\lambda f,\\quad \\lambda_{\\text{trong môi trường}} = \\frac{\\lambda_0}{n},\\quad v = \\frac{c}{n}",
    note: "Ánh sáng khả kiến: 380 nm (tím) → 760 nm (đỏ)",
    keywords: ["song dien tu", "chiet suat", "buoc song", "kha kien"],
  },
  {
    id: "f11_coulomb",
    grade: 11,
    topic: "Điện trường",
    name: "Định luật Cu-lông, Điện trường & Tụ điện",
    latex: "F = k\\frac{|q_1 q_2|}{\\varepsilon r^2},\\quad E = k\\frac{|Q|}{\\varepsilon r^2},\\quad Q = CU,\\quad W = \\frac{1}{2}CU^2",
    note: "k = 9·10⁹ N·m²/C²; W = Q²/(2C) = ½QU",
    keywords: ["cu long", "dien truong", "tu dien", "dien the"],
  },
  {
    id: "f11_elec_work",
    grade: 11,
    topic: "Điện trường",
    name: "Công lực điện, Điện thế & Ghép tụ điện",
    latex: "A_{MN} = qEd = qU_{MN},\\quad E = \\frac{U}{d},\\quad \\frac{1}{C_{nt}} = \\sum \\frac{1}{C_i},\\quad C_{//} = \\sum C_i",
    note: "d = s cosα là hình chiếu độ dịch chuyển dọc theo vectơ E",
    keywords: ["cong luc dien", "hieu dien the", "ghep tu", "noi tiep", "song song"],
  },
  {
    id: "f11_ohm",
    grade: 11,
    topic: "Dòng điện không đổi",
    name: "Định luật Ôm toàn mạch & Công suất",
    latex: "I = \\frac{E}{R_N + r},\\quad U_N = E - Ir,\\quad P = UI = I^2 R,\\quad H = \\frac{R_N}{R_N + r}",
    note: "Công nguồn: A_ng = EIt; P_ng = EI; Joule-Lenz: Q = I²Rt",
    keywords: ["dinh luat om", "toan mach", "suat dien dong", "cong suat", "joule lenz"],
  },
  {
    id: "f11_resistor_src",
    grade: 11,
    topic: "Dòng điện không đổi",
    name: "Điện trở dây dẫn & Ghép nguồn điện",
    latex: "R = \\rho\\frac{l}{S},\\quad R_t = R_0\\big[1 + \\alpha(t - t_0)\\big],\\quad E_{\\text{bộ},nt} = nE,\\quad r_{\\text{bộ},nt} = nr",
    note: "n nguồn giống nhau mắc //: E_bộ = E, r_bộ = r/n",
    keywords: ["dien tro", "dien tro suat", "ghep nguon", "noi tiep", "song song"],
  },
  {
    id: "f11_faraday_el",
    grade: 11,
    topic: "Dòng điện không đổi",
    name: "Định luật Faraday điện phân",
    latex: "m = \\frac{1}{F}\\frac{A}{n}It,\\quad F = 96500\\text{ C/mol}",
    note: "A: nguyên tử khối (g/mol); n: hoá trị ion trao đổi",
    keywords: ["faraday", "dien phan", "dong dien"],
  },

  // --- LỚP 12 & QUANG ---
  {
    id: "f12_nhiet",
    grade: 12,
    topic: "Vật lý nhiệt",
    name: "Nhiệt lượng & Nguyên lý I Nhiệt động lực học",
    latex: "Q = mc\\Delta T,\\quad Q = \\lambda m,\\quad Q = Lm,\\quad \\Delta U = A + Q",
    note: "Q > 0 nhận nhiệt, A > 0 nhận công; Q_thu = Q_tỏa (cân bằng nhiệt)",
    keywords: ["nhiet luong", "nong chay", "hoa hoi", "noi nang", "nhiet dong"],
  },
  {
    id: "f12_temp_scale",
    grade: 12,
    topic: "Vật lý nhiệt",
    name: "Chuyển đổi thang nhiệt độ (C, K, F)",
    latex: "T(\\text{K}) = t(^{\\circ}\\text{C}) + 273{,}15,\\quad t(^{\\circ}\\text{F}) = 1{,}8\\,t(^{\\circ}\\text{C}) + 32",
    note: "ΔT(K) = Δt(°C); 0 K là độ không tuyệt đối",
    keywords: ["thang nhiet do", "kelvin", "celsius", "fahrenheit"],
  },
  {
    id: "f12_khi",
    grade: 12,
    topic: "Khí lý tưởng",
    name: "Phương trình trạng thái Khí lý tưởng & Động học phân tử",
    latex: "pV = nRT,\\quad \\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2},\\quad p = \\frac{1}{3}\\mu m \\overline{v^2},\\quad \\overline{E}_\\text{đ} = \\frac{3}{2}k_B T",
    note: "R = 8,31 J/(mol·K) hoặc 0,082 atm·L/(mol·K)",
    keywords: ["khi ly tuong", "clapeyron", "boyle", "ap suat"],
  },
  {
    id: "f12_dangqt",
    grade: 12,
    topic: "Khí lý tưởng",
    name: "Các đẳng quá trình (Boyle, Charles, Gay-Lussac)",
    latex: "p_1 V_1 = p_2 V_2\\ (T=\\text{const}),\\quad \\frac{V_1}{T_1} = \\frac{V_2}{T_2}\\ (p=\\text{const}),\\quad \\frac{p_1}{T_1} = \\frac{p_2}{T_2}\\ (V=\\text{const})",
    note: "T tính theo thang Kelvin (K); μ = N/V là mật độ phân tử",
    keywords: ["dang nhiet", "dang ap", "dang tich", "boyle", "charles"],
  },
  {
    id: "f12_vrms",
    grade: 12,
    topic: "Khí lý tưởng",
    name: "Tốc độ căn quân phương & Nội năng khí đơn nguyên tử",
    latex: "v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}},\\quad U = \\frac{3}{2}nRT = \\frac{3}{2}pV",
    note: "M là khối lượng mol (kg/mol); công đẳng áp: A = pΔV",
    keywords: ["can quan phuong", "vrms", "noi nang", "khi don nguyen tu", "mo rong"],
  },
  {
    id: "f12_tu",
    grade: 12,
    topic: "Từ trường & Cảm ứng điện từ",
    name: "Lực từ, Từ thông & Suất điện động cảm ứng",
    latex: "F = BIl\\sin\\alpha,\\quad \\Phi = NBS\\cos\\alpha,\\quad e_c = -\\frac{\\Delta\\Phi}{\\Delta t}",
    note: "Lực Lo-ren-xơ: f = |q|vB sinα; R quỹ đạo = mv/(|q|B)",
    keywords: ["luc tu", "tu thong", "faraday", "cam ung dien tu", "lorentz"],
  },
  {
    id: "f12_b_field",
    grade: 12,
    topic: "Từ trường & Cảm ứng điện từ",
    name: "Cảm ứng từ dây thẳng, vòng tròn & ống dây (Mở rộng)",
    latex: "B_{\\text{thẳng}} = 2\\cdot 10^{-7}\\frac{I}{r},\\quad B_{\\text{tròn}} = 2\\pi\\cdot 10^{-7}\\frac{NI}{R},\\quad B_{\\text{ống}} = 4\\pi\\cdot 10^{-7}\\frac{NI}{l}",
    note: "Quy tắc nắm bàn tay phải xác định chiều đường sức từ",
    keywords: ["cam ung tu", "day thang", "ong day", "solenoid", "mo rong"],
  },
  {
    id: "f12_inductance",
    grade: 12,
    topic: "Từ trường & Cảm ứng điện từ",
    name: "Thanh dẫn chuyển động & Hiện tượng Tự cảm",
    latex: "|e_c| = Blv\\sin\\alpha,\\quad e_{tc} = -L\\frac{\\Delta i}{\\Delta t},\\quad W_L = \\frac{1}{2}Li^2",
    note: "Độ tự cảm ống dây dài: L = 4π·10⁻⁷ N²S/l",
    keywords: ["tu cam", "thanh dan", "nang luong tu truong", "do tu cam"],
  },
  {
    id: "f12_transformer",
    grade: 12,
    topic: "Dòng xoay chiều",
    name: "Máy biến áp & Truyền tải điện năng đi xa",
    latex: "\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1},\\quad \\Delta P = \\frac{P^2 R}{U^2\\cos^2\\varphi}",
    note: "Hao phí giảm n² lần khi tăng điện áp truyền tải n lần",
    keywords: ["may bien ap", "truyen tai", "hao phi", "dien ap"],
  },
  {
    id: "f12_rlc",
    grade: 12,
    topic: "Dòng xoay chiều",
    name: "Tổng trở mạch RLC & Hệ số công suất",
    latex: "Z = \\sqrt{R^2 + (Z_L - Z_C)^2},\\quad Z_L = \\omega L,\\quad Z_C = \\frac{1}{\\omega C},\\quad \\cos\\varphi = \\frac{R}{Z}",
    note: "Cộng hưởng: ω²LC = 1, P_max = U²/R; U = U₀/√2; I = I₀/√2",
    keywords: ["xoay chieu", "rlc", "tong tro", "cong huong", "he so cong suat"],
  },
  {
    id: "f12_ac_power",
    grade: 12,
    topic: "Dòng xoay chiều",
    name: "Công suất xoay chiều & Mạch dao động LC",
    latex: "P = UI\\cos\\varphi = I^2 R,\\quad T_{LC} = 2\\pi\\sqrt{LC},\\quad \\lambda = 2\\pi c\\sqrt{LC}",
    note: "W_LC = ½LI₀² = ½CU₀² = Q₀²/(2C)",
    keywords: ["cong suat xoay chieu", "mach lc", "dao dong dien tu"],
  },
  {
    id: "f12_hatnhan",
    grade: 12,
    topic: "Vật lý hạt nhân & Lượng tử",
    name: "Quang điện Einstein, Năng lượng liên kết & Phóng xạ",
    latex: "\\varepsilon = hf = \\frac{hc}{\\lambda},\\quad \\Delta E = \\Delta m\\cdot c^2,\\quad N(t) = N_0 2^{-t/T}",
    note: "1u = 931,5 MeV/c²; R hạt nhân ≈ 1,2·10⁻¹⁵ A^(1/3) m",
    keywords: ["quang dien", "hat nhan", "phong xa", "nang luong lien ket"],
  },
  {
    id: "f12_radioactive",
    grade: 12,
    topic: "Vật lý hạt nhân & Lượng tử",
    name: "Định luật Phóng xạ đầy đủ & Phản ứng hạt nhân",
    latex: "\\Delta N = N_0\\left(1 - 2^{-t/T}\\right),\\quad H(t) = \\lambda N(t) = \\frac{\\ln 2}{T}N(t)",
    note: "ΔE = (m_trước − m_sau)c² = (W_lk sau − W_lk trước)",
    keywords: ["phong xa", "do phong xa", "chu ky ban ra", "phan ung hat nhan"],
  },
  {
    id: "f12_bohr",
    grade: 12,
    topic: "Vật lý hạt nhân & Lượng tử",
    name: "Quang điện ngoài & Mẫu nguyên tử Bo (Mở rộng)",
    latex: "\\frac{hc}{\\lambda} = A + \\frac{1}{2}mv_{0\\max}^2,\\quad r_n = n^2 r_0,\\quad E_n = -\\frac{13{,}6}{n^2}\\text{ (eV)}",
    note: "r₀ = 5,3·10⁻¹¹ m; giới hạn quang điện: λ₀ = hc/A",
    keywords: ["einstein", "bo", "quang dien", "quy dao dung", "mo rong"],
  },
  {
    id: "fopt_thaukinh",
    grade: "optics",
    topic: "Quang hình học",
    name: "Công thức Thấu kính & Độ phóng đại",
    latex: "D = \\frac{1}{f},\\quad \\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d'},\\quad k = -\\frac{d'}{d} = \\frac{\\overline{A'B'}}{\\overline{AB}}",
    note: "f > 0 hội tụ, f < 0 phân kỳ; d' > 0 ảnh thật",
    keywords: ["thau kinh", "tieu cu", "do phong dai", "quang hinh"],
  },
  {
    id: "fopt_snell",
    grade: "optics",
    topic: "Quang hình học",
    name: "Khúc xạ ánh sáng (Snell) & Phản xạ toàn phần",
    latex: "n_1\\sin i = n_2\\sin r,\\quad \\sin i_{gh} = \\frac{n_2}{n_1}\\ (n_1 > n_2)",
    note: "Kính lúp ngắm chừng vô cực: G_∞ = Đ/f (Đ ≈ 25 cm)",
    keywords: ["khuc xa", "snell", "phan xa toan phan", "kinh lup"],
  },

  // --- MỞ RỘNG & GIẢI NHANH ---
  {
    id: "fsh_dddh_s",
    grade: 11,
    topic: "Mở rộng & Giải nhanh",
    name: "Quãng đường lớn nhất & nhỏ nhất trong DĐĐH",
    latex: "S_{\\max} = 2A\\sin\\left(\\frac{\\Delta\\varphi}{2}\\right),\\quad S_{\\min} = 2A\\left(1 - \\cos\\frac{\\Delta\\varphi}{2}\\right)",
    note: "Áp dụng cho Δt < T/2 với Δφ = ω·Δt",
    keywords: ["quang duong lon nhat", "nho nhat", "dddh", "giai nhanh"],
  },
  {
    id: "fsh_pend_accel",
    grade: 11,
    topic: "Mở rộng & Giải nhanh",
    name: "Con lắc đơn chịu lực lạ & Biến thiên chu kì",
    latex: "T' = 2\\pi\\sqrt{\\frac{l}{g_{hd}}},\\quad \\frac{\\Delta T}{T} = \\frac{1}{2}\\alpha\\Delta t + \\frac{h}{R}",
    note: "α: hệ số nở dài; h: độ cao so với mặt đất; g_hd = |g⃗ + a⃗_qt|",
    keywords: ["con lac don", "luc la", "bien thien chu ky", "giai nhanh"],
  },
  {
    id: "fsh_rlc_ext",
    grade: 12,
    topic: "Mở rộng & Giải nhanh",
    name: "Cực trị mạch RLC (R biến thiên, U_Lmax, U_Cmax)",
    latex: "P_{\\max}(R) \\iff R = |Z_L - Z_C|,\\quad U_{L\\max}(C) \\iff Z_C = Z_L,\\quad U_{L\\max}(\\omega) = \\frac{U\\sqrt{R^2 + Z_L^2}}{R}",
    note: "Khi R₁, R₂ cùng công suất: R₁R₂ = (Z_L − Z_C)²; P_max = U²/(2R₀)",
    keywords: ["cuc tri rlc", "ulmax", "ucmax", "pmax", "giai nhanh"],
  },
  {
    id: "fsh_power_max",
    grade: 11,
    topic: "Mở rộng & Giải nhanh",
    name: "Công suất mạch ngoài cực đại (R_N = r)",
    latex: "P_{N\\max} = \\frac{E^2}{4r} \\iff R_N = r,\\quad R_1 R_2 = r^2",
    note: "R₁, R₂ cho cùng công suất mạch ngoài thì R₁R₂ = r²",
    keywords: ["cong suat cuc dai", "mach ngoai", "giai nhanh"],
  },
  {
    id: "fsh_nuc_mom",
    grade: 12,
    topic: "Mở rộng & Giải nhanh",
    name: "Hệ thức Động lượng – Động năng phản ứng hạt nhân",
    latex: "p^2 = 2mK,\\quad m_1 K_1 + m_2 K_2 - 2\\sqrt{m_1 m_2 K_1 K_2}\\cos\\theta = m_3 K_3",
    note: "Hạt α/β phân rã đứng yên: K₁/K₂ = m₂/m₁",
    keywords: ["hat nhan", "dong luong", "dong nang", "phan ra", "giai nhanh"],
  },
  {
    id: "fsh_doppler",
    grade: 11,
    topic: "Mở rộng & Giải nhanh",
    name: "Hiệu ứng Doppler sóng âm (Mở rộng)",
    latex: "f' = f\\frac{v \\pm v_M}{v \\mp v_S}",
    note: "Lại gần: tử (+), mẫu (−); ra xa: tử (−), mẫu (+)",
    keywords: ["doppler", "song am", "tan so", "mo rong"],
  },
];

export const PHYSICS_CONSTANTS: ReadonlyArray<PhysicsConstantItem> = [
  { id: "c_g", name: "Gia tốc trọng trường", symbol: "g", valueText: "9,81 m/s²", latex: "g \\approx 9{,}81\\text{ m/s}^2", keywords: ["trong truong", "g"] },
  { id: "c_G", name: "Hằng số hấp dẫn", symbol: "G", valueText: "6,67 × 10⁻¹¹ N·m²/kg²", latex: "G = 6{,}67\\times 10^{-11}\\text{ N}\\cdot\\text{m}^2/\\text{kg}^2", keywords: ["hap dan", "G"] },
  { id: "c_k", name: "Hằng số Cu-lông", symbol: "k", valueText: "9 × 10⁹ N·m²/C²", latex: "k = 9\\times 10^9\\text{ N}\\cdot\\text{m}^2/\\text{C}^2", keywords: ["cu long", "dien", "k"] },
  { id: "c_eps0", name: "Hằng số điện môi chân không", symbol: "ε₀", valueText: "8,854 × 10⁻¹² F/m", latex: "\\varepsilon_0 = 8{,}854\\times 10^{-12}\\text{ F/m}", keywords: ["dien moi", "epsilon", "chan khong"] },
  { id: "c_mu0", name: "Độ từ thẩm chân không", symbol: "μ₀", valueText: "4π × 10⁻⁷ H/m", latex: "\\mu_0 = 4\\pi\\times 10^{-7}\\text{ H/m}", keywords: ["tu tham", "mu", "tu truong"] },
  { id: "c_e", name: "Điện tích nguyên tố", symbol: "e", valueText: "1,602 × 10⁻¹⁹ C", latex: "e = 1{,}602\\times 10^{-19}\\text{ C}", keywords: ["electron", "dien tich", "e"] },
  { id: "c_me", name: "Khối lượng electron", symbol: "mₑ", valueText: "9,11 × 10⁻³¹ kg", latex: "m_e = 9{,}11\\times 10^{-31}\\text{ kg}", keywords: ["electron", "khoi luong"] },
  { id: "c_mp", name: "Khối lượng proton", symbol: "mₚ", valueText: "1,6726 × 10⁻²⁷ kg", latex: "m_p = 1{,}6726\\times 10^{-27}\\text{ kg}", keywords: ["proton", "khoi luong"] },
  { id: "c_mn", name: "Khối lượng neutron", symbol: "mₙ", valueText: "1,6749 × 10⁻²⁷ kg", latex: "m_n = 1{,}6749\\times 10^{-27}\\text{ kg}", keywords: ["neutron", "khoi luong"] },
  { id: "c_c", name: "Tốc độ ánh sáng chân không", symbol: "c", valueText: "3 × 10⁸ m/s", latex: "c = 3\\times 10^8\\text{ m/s}", keywords: ["anh sang", "chan khong", "c"] },
  { id: "c_h", name: "Hằng số Planck", symbol: "h", valueText: "6,625 × 10⁻³⁴ J·s", latex: "h = 6{,}625\\times 10^{-34}\\text{ J}\\cdot\\text{s}", keywords: ["planck", "luong tu", "h"] },
  { id: "c_R", name: "Hằng số khí lý tưởng", symbol: "R", valueText: "8,31 J/(mol·K)", latex: "R = 8{,}31\\text{ J/(mol}\\cdot\\text{K)}", keywords: ["khi ly tuong", "R"] },
  { id: "c_NA", name: "Số Avogadro", symbol: "Nₐ", valueText: "6,022 × 10²³ mol⁻¹", latex: "N_A = 6{,}022\\times 10^{23}\\text{ mol}^{-1}", keywords: ["avogadro", "mol"] },
  { id: "c_F", name: "Hằng số Faraday", symbol: "F", valueText: "96 500 C/mol", latex: "F = 96500\\text{ C/mol}", keywords: ["faraday", "dien phan"] },
  { id: "c_kB", name: "Hằng số Boltzmann", symbol: "k_B", valueText: "1,38 × 10⁻²³ J/K", latex: "k_B = 1{,}38\\times 10^{-23}\\text{ J/K}", keywords: ["boltzmann", "nhiet"] },
  { id: "c_u", name: "Đơn vị khối lượng nguyên tử", symbol: "1u", valueText: "931,5 MeV/c²", latex: "1\\text{ u} = 1{,}66055\\times 10^{-27}\\text{ kg} = 931{,}5\\text{ MeV}/c^2", keywords: ["hat nhan", "u", "mev"] },
];

export interface UnitConversionSpec {
  id: string;
  label: string;
  fromUnit: string;
  toUnit: string;
  formulaLatex: string;
  reverseFormulaLatex: string;
  convert: (v: number) => number;
  reverse: (v: number) => number;
}

export const PHYSICS_UNIT_CONVERSIONS: ReadonlyArray<UnitConversionSpec> = [
  {
    id: "speed_kmh_ms",
    label: "Vận tốc",
    fromUnit: "km/h",
    toUnit: "m/s",
    formulaLatex: "v(\\text{m/s}) = \\frac{v(\\text{km/h})}{3{,}6}",
    reverseFormulaLatex: "v(\\text{km/h}) = v(\\text{m/s}) \\times 3{,}6",
    convert: (v) => v / 3.6,
    reverse: (v) => v * 3.6,
  },
  {
    id: "temp_c_k",
    label: "Nhiệt độ",
    fromUnit: "°C",
    toUnit: "K",
    formulaLatex: "T(\\text{K}) = t(^{\\circ}\\text{C}) + 273{,}15",
    reverseFormulaLatex: "t(^{\\circ}\\text{C}) = T(\\text{K}) - 273{,}15",
    convert: (v) => v + 273.15,
    reverse: (v) => v - 273.15,
  },
  {
    id: "energy_ev_j",
    label: "Năng lượng",
    fromUnit: "eV",
    toUnit: "J",
    formulaLatex: "E(\\text{J}) = E(\\text{eV}) \\times 1{,}602\\times 10^{-19}",
    reverseFormulaLatex: "E(\\text{eV}) = \\frac{E(\\text{J})}{1{,}602\\times 10^{-19}}",
    convert: (v) => v * 1.602e-19,
    reverse: (v) => v / 1.602e-19,
  },
  {
    id: "ang_rpm_rads",
    label: "Tốc độ góc",
    fromUnit: "vòng/phút",
    toUnit: "rad/s",
    formulaLatex: "\\omega(\\text{rad/s}) = \\frac{2\\pi \\cdot n}{60}",
    reverseFormulaLatex: "n(\\text{vòng/phút}) = \\frac{60 \\cdot \\omega}{2\\pi}",
    convert: (v) => (v * 2 * Math.PI) / 60,
    reverse: (v) => (v * 60) / (2 * Math.PI),
  },
  {
    id: "mass_u_mev",
    label: "Năng lượng nghỉ",
    fromUnit: "u",
    toUnit: "MeV/c²",
    formulaLatex: "1\\text{ u} = 931{,}5\\text{ MeV}/c^2",
    reverseFormulaLatex: "m(\\text{u}) = \\frac{E(\\text{MeV}/c^2)}{931{,}5}",
    convert: (v) => v * 931.5,
    reverse: (v) => v / 931.5,
  },
  {
    id: "press_atm_pa",
    label: "Áp suất",
    fromUnit: "atm",
    toUnit: "Pa",
    formulaLatex: "p(\\text{Pa}) = p(\\text{atm}) \\times 1{,}01325\\times 10^5",
    reverseFormulaLatex: "p(\\text{atm}) = \\frac{p(\\text{Pa})}{1{,}01325\\times 10^5}",
    convert: (v) => v * 1.01325e5,
    reverse: (v) => v / 1.01325e5,
  },
];

export type PhysicsTopicCategory =
  | "mechanics"
  | "waves"
  | "electromagnetism"
  | "thermal"
  | "optics_quantum"
  | "shortcuts";

export const PHYSICS_TOPIC_GROUPS: ReadonlyArray<{
  id: PhysicsTopicCategory;
  label: string;
}> = [
  { id: "mechanics", label: "Cơ học" },
  { id: "waves", label: "Dao động & Sóng" },
  { id: "electromagnetism", label: "Điện & Từ" },
  { id: "thermal", label: "Nhiệt & Khí lý tưởng" },
  { id: "optics_quantum", label: "Quang & Hạt nhân" },
  { id: "shortcuts", label: "Mở rộng & Giải nhanh" },
];

const PHYSICS_TOPIC_MAP: Record<string, PhysicsTopicCategory> = {
  "Động học": "mechanics",
  "Động lực học": "mechanics",
  "Tĩnh học": "mechanics",
  "Năng lượng": "mechanics",
  "Động lượng": "mechanics",
  "Chuyển động tròn": "mechanics",
  "Dao động": "waves",
  "Sóng": "waves",
  "Sóng ánh sáng": "waves",
  "Điện trường": "electromagnetism",
  "Dòng điện không đổi": "electromagnetism",
  "Từ trường & Cảm ứng điện từ": "electromagnetism",
  "Dòng xoay chiều": "electromagnetism",
  "Vật lý nhiệt": "thermal",
  "Khí lý tưởng": "thermal",
  "Quang hình học": "optics_quantum",
  "Vật lý hạt nhân & Lượng tử": "optics_quantum",
  "Mở rộng & Giải nhanh": "shortcuts",
};

export function getPhysicsTopicCategory(
  item: PhysicsFormulaItem
): PhysicsTopicCategory {
  return PHYSICS_TOPIC_MAP[item.topic] ?? "mechanics";
}

export function filterPhysicsFormulas(
  query: string,
  grade: PhysicsGrade | "all"
): PhysicsFormulaItem[] {
  const nq = normalizeVietnameseQuery(query);
  return PHYSICS_FORMULAS.filter((f) => {
    if (grade !== "all" && f.grade !== grade) return false;
    if (!nq) return true;
    const hay = normalizeVietnameseQuery(
      `${f.name} ${f.topic} ${f.note} ${f.keywords.join(" ")}`
    );
    return hay.includes(nq);
  });
}
