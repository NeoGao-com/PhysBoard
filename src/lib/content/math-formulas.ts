/**
 * Grade 10–12 (GDPT 2018) Math LaTeX Formula Bank organized by topic,
 * plus widely used exam shortcuts & extended formulas.
 */

import { normalizeVietnameseQuery } from "@/lib/content/physics-formulas";

export type MathTopicCategory =
  | "algebra"
  | "trig"
  | "calculus"
  | "geometry2d"
  | "geometry3d"
  | "stats"
  | "shortcuts";

export interface MathTopicGroupMeta {
  id: MathTopicCategory;
  label: string;
}

export const MATH_TOPIC_GROUPS: ReadonlyArray<MathTopicGroupMeta> = [
  { id: "algebra", label: "Đại số & PT" },
  { id: "trig", label: "Lượng giác" },
  { id: "calculus", label: "Giải tích" },
  { id: "geometry2d", label: "Hình học 2D & Oxy" },
  { id: "geometry3d", label: "Không gian & Oxyz" },
  { id: "stats", label: "Tổ hợp & Xác suất" },
  { id: "shortcuts", label: "Mở rộng & Giải nhanh" },
];

export interface MathFormulaItem {
  id: string;
  category: MathTopicCategory;
  topic: string;
  name: string;
  latex: string;
  note: string;
  keywords: string[];
}

export const MATH_FORMULAS: ReadonlyArray<MathFormulaItem> = [
  // --- ĐẠI SỐ & PHƯƠNG TRÌNH ---
  {
    id: "m_hdt",
    category: "algebra",
    topic: "Đại số & PT",
    name: "7 Hằng đẳng thức đáng nhớ",
    latex: "(a\\pm b)^2 = a^2 \\pm 2ab + b^2,\\quad a^2 - b^2 = (a-b)(a+b),\\quad (a\\pm b)^3 = a^3 \\pm 3a^2b + 3ab^2 \\pm b^3",
    note: "a³ ± b³ = (a ± b)(a² ∓ ab + b²)",
    keywords: ["hang dang thuc", "binh phuong", "lap phuong"],
  },
  {
    id: "m_viet",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Phương trình bậc hai & Định lý Vi-ét",
    latex: "\\Delta = b^2 - 4ac,\\quad x_{1,2} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a},\\quad x_1 + x_2 = -\\frac{b}{a},\\quad x_1 x_2 = \\frac{c}{a}",
    note: "ax² + bx + c = 0 (a ≠ 0); a+b+c=0 ⇒ x₁=1, x₂=c/a",
    keywords: ["phuong trinh bac hai", "delta", "viet", "nghiem"],
  },
  {
    id: "m_tamthuc",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Dấu tam thức bậc hai",
    latex: "\\begin{cases} a f(x) > 0 \\ \\forall x \\in \\mathbb{R} \\iff \\Delta < 0 \\\\ a f(x) \\ge 0 \\ \\forall x \\in \\mathbb{R} \\iff \\Delta \\le 0 \\end{cases}",
    note: "Khi Δ > 0: trong trái – ngoài cùng dấu với a",
    keywords: ["tam thuc", "bat phuong trinh", "dau", "trong trai ngoai cung"],
  },
  {
    id: "m_can_ttd",
    category: "algebra",
    topic: "Đại số & PT",
    name: "PT/BPT căn thức & trị tuyệt đối",
    latex: "\\sqrt{A} = B \\iff \\begin{cases} B \\ge 0 \\\\ A = B^2 \\end{cases},\\quad |A| < B \\iff -B < A < B",
    note: "|A| > B ⇔ A > B hoặc A < −B (B > 0)",
    keywords: ["can thuc", "tri tuyet doi", "phuong trinh", "bat phuong trinh"],
  },
  {
    id: "m_bdt",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Bất đẳng thức Cô-si (AM-GM) & Bunyakovsky",
    latex: "\\frac{a+b}{2} \\ge \\sqrt{ab}\\ (a,b \\ge 0),\\quad (ax+by)^2 \\le (a^2+b^2)(x^2+y^2)",
    note: "Dấu '=' xảy ra khi a = b (hoặc a/x = b/y)",
    keywords: ["bat dang thuc", "co si", "am gm", "bunyakovsky"],
  },
  {
    id: "m_bdt_engel",
    category: "algebra",
    topic: "Đại số & PT",
    name: "BĐT cộng mẫu (Cauchy-Schwarz) & Trị tuyệt đối",
    latex: "\\frac{a^2}{x} + \\frac{b^2}{y} + \\frac{c^2}{z} \\ge \\frac{(a+b+c)^2}{x+y+z},\\quad |a+b| \\le |a| + |b|",
    note: "x, y, z > 0; dấu '=' khi a/x = b/y = c/z",
    keywords: ["cauchy schwarz", "cong mau", "engel", "tri tuyet doi", "bdt", "mo rong"],
  },
  {
    id: "m_luythua",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Công thức Lũy thừa & Căn bậc n",
    latex: "a^m \\cdot a^n = a^{m+n},\\quad (a^m)^n = a^{mn},\\quad a^{-n} = \\frac{1}{a^n},\\quad a^{\\frac{m}{n}} = \\sqrt[n]{a^m}",
    note: "a > 0, m, n ∈ ℝ; a⁰ = 1 (a ≠ 0)",
    keywords: ["luy thua", "mu", "can bac n"],
  },
  {
    id: "m_log",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Công thức Mũ & Logarit",
    latex: "\\log_a(xy) = \\log_a x + \\log_a y,\\quad \\log_a\\left(\\frac{x}{y}\\right) = \\log_a x - \\log_a y,\\quad \\log_a b = \\frac{\\log_c b}{\\log_c a}",
    note: "a > 0, a ≠ 1; x, y > 0; logₐ(xⁿ) = n logₐ x; a^(logₐ b) = b",
    keywords: ["logarit", "mu", "luy thua", "doi co so"],
  },
  {
    id: "m_csc",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Cấp số cộng (CSC)",
    latex: "u_n = u_1 + (n-1)d,\\quad S_n = \\frac{n(u_1 + u_n)}{2} = \\frac{n\\big[2u_1 + (n-1)d\\big]}{2}",
    note: "Tính chất: uₖ = (uₖ₋₁ + uₖ₊₁)/2; d là công sai",
    keywords: ["cap so cong", "csc", "day so", "cong sai", "tong"],
  },
  {
    id: "m_csn",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Cấp số nhân (CSN) & CSN lùi vô hạn",
    latex: "u_n = u_1 q^{n-1},\\quad S_n = u_1\\frac{1 - q^n}{1 - q},\\quad S = \\frac{u_1}{1 - q}\\ (|q| < 1)",
    note: "Tính chất: uₖ² = uₖ₋₁ · uₖ₊₁; q là công bội (q ≠ 1)",
    keywords: ["cap so nhan", "csn", "lui vo han", "cong boi"],
  },
  {
    id: "m_laikep",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Bài toán Lãi kép, Gửi góp & Trả góp",
    latex: "T_n = A(1+r)^n,\\quad S_n = \\frac{a}{r}\\big[(1+r)^n - 1\\big](1+r),\\quad X = \\frac{A(1+r)^n\\,r}{(1+r)^n - 1}",
    note: "Tₙ: lãi kép; Sₙ: gửi góp đều đầu kỳ; X: trả góp cuối mỗi kỳ",
    keywords: ["lai kep", "gui gop", "tra gop", "ngan hang", "tai chinh", "mo rong"],
  },
  {
    id: "m_sophuc",
    category: "algebra",
    topic: "Đại số & PT",
    name: "Số phức & Dạng lượng giác (Mở rộng)",
    latex: "z = a+bi,\\quad |z| = \\sqrt{a^2+b^2},\\quad z\\cdot\\bar{z} = |z|^2,\\quad z^n = r^n(\\cos n\\varphi + i\\sin n\\varphi)",
    note: "i² = −1; công thức De Moivre cho lũy thừa số phức",
    keywords: ["so phuc", "modun", "lien hop", "de moivre", "mo rong"],
  },

  // --- LƯỢNG GIÁC ---
  {
    id: "m_trig_base",
    category: "trig",
    topic: "Lượng giác",
    name: "Hệ thức lượng giác cơ bản",
    latex: "\\sin^2 x + \\cos^2 x = 1,\\quad 1 + \\tan^2 x = \\frac{1}{\\cos^2 x},\\quad 1 + \\cot^2 x = \\frac{1}{\\sin^2 x}",
    note: "tan x · cot x = 1",
    keywords: ["luong giac", "sin", "cos", "tan", "cot"],
  },
  {
    id: "m_trig_related",
    category: "trig",
    topic: "Lượng giác",
    name: "Cung liên kết (Đối, Bù, Phụ, Hơn kém π)",
    latex: "\\cos(-x) = \\cos x,\\quad \\sin(\\pi - x) = \\sin x,\\quad \\sin\\left(\\frac{\\pi}{2} - x\\right) = \\cos x,\\quad \\tan(x+\\pi) = \\tan x",
    note: "Mẹo: cos đối – sin bù – phụ chéo – khác π tan/cot",
    keywords: ["cung lien ket", "cos doi", "sin bu", "phu cheo"],
  },
  {
    id: "m_trig_add",
    category: "trig",
    topic: "Lượng giác",
    name: "Công thức cộng lượng giác",
    latex: "\\sin(a\\pm b) = \\sin a\\cos b \\pm \\cos a\\sin b,\\quad \\cos(a\\pm b) = \\cos a\\cos b \\mp \\sin a\\sin b",
    note: "tan(a ± b) = (tan a ± tan b) / (1 ∓ tan a tan b)",
    keywords: ["cong thuc cong", "luong giac", "sin", "cos"],
  },
  {
    id: "m_trig_double",
    category: "trig",
    topic: "Lượng giác",
    name: "Công thức nhân đôi & hạ bậc",
    latex: "\\sin 2x = 2\\sin x\\cos x,\\quad \\cos 2x = \\cos^2 x - \\sin^2 x = 2\\cos^2 x - 1 = 1 - 2\\sin^2 x",
    note: "Hạ bậc: cos²x = (1 + cos 2x)/2, sin²x = (1 − cos 2x)/2",
    keywords: ["nhan doi", "ha bac", "sin 2x", "cos 2x"],
  },
  {
    id: "m_trig_triple",
    category: "trig",
    topic: "Lượng giác",
    name: "Công thức nhân ba & Theo t = tan(x/2)",
    latex: "\\sin 3x = 3\\sin x - 4\\sin^3 x,\\quad \\cos 3x = 4\\cos^3 x - 3\\cos x,\\quad \\sin x = \\frac{2t}{1+t^2},\\quad \\cos x = \\frac{1-t^2}{1+t^2}",
    note: "tan x = 2t/(1−t²) với t = tan(x/2)",
    keywords: ["nhan ba", "sin 3x", "cos 3x", "tan x/2", "mo rong"],
  },
  {
    id: "m_trig_sum",
    category: "trig",
    topic: "Lượng giác",
    name: "Biến đổi tổng ↔ tích",
    latex: "\\cos a + \\cos b = 2\\cos\\frac{a+b}{2}\\cos\\frac{a-b}{2},\\quad \\sin a + \\sin b = 2\\sin\\frac{a+b}{2}\\cos\\frac{a-b}{2}",
    note: "cos a − cos b = −2 sin((a+b)/2) sin((a−b)/2)",
    keywords: ["tong thanh tich", "luong giac"],
  },
  {
    id: "m_trig_prod",
    category: "trig",
    topic: "Lượng giác",
    name: "Biến đổi tích thành tổng",
    latex: "\\cos a\\cos b = \\frac{1}{2}[\\cos(a-b)+\\cos(a+b)],\\quad \\sin a\\sin b = \\frac{1}{2}[\\cos(a-b)-\\cos(a+b)]",
    note: "sin a cos b = ½ [sin(a−b) + sin(a+b)]",
    keywords: ["tich thanh tong", "luong giac"],
  },
  {
    id: "m_trig_eq",
    category: "trig",
    topic: "Lượng giác",
    name: "Phương trình lượng giác cơ bản",
    latex: "\\sin x = \\sin\\alpha \\iff \\left[\\begin{array}{l} x = \\alpha + k2\\pi \\\\ x = \\pi - \\alpha + k2\\pi \\end{array}\\right.,\\quad \\cos x = \\cos\\alpha \\iff x = \\pm\\alpha + k2\\pi",
    note: "tan x = tan α ⇔ x = α + kπ; cot x = cot α ⇔ x = α + kπ (k ∈ ℤ)",
    keywords: ["phuong trinh luong giac", "nghiem", "sin", "cos", "tan", "cot"],
  },
  {
    id: "m_trig_linear",
    category: "trig",
    topic: "Lượng giác",
    name: "PT bậc nhất theo sin x và cos x",
    latex: "a\\sin x + b\\cos x = c \\iff \\sin(x+\\varphi) = \\frac{c}{\\sqrt{a^2+b^2}}",
    note: "Điều kiện có nghiệm: a² + b² ≥ c²",
    keywords: ["a sin x b cos x", "phuong trinh luong giac", "dieu kien co nghiem"],
  },

  // --- GIẢI TÍCH ---
  {
    id: "m_limits",
    category: "calculus",
    topic: "Giải tích",
    name: "Giới hạn đặc biệt",
    latex: "\\lim_{x\\to 0}\\frac{\\sin x}{x} = 1,\\quad \\lim_{x\\to 0}\\frac{e^x - 1}{x} = 1,\\quad \\lim_{x\\to 0}\\frac{\\ln(1+x)}{x} = 1,\\quad \\lim_{x\\to\\infty}\\left(1+\\frac{1}{x}\\right)^x = e",
    note: "Dùng tính nhanh giới hạn dạng 0/0 và 1^∞",
    keywords: ["gioi han", "lim", "dang 0/0", "so e"],
  },
  {
    id: "m_deriv",
    category: "calculus",
    topic: "Giải tích",
    name: "Bảng Đạo hàm cơ bản & Tiếp tuyến",
    latex: "(x^n)' = nx^{n-1},\\quad (\\sin x)' = \\cos x,\\quad (\\cos x)' = -\\sin x,\\quad (e^x)' = e^x,\\quad (\\ln x)' = \\frac{1}{x}",
    note: "Tiếp tuyến tại x₀: y = f'(x₀)(x − x₀) + f(x₀)",
    keywords: ["dao ham", "tiep tuyen", "vi phan", "cuc tri"],
  },
  {
    id: "m_deriv_rules",
    category: "calculus",
    topic: "Giải tích",
    name: "Quy tắc đạo hàm (Tích, Thương, Hợp, Bậc 1/1)",
    latex: "(uv)' = u'v + uv',\\quad \\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2},\\quad \\left(\\frac{ax+b}{cx+d}\\right)' = \\frac{ad - bc}{(cx+d)^2}",
    note: "Hàm hợp: [f(u(x))]' = f'(u) · u'(x); (√u)' = u'/(2√u)",
    keywords: ["dao ham", "tich", "thuong", "ham hop", "phan thuc"],
  },
  {
    id: "m_deriv_explog",
    category: "calculus",
    topic: "Giải tích",
    name: "Đạo hàm hàm Mũ & Logarit tổng quát",
    latex: "(a^x)' = a^x\\ln a,\\quad (\\log_a x)' = \\frac{1}{x\\ln a},\\quad (\\tan x)' = \\frac{1}{\\cos^2 x},\\quad (\\cot x)' = -\\frac{1}{\\sin^2 x}",
    note: "Với u(x): (a^u)' = u'·a^u ln a; (ln|u|)' = u'/u",
    keywords: ["dao ham", "mu", "logarit", "tan", "cot"],
  },
  {
    id: "m_deriv_invtrig",
    category: "calculus",
    topic: "Giải tích",
    name: "Đạo hàm lượng giác ngược (Mở rộng)",
    latex: "(\\arcsin x)' = \\frac{1}{\\sqrt{1-x^2}},\\quad (\\arccos x)' = -\\frac{1}{\\sqrt{1-x^2}},\\quad (\\arctan x)' = \\frac{1}{1+x^2}",
    note: "(arccot x)' = −1/(1+x²)",
    keywords: ["dao ham", "arcsin", "arccos", "arctan", "mo rong"],
  },
  {
    id: "m_asymptote",
    category: "calculus",
    topic: "Giải tích",
    name: "Đường tiệm cận (TCĐ, TCN, Tiệm cận xiên)",
    latex: "y = ax + b:\\quad a = \\lim_{x\\to\\pm\\infty}\\frac{f(x)}{x},\\quad b = \\lim_{x\\to\\pm\\infty}\\big[f(x) - ax\\big]",
    note: "TCĐ: lim f(x) = ±∞ khi x → x₀±; TCN: y = lim f(x) khi x → ±∞",
    keywords: ["tiem can", "tcd", "tcn", "xien", "khao sat ham so"],
  },
  {
    id: "m_cubic_extrema",
    category: "calculus",
    topic: "Giải tích",
    name: "Cực trị & Điểm uốn hàm bậc 3",
    latex: "y = ax^3+bx^2+cx+d:\\quad \\text{Có 2 cực trị} \\iff b^2 - 3ac > 0,\\quad x_{\\text{uốn}} = -\\frac{b}{3a}",
    note: "Hàm đơn điệu trên ℝ ⇔ b² − 3ac ≤ 0",
    keywords: ["ham bac 3", "cuc tri", "diem uon", "don dieu"],
  },
  {
    id: "m_integral",
    category: "calculus",
    topic: "Giải tích",
    name: "Bảng Nguyên hàm & Tích phân",
    latex: "\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C,\\quad \\int \\frac{1}{x}\\,dx = \\ln|x| + C,\\quad \\int_a^b f(x)\\,dx = F(b) - F(a)",
    note: "n ≠ −1; ∫eˣ dx = eˣ + C; ∫cos x dx = sin x + C; ∫sin x dx = −cos x + C",
    keywords: ["nguyen ham", "tich phan", "newton leibniz"],
  },
  {
    id: "m_integral_ext",
    category: "calculus",
    topic: "Giải tích",
    name: "Nguyên hàm mở rộng thường dùng",
    latex: "\\int \\frac{dx}{x^2 - a^2} = \\frac{1}{2a}\\ln\\left|\\frac{x-a}{x+a}\\right| + C,\\quad \\int \\frac{dx}{x^2 + a^2} = \\frac{1}{a}\\arctan\\frac{x}{a} + C",
    note: "∫dx/√(a²−x²) = arcsin(x/a) + C; ∫dx/(ax+b) = (1/a)ln|ax+b| + C",
    keywords: ["nguyen ham", "mo rong", "arctan", "arcsin", "phan thuc"],
  },
  {
    id: "m_integral_parts",
    category: "calculus",
    topic: "Giải tích",
    name: "Nguyên hàm từng phần & Tích phân đặc biệt",
    latex: "\\int u\\,dv = uv - \\int v\\,du,\\quad \\int_{-a}^{a} f(x)\\,dx = \\begin{cases} 0 & f\\text{ lẻ} \\\\ 2\\int_0^a f(x)\\,dx & f\\text{ chẵn} \\end{cases}",
    note: "Ưu tiên đặt u: Nhất Lô – Nhì Đa – Tam Lượng – Tứ Mũ",
    keywords: ["tung phan", "doi bien", "ham chan", "ham le", "tich phan"],
  },
  {
    id: "m_area_vol",
    category: "calculus",
    topic: "Giải tích",
    name: "Ứng dụng Tích phân (Diện tích & Thể tích)",
    latex: "S = \\int_a^b |f(x) - g(x)|\\,dx,\\quad V = \\pi\\int_a^b [f(x)]^2\\,dx,\\quad V_{\\text{vật thể}} = \\int_a^b S(x)\\,dx",
    note: "V quanh Ox: π∫f²dx; độ dài cung (mở rộng): ∫√(1+[f'(x)]²)dx",
    keywords: ["dien tich", "the tich", "tron xoay", "thiet dien", "do dai cung"],
  },

  // --- HÌNH HỌC 2D & OXY ---
  {
    id: "m_right_tri",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "Hệ thức lượng trong tam giác vuông",
    latex: "a^2 = b^2 + c^2,\\quad h^2 = b'c',\\quad \\frac{1}{h^2} = \\frac{1}{b^2} + \\frac{1}{c^2},\\quad ah = bc",
    note: "b² = ab', c² = ac' (b', c' là hình chiếu cạnh góc vuông trên cạnh huyền)",
    keywords: ["tam giac vuong", "pytago", "duong cao", "he thuc luong"],
  },
  {
    id: "m_tri_law",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "Định lý Côsin, Sin & Công thức Heron",
    latex: "a^2 = b^2 + c^2 - 2bc\\cos A,\\quad \\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R,\\quad S = \\sqrt{p(p-a)(p-b)(p-c)}",
    note: "p = (a + b + c)/2; S = ½ab sin C = abc/(4R) = pr",
    keywords: ["cosin", "sin", "heron", "tam giac", "dien tich"],
  },
  {
    id: "m_tri_median",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "Đường trung tuyến & Tính chất phân giác",
    latex: "m_a^2 = \\frac{2(b^2 + c^2) - a^2}{4},\\quad \\frac{DB}{DC} = \\frac{AB}{AC}",
    note: "G là trọng tâm: AG = ⅔ mₐ; AD là phân giác trong góc A",
    keywords: ["trung tuyen", "phan giac", "trong tam", "tam giac"],
  },
  {
    id: "m_oxy_line",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "PT Đường thẳng Oxy & Diện tích tam giác tọa độ",
    latex: "\\frac{x}{a} + \\frac{y}{b} = 1,\\quad S_{ABC} = \\frac{1}{2}\\big|(x_B-x_A)(y_C-y_A) - (x_C-x_A)(y_B-y_A)\\big|",
    note: "TQ: ax+by+c=0 (VTPT n=(a;b)); TS: x=x₀+u₁t, y=y₀+u₂t",
    keywords: ["oxy", "duong thang", "doan chan", "dien tich", "toa do"],
  },
  {
    id: "m_oxy_dist",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "Khoảng cách, Góc & Đường tròn trong Oxy",
    latex: "d(M, \\Delta) = \\frac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}},\\quad (x-a)^2 + (y-b)^2 = R^2,\\quad \\cos(\\Delta_1,\\Delta_2) = \\frac{|\\vec{n}_1\\cdot\\vec{n}_2|}{|\\vec{n}_1||\\vec{n}_2|}",
    note: "x²+y²−2ax−2by+c=0 có tâm I(a;b), R=√(a²+b²−c)",
    keywords: ["oxy", "khoang cach", "duong tron", "goc", "tich vo huong"],
  },
  {
    id: "m_conics",
    category: "geometry2d",
    topic: "Hình học 2D & Oxy",
    name: "Ba đường Cônic (Elip, Hypebol, Parabol)",
    latex: "\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1,\\quad \\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1,\\quad y^2 = 2px",
    note: "Elip: c²=a²−b²; Hypebol: c²=a²+b²; tâm sai e=c/a",
    keywords: ["conic", "elip", "hypebol", "parabol", "tieu diem", "tam sai"],
  },

  // --- KHÔNG GIAN & OXYZ ---
  {
    id: "m_vol3d",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Thể tích Khối chóp, Lăng trụ, Nón, Trụ, Cầu",
    latex: "V_{\\text{chóp}} = \\frac{1}{3}Bh,\\quad V_{\\text{lăng trụ}} = Bh,\\quad V_{\\text{nón}} = \\frac{1}{3}\\pi r^2 h,\\quad V_{\\text{cầu}} = \\frac{4}{3}\\pi R^3",
    note: "Diện tích mặt cầu: S = 4πR²; Trụ: V = πr²h",
    keywords: ["the tich", "chop", "lang tru", "non", "tru", "cau"],
  },
  {
    id: "m_area3d",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Diện tích xung quanh, Nón cụt & Chóp cụt",
    latex: "S_{xq,\\text{nón}} = \\pi rl,\\quad S_{xq,\\text{trụ}} = 2\\pi rh,\\quad V_{\\text{chóp cụt}} = \\frac{h}{3}\\left(B + B' + \\sqrt{BB'}\\right)",
    note: "Nón cụt: S_xq = π(R+r)l; V = (πh/3)(R²+r²+Rr)",
    keywords: ["dien tich xung quanh", "non cut", "chop cut", "tru", "non"],
  },
  {
    id: "m_simson",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Tỉ số thể tích Simson (Khối chóp tam giác)",
    latex: "\\frac{V_{S.A'B'C'}}{V_{S.ABC}} = \\frac{SA'}{SA}\\cdot\\frac{SB'}{SB}\\cdot\\frac{SC'}{SC}",
    note: "Áp dụng cho A', B', C' lần lượt trên các tia SA, SB, SC",
    keywords: ["simson", "ti so the tich", "chop tam giac"],
  },
  {
    id: "m_cross_prod",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Tích có hướng & Ứng dụng trong Oxyz",
    latex: "S_{ABC} = \\frac{1}{2}\\big|[\\overrightarrow{AB},\\overrightarrow{AC}]\\big|,\\quad V_{ABCD} = \\frac{1}{6}\\big|[\\overrightarrow{AB},\\overrightarrow{AC}]\\cdot\\overrightarrow{AD}\\big|",
    note: "Khối hộp ABCD.A'B'C'D': V = |[AB, AD] · AA'|",
    keywords: ["tich co huong", "oxyz", "the tich tu dien", "dien tich"],
  },
  {
    id: "m_oxyz",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Mặt phẳng, Đường thẳng & Mặt cầu Oxyz",
    latex: "d(M, (P)) = \\frac{|ax_0+by_0+cz_0+d|}{\\sqrt{a^2+b^2+c^2}},\\quad \\cos(\\vec{u},\\vec{v}) = \\frac{|\\vec{u}\\cdot\\vec{v}|}{|\\vec{u}||\\vec{v}|}",
    note: "(P): ax+by+cz+d=0 (VTPT n=(a;b;c)); đoạn chắn: x/a+y/b+z/c=1",
    keywords: ["oxyz", "mat phang", "vecto", "khoang cach", "goc"],
  },
  {
    id: "m_oxyz_line",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Khoảng cách đường thẳng & 2 đường chéo nhau Oxyz",
    latex: "d(M,\\Delta) = \\frac{\\big|[\\overrightarrow{AM},\\vec{u}]\\big|}{|\\vec{u}|},\\quad d(\\Delta_1,\\Delta_2) = \\frac{\\big|[\\vec{u}_1,\\vec{u}_2]\\cdot\\overrightarrow{M_1M_2}\\big|}{|[\\vec{u}_1,\\vec{u}_2]|}",
    note: "A ∈ Δ, u là VTCP của Δ; M₁∈Δ₁, M₂∈Δ₂",
    keywords: ["oxyz", "duong thang", "cheo nhau", "khoang cach"],
  },
  {
    id: "m_oxyz_angle",
    category: "geometry3d",
    topic: "Không gian & Oxyz",
    name: "Góc đường – mặt & Mặt cầu trong Oxyz",
    latex: "\\sin(\\Delta, (P)) = \\frac{|\\vec{u}\\cdot\\vec{n}|}{|\\vec{u}||\\vec{n}|},\\quad (x-a)^2+(y-b)^2+(z-c)^2 = R^2",
    note: "Góc 2 mặt phẳng: cos((P),(Q)) = |n₁·n₂| / (|n₁||n₂|)",
    keywords: ["oxyz", "goc", "duong mat", "mat cau"],
  },

  // --- TỔ HỢP & XÁC SUẤT ---
  {
    id: "m_comb",
    category: "stats",
    topic: "Tổ hợp & Xác suất",
    name: "Hoán vị, Chỉnh hợp, Tổ hợp & Nhị thức Newton",
    latex: "P_n = n!,\\quad A_n^k = \\frac{n!}{(n-k)!},\\quad C_n^k = \\frac{n!}{k!(n-k)!},\\quad (a+b)^n = \\sum_{k=0}^{n} C_n^k a^{n-k}b^k",
    note: "0! = 1; Cₙᵏ = Cₙⁿ⁻ᵏ; Pascal: Cₙᵏ + Cₙᵏ⁺¹ = Cₙ₊₁ᵏ⁺¹; ∑Cₙᵏ = 2ⁿ",
    keywords: ["hoan vi", "chinh hop", "to hop", "newton", "pascal"],
  },
  {
    id: "m_prob",
    category: "stats",
    topic: "Tổ hợp & Xác suất",
    name: "Xác suất cổ điển, Có điều kiện & Bayes",
    latex: "P(A|B) = \\frac{P(A\\cap B)}{P(B)},\\quad P(B) = P(A)P(B|A) + P(\\overline{A})P(B|\\overline{A})",
    note: "Bayes: P(A|B) = P(A)P(B|A)/P(B); độc lập: P(AB)=P(A)P(B)",
    keywords: ["xac suat", "bayes", "dieu kien", "toan phan", "doc lap"],
  },
  {
    id: "m_bernoulli",
    category: "stats",
    topic: "Tổ hợp & Xác suất",
    name: "Phân bố nhị thức Bernoulli (Mở rộng)",
    latex: "P(X=k) = C_n^k p^k (1-p)^{n-k},\\quad E(X) = np,\\quad V(X) = np(1-p)",
    note: "Thực hiện n phép thử độc lập, xác suất thành công mỗi lần là p",
    keywords: ["bernoulli", "nhi thuc", "ky vong", "phuong sai", "mo rong"],
  },
  {
    id: "m_stats_group",
    category: "stats",
    topic: "Tổ hợp & Xác suất",
    name: "Thống kê ghép nhóm (Trung vị, Tứ phân vị, Mốt)",
    latex: "M_e = u_m + \\frac{\\frac{n}{2} - C}{n_m}\\cdot h,\\quad M_o = u_m + \\frac{n_m - n_{m-1}}{(n_m - n_{m-1}) + (n_m - n_{m+1})}\\cdot h",
    note: "Tứ phân vị Q₁, Q₃ thay n/2 bằng n/4 và 3n/4; h = uₘ₊₁ − uₘ",
    keywords: ["thong ke", "ghep nhom", "trung vi", "tu phan vi", "mot"],
  },
  {
    id: "m_stats_var",
    category: "stats",
    topic: "Tổ hợp & Xác suất",
    name: "Số trung bình, Phương sai & Độ lệch chuẩn",
    latex: "\\bar{x} = \\frac{1}{n}\\sum n_i c_i,\\quad s^2 = \\frac{1}{n}\\sum n_i(c_i - \\bar{x})^2,\\quad s = \\sqrt{s^2}",
    note: "Khoảng biến thiên R = max − min; khoảng tứ phân vị ΔQ = Q₃ − Q₁",
    keywords: ["phuong sai", "do lech chuan", "trung binh", "thong ke"],
  },

  // --- MỞ RỘNG & GIẢI NHANH ---
  {
    id: "m_lhopital",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Quy tắc L'Hôpital (Tính nhanh giới hạn)",
    latex: "\\lim_{x\\to x_0}\\frac{f(x)}{g(x)} = \\lim_{x\\to x_0}\\frac{f'(x)}{g'(x)}\\quad \\left(\\text{dạng }\\frac{0}{0},\\ \\frac{\\infty}{\\infty}\\right)",
    note: "Rất nhanh khi giải trắc nghiệm giới hạn",
    keywords: ["lhopital", "gioi han", "giai nhanh", "mo rong"],
  },
  {
    id: "m_cubic_line",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Đường thẳng qua 2 điểm cực trị hàm bậc 3",
    latex: "y = \\left(\\frac{2c}{3} - \\frac{2b^2}{9a}\\right)x + d - \\frac{bc}{9a},\\quad AB = \\sqrt{\\Delta_{y'}\\text{ rút gọn}}",
    note: "Là phần dư khi chia y cho y'; dùng tìm điều kiện cực trị nhanh",
    keywords: ["cuc tri", "ham bac 3", "duong thang qua 2 cuc tri", "giai nhanh"],
  },
  {
    id: "m_biquadratic",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Giải nhanh 3 cực trị hàm trùng phương",
    latex: "y = ax^4 + bx^2 + c:\\quad S_{\\triangle ABC} = \\sqrt{-\\frac{b^5}{32a^3}},\\quad R = \\frac{b^3 - 8a}{8|a|b}",
    note: "Có 3 cực trị ⇔ ab < 0; tam giác vuông cân ⇔ b³ + 8a = 0",
    keywords: ["trung phuong", "3 cuc tri", "vuong can", "giai nhanh"],
  },
  {
    id: "m_fast_area",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Công thức nhanh diện tích Parabol & Bậc 3",
    latex: "S_{\\text{parabol}} = \\frac{|a|}{6}(x_2 - x_1)^3,\\quad S_{\\text{bậc 3 tiếp tuyến}} = \\frac{|a|}{12}(x_2 - x_1)^4",
    note: "x₁ < x₂ là hoành độ giao điểm; tiếp tuyến tiếp xúc tại x₁ hoặc x₂",
    keywords: ["dien tich nhanh", "parabol", "bac 3", "tich phan", "giai nhanh"],
  },
  {
    id: "m_sphere_fast",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Bán kính mặt cầu ngoại tiếp hình chóp",
    latex: "R_{\\perp\\text{đáy}} = \\sqrt{R_{\\text{đáy}}^2 + \\frac{h^2}{4}},\\quad R_{\\text{chóp đều}} = \\frac{l^2}{2h},\\quad R_{\\text{mặt bên}\\perp\\text{đáy}} = \\sqrt{R_{\\text{mb}}^2 + R_{\\text{đáy}}^2 - \\frac{d^2}{4}}",
    note: "d là độ dài giao tuyến mặt bên và đáy; l là cạnh bên chóp đều",
    keywords: ["mat cau ngoai tiep", "chop", "ban kinh", "giai nhanh"],
  },
  {
    id: "m_tetra_fast",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Thể tích nhanh Tứ diện đều & Tứ diện vuông",
    latex: "V_{\\text{đều}} = \\frac{a^3\\sqrt{2}}{12},\\quad h_{\\text{đều}} = \\frac{a\\sqrt{6}}{3},\\quad V_{\\text{vuông}} = \\frac{abc}{6},\\quad \\frac{1}{OH^2} = \\frac{1}{a^2}+\\frac{1}{b^2}+\\frac{1}{c^2}",
    note: "Tứ diện vuông O.ABC vuông tại O có OA=a, OB=b, OC=c; OH⊥(ABC)",
    keywords: ["tu dien deu", "tu dien vuong", "the tich nhanh", "giai nhanh"],
  },
  {
    id: "m_barycenter",
    category: "shortcuts",
    topic: "Mở rộng & Giải nhanh",
    name: "Tâm tỉ cự & Đạo hàm phân thức bậc 2/bậc 1",
    latex: "\\sum k_i\\overrightarrow{IA_i} = \\vec{0} \\Rightarrow I = \\frac{\\sum k_i A_i}{\\sum k_i},\\quad \\left(\\frac{ax^2+bx+c}{mx+n}\\right)' = \\frac{amx^2 + 2anx + bn - cm}{(mx+n)^2}",
    note: "Rất hữu ích cho bài toán cực trị vectơ Oxyz và hàm phân thức 2/1",
    keywords: ["tam ti cu", "dao ham nhanh", "phan thuc 2/1", "oxyz", "giai nhanh"],
  },
];

export function filterMathFormulas(
  query: string,
  category: MathTopicCategory | "all" = "all"
): MathFormulaItem[] {
  const nq = normalizeVietnameseQuery(query);
  return MATH_FORMULAS.filter((f) => {
    if (category !== "all" && f.category !== category) return false;
    if (!nq) return true;
    const hay = normalizeVietnameseQuery(
      `${f.name} ${f.topic} ${f.note} ${f.keywords.join(" ")}`
    );
    return hay.includes(nq);
  });
}
