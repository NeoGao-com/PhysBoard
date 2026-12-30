/**
 * GDPT 2018 Chemistry Reference Data:
 * 1. Common Element Valences (28 textbook + 8 extended THPT elements)
 * 2. Polyatomic Group Valences (8 textbook + 14 extended THPT groups)
 * 3. Solubility Table in Water at 20°C (21 cations × 14 anions) + Precipitate Colors
 * 4. Metal Reactivity Series, Electrochemical Series & Quick Solubility Rules
 */

export interface ElementValenceEntry {
  symbol: string;
  name: string;
  valence: string;
  atomicMass: string;
  extended?: boolean;
  keywords: string[];
}

export const ELEMENT_VALENCES: ReadonlyArray<ElementValenceEntry> = [
  // 28 Textbook Elements (in exact printed sheet order)
  { symbol: "H", name: "hydrogen", valence: "I", atomicMass: "1", keywords: ["h", "hydro", "hydrogen"] },
  { symbol: "Li", name: "lithium", valence: "I", atomicMass: "7", keywords: ["li", "liti", "lithium"] },
  { symbol: "Be", name: "beryllium", valence: "II", atomicMass: "9", keywords: ["be", "beri", "beryllium"] },
  { symbol: "B", name: "boron", valence: "III", atomicMass: "11", keywords: ["b", "bo", "boron"] },
  { symbol: "C", name: "carbon", valence: "II, IV", atomicMass: "12", keywords: ["c", "cacbon", "carbon"] },
  { symbol: "N", name: "nitrogen", valence: "II, III, IV, ...", atomicMass: "14", keywords: ["n", "nito", "nitrogen"] },
  { symbol: "O", name: "oxygen", valence: "II", atomicMass: "16", keywords: ["o", "oxi", "oxygen"] },
  { symbol: "F", name: "fluorine", valence: "I", atomicMass: "19", keywords: ["f", "flo", "fluorine"] },
  { symbol: "Na", name: "natri (sodium)", valence: "I", atomicMass: "23", keywords: ["na", "natri", "sodium"] },
  { symbol: "Mg", name: "magnesium", valence: "II", atomicMass: "24", keywords: ["mg", "magie", "magnesium"] },
  { symbol: "Al", name: "nhôm (aluminium)", valence: "III", atomicMass: "27", keywords: ["al", "nhom", "aluminium"] },
  { symbol: "Si", name: "silicon", valence: "IV", atomicMass: "28", keywords: ["si", "silic", "silicon"] },
  { symbol: "P", name: "phosphorus", valence: "III, V", atomicMass: "31", keywords: ["p", "photpho", "phosphorus"] },
  { symbol: "S", name: "lưu huỳnh (sulfur)", valence: "II, IV, VI", atomicMass: "32", keywords: ["s", "luu huynh", "sulfur"] },
  { symbol: "Cl", name: "chlorine", valence: "I, ...", atomicMass: "35,5", keywords: ["cl", "clo", "chlorine"] },
  { symbol: "K", name: "kali (potassium)", valence: "I", atomicMass: "39", keywords: ["k", "kali", "potassium"] },
  { symbol: "Ca", name: "calcium", valence: "II", atomicMass: "40", keywords: ["ca", "canxi", "calcium"] },
  { symbol: "Cr", name: "chromium", valence: "II, III, ...", atomicMass: "52", keywords: ["cr", "crom", "chromium"] },
  { symbol: "Mn", name: "manganese", valence: "II, IV, VI, ...", atomicMass: "55", keywords: ["mn", "mangan", "manganese"] },
  { symbol: "Fe", name: "sắt (iron)", valence: "II, III", atomicMass: "56", keywords: ["fe", "sat", "iron"] },
  { symbol: "Co", name: "cobalt", valence: "I, II, III, ...", atomicMass: "59", keywords: ["co", "coban", "cobalt"] },
  { symbol: "Cu", name: "đồng (copper)", valence: "I, II", atomicMass: "64", keywords: ["cu", "dong", "copper"] },
  { symbol: "Zn", name: "kẽm (zinc)", valence: "II", atomicMass: "65", keywords: ["zn", "kem", "zinc"] },
  { symbol: "Br", name: "bromine", valence: "I, ...", atomicMass: "80", keywords: ["br", "brom", "bromine"] },
  { symbol: "Ag", name: "bạc (silver)", valence: "I", atomicMass: "108", keywords: ["ag", "bac", "silver"] },
  { symbol: "Ba", name: "barium", valence: "II", atomicMass: "137", keywords: ["ba", "bari", "barium"] },
  { symbol: "Hg", name: "thuỷ ngân (mercury)", valence: "I, II", atomicMass: "201", keywords: ["hg", "thuy ngan", "mercury"] },
  { symbol: "Pb", name: "chì (lead)", valence: "II, IV", atomicMass: "207", keywords: ["pb", "chi", "lead"] },

  // 8 Extended THPT Elements
  { symbol: "I", name: "iodine", valence: "I, V, VII", atomicMass: "127", extended: true, keywords: ["i", "iot", "iodine"] },
  { symbol: "Sn", name: "thiếc (tin)", valence: "II, IV", atomicMass: "119", extended: true, keywords: ["sn", "thiec", "tin"] },
  { symbol: "Ni", name: "niken (nickel)", valence: "II, III", atomicMass: "59", extended: true, keywords: ["ni", "niken", "nickel"] },
  { symbol: "Sr", name: "strontium", valence: "II", atomicMass: "88", extended: true, keywords: ["sr", "stronti", "strontium"] },
  { symbol: "Au", name: "vàng (gold)", valence: "I, III", atomicMass: "197", extended: true, keywords: ["au", "vang", "gold"] },
  { symbol: "Pt", name: "bạch kim (platinum)", valence: "II, IV", atomicMass: "195", extended: true, keywords: ["pt", "bach kim", "platinum"] },
  { symbol: "Bi", name: "bismuth", valence: "III, V", atomicMass: "209", extended: true, keywords: ["bi", "bitmut", "bismuth"] },
  { symbol: "As", name: "arsenic", valence: "III, V", atomicMass: "75", extended: true, keywords: ["as", "asen", "arsenic"] },
];

export interface PolyatomicValenceEntry {
  formula: string;
  ionLabel: string;
  latex: string;
  name: string;
  valence: string;
  molarMass: string;
  extended?: boolean;
  note?: string;
  keywords: string[];
}

export const POLYATOMIC_VALENCES: ReadonlyArray<PolyatomicValenceEntry> = [
  // 8 Core Textbook Groups
  { formula: "OH", ionLabel: "OH⁻", latex: "\\text{OH}^-", name: "hydroxyl", valence: "I", molarMass: "17", keywords: ["oh", "hydroxyl", "hidroxit"] },
  { formula: "NO3", ionLabel: "NO₃⁻", latex: "\\text{NO}_3^-", name: "nitrate", valence: "I", molarMass: "62", keywords: ["no3", "nitrate", "nitrat"] },
  { formula: "SO4", ionLabel: "SO₄²⁻", latex: "\\text{SO}_4^{2-}", name: "sulfate", valence: "II", molarMass: "96", keywords: ["so4", "sulfate", "sunfat"] },
  { formula: "CO3", ionLabel: "CO₃²⁻", latex: "\\text{CO}_3^{2-}", name: "carbonate", valence: "II", molarMass: "60", keywords: ["co3", "carbonate", "cacbonat"] },
  { formula: "NH4", ionLabel: "NH₄⁺", latex: "\\text{NH}_4^+", name: "ammonium", valence: "I", molarMass: "18", keywords: ["nh4", "ammonium", "amoni"] },
  { formula: "CH3COO", ionLabel: "CH₃COO⁻", latex: "\\text{CH}_3\\text{COO}^-", name: "acetate", valence: "I", molarMass: "59", keywords: ["ch3coo", "acetate", "axetat"] },
  { formula: "SiO3", ionLabel: "SiO₃²⁻", latex: "\\text{SiO}_3^{2-}", name: "silicate", valence: "II", molarMass: "76", keywords: ["sio3", "silicate", "silicat"] },
  { formula: "PO4", ionLabel: "PO₄³⁻", latex: "\\text{PO}_4^{3-}", name: "phosphate", valence: "III", molarMass: "95", keywords: ["po4", "phosphate", "photphat"] },

  // 14 Extended THPT Groups
  { formula: "HCO3", ionLabel: "HCO₃⁻", latex: "\\text{HCO}_3^-", name: "hydrogencarbonate", valence: "I", molarMass: "61", extended: true, note: "Lưỡng tính", keywords: ["hco3", "bicarbonate", "hidrocacbonat"] },
  { formula: "HSO4", ionLabel: "HSO₄⁻", latex: "\\text{HSO}_4^-", name: "hydrogensulfate", valence: "I", molarMass: "97", extended: true, note: "Tính axit mạnh", keywords: ["hso4", "hidrosunfat"] },
  { formula: "SO3", ionLabel: "SO₃²⁻", latex: "\\text{SO}_3^{2-}", name: "sulfite", valence: "II", molarMass: "80", extended: true, keywords: ["so3", "sulfite", "sunfit"] },
  { formula: "HSO3", ionLabel: "HSO₃⁻", latex: "\\text{HSO}_3^-", name: "hydrogensulfite", valence: "I", molarMass: "81", extended: true, note: "Lưỡng tính", keywords: ["hso3", "hidrosunfit"] },
  { formula: "NO2", ionLabel: "NO₂⁻", latex: "\\text{NO}_2^-", name: "nitrite", valence: "I", molarMass: "46", extended: true, keywords: ["no2", "nitrite", "nitrit"] },
  { formula: "H2PO4", ionLabel: "H₂PO₄⁻", latex: "\\text{H}_2\\text{PO}_4^-", name: "dihydrogenphosphate", valence: "I", molarMass: "97", extended: true, note: "Lưỡng tính", keywords: ["h2po4", "dihidrophotphat"] },
  { formula: "HPO4", ionLabel: "HPO₄²⁻", latex: "\\text{HPO}_4^{2-}", name: "hydrogenphosphate", valence: "II", molarMass: "96", extended: true, note: "Lưỡng tính", keywords: ["hpo4", "hidrophotphat"] },
  { formula: "CrO4", ionLabel: "CrO₄²⁻", latex: "\\text{CrO}_4^{2-}", name: "chromate", valence: "II", molarMass: "116", extended: true, note: "Dung dịch màu vàng", keywords: ["cro4", "chromate", "cromat"] },
  { formula: "Cr2O7", ionLabel: "Cr₂O₇²⁻", latex: "\\text{Cr}_2\\text{O}_7^{2-}", name: "dichromate", valence: "II", molarMass: "216", extended: true, note: "Dung dịch màu da cam", keywords: ["cr2o7", "dichromate", "dicromat"] },
  { formula: "MnO4", ionLabel: "MnO₄⁻", latex: "\\text{MnO}_4^-", name: "permanganate", valence: "I", molarMass: "119", extended: true, note: "Màu tím (KMnO₄)", keywords: ["mno4", "permanganate", "pemanganat"] },
  { formula: "ClO", ionLabel: "ClO⁻", latex: "\\text{ClO}^-", name: "hypochlorite", valence: "I", molarMass: "51,5", extended: true, note: "Nước Javen", keywords: ["clo", "hypochlorite", "javen"] },
  { formula: "ClO3", ionLabel: "ClO₃⁻", latex: "\\text{ClO}_3^-", name: "chlorate", valence: "I", molarMass: "83,5", extended: true, keywords: ["clo3", "chlorate", "clorat"] },
  { formula: "AlO2", ionLabel: "AlO₂⁻ / [Al(OH)₄]⁻", latex: "[\\text{Al}(\\text{OH})_4]^-", name: "aluminate", valence: "I", molarMass: "59", extended: true, note: "Ion phức nhôm tan", keywords: ["alo2", "aloh4", "aluminat"] },
  { formula: "C2O4", ionLabel: "C₂O₄²⁻", latex: "\\text{C}_2\\text{O}_4^{2-}", name: "oxalate", valence: "II", molarMass: "88", extended: true, keywords: ["c2o4", "oxalate", "oxalat"] },
];

// ============================================================================
// Solubility Table in Water at 20°C
// ============================================================================

export type SolubilityCode = "T" | "I" | "K" | "-";

export interface IonSpec {
  id: string;
  label: string;
  formulaBase: string;
  latexBase: string;
  charge: number;
  polyatomic?: boolean;
  isAcetate?: boolean;
  extended?: boolean;
}

export const SOLUBILITY_CATIONS: ReadonlyArray<IonSpec> = [
  { id: "H+", label: "H⁺", formulaBase: "H", latexBase: "\\text{H}", charge: 1, extended: true },
  { id: "Li+", label: "Li⁺", formulaBase: "Li", latexBase: "\\text{Li}", charge: 1 },
  { id: "Na+", label: "Na⁺", formulaBase: "Na", latexBase: "\\text{Na}", charge: 1 },
  { id: "K+", label: "K⁺", formulaBase: "K", latexBase: "\\text{K}", charge: 1 },
  { id: "NH4+", label: "NH₄⁺", formulaBase: "NH4", latexBase: "\\text{NH}_4", charge: 1, polyatomic: true },
  { id: "Cu2+", label: "Cu²⁺", formulaBase: "Cu", latexBase: "\\text{Cu}", charge: 2 },
  { id: "Ag+", label: "Ag⁺", formulaBase: "Ag", latexBase: "\\text{Ag}", charge: 1 },
  { id: "Mg2+", label: "Mg²⁺", formulaBase: "Mg", latexBase: "\\text{Mg}", charge: 2 },
  { id: "Ca2+", label: "Ca²⁺", formulaBase: "Ca", latexBase: "\\text{Ca}", charge: 2 },
  { id: "Sr2+", label: "Sr²⁺", formulaBase: "Sr", latexBase: "\\text{Sr}", charge: 2 },
  { id: "Ba2+", label: "Ba²⁺", formulaBase: "Ba", latexBase: "\\text{Ba}", charge: 2 },
  { id: "Zn2+", label: "Zn²⁺", formulaBase: "Zn", latexBase: "\\text{Zn}", charge: 2 },
  { id: "Hg2+", label: "Hg²⁺", formulaBase: "Hg", latexBase: "\\text{Hg}", charge: 2 },
  { id: "Al3+", label: "Al³⁺", formulaBase: "Al", latexBase: "\\text{Al}", charge: 3 },
  { id: "Sn2+", label: "Sn²⁺", formulaBase: "Sn", latexBase: "\\text{Sn}", charge: 2 },
  { id: "Pb2+", label: "Pb²⁺", formulaBase: "Pb", latexBase: "\\text{Pb}", charge: 2 },
  { id: "Bi3+", label: "Bi³⁺", formulaBase: "Bi", latexBase: "\\text{Bi}", charge: 3 },
  { id: "Cr3+", label: "Cr³⁺", formulaBase: "Cr", latexBase: "\\text{Cr}", charge: 3 },
  { id: "Mn2+", label: "Mn²⁺", formulaBase: "Mn", latexBase: "\\text{Mn}", charge: 2 },
  { id: "Fe2+", label: "Fe²⁺", formulaBase: "Fe", latexBase: "\\text{Fe}", charge: 2 },
  { id: "Fe3+", label: "Fe³⁺", formulaBase: "Fe", latexBase: "\\text{Fe}", charge: 3 },
];

export const SOLUBILITY_ANIONS: ReadonlyArray<IonSpec> = [
  { id: "Cl-", label: "Cl⁻", formulaBase: "Cl", latexBase: "\\text{Cl}", charge: 1 },
  { id: "Br-", label: "Br⁻", formulaBase: "Br", latexBase: "\\text{Br}", charge: 1 },
  { id: "I-", label: "I⁻", formulaBase: "I", latexBase: "\\text{I}", charge: 1 },
  { id: "NO3-", label: "NO₃⁻", formulaBase: "NO3", latexBase: "\\text{NO}_3", charge: 1, polyatomic: true },
  { id: "CH3COO-", label: "CH₃COO⁻", formulaBase: "CH3COO", latexBase: "\\text{CH}_3\\text{COO}", charge: 1, polyatomic: true, isAcetate: true },
  { id: "S2-", label: "S²⁻", formulaBase: "S", latexBase: "\\text{S}", charge: 2 },
  { id: "SO32-", label: "SO₃²⁻", formulaBase: "SO3", latexBase: "\\text{SO}_3", charge: 2, polyatomic: true },
  { id: "SO42-", label: "SO₄²⁻", formulaBase: "SO4", latexBase: "\\text{SO}_4", charge: 2, polyatomic: true },
  { id: "CO32-", label: "CO₃²⁻", formulaBase: "CO3", latexBase: "\\text{CO}_3", charge: 2, polyatomic: true },
  { id: "SiO32-", label: "SiO₃²⁻", formulaBase: "SiO3", latexBase: "\\text{SiO}_3", charge: 2, polyatomic: true },
  { id: "CrO42-", label: "CrO₄²⁻", formulaBase: "CrO4", latexBase: "\\text{CrO}_4", charge: 2, polyatomic: true },
  { id: "PO43-", label: "PO₄³⁻", formulaBase: "PO4", latexBase: "\\text{PO}_4", charge: 3, polyatomic: true },
  { id: "OH-", label: "OH⁻", formulaBase: "OH", latexBase: "\\text{OH}", charge: 1, polyatomic: true },
  { id: "HCO3-", label: "HCO₃⁻", formulaBase: "HCO3", latexBase: "\\text{HCO}_3", charge: 1, polyatomic: true, extended: true },
];

// Row string mapped in exact order of SOLUBILITY_CATIONS (21 entries)
const RAW_ROWS: Record<string, SolubilityCode[]> = {
  //        H    Li   Na   K    NH4  Cu   Ag   Mg   Ca   Sr   Ba   Zn   Hg   Al   Sn   Pb   Bi   Cr   Mn   Fe2  Fe3
  "Cl-":   ["T", "T", "T", "T", "T", "T", "K", "T", "T", "T", "T", "T", "T", "T", "T", "I", "T", "T", "T", "T", "T"],
  "Br-":   ["T", "T", "T", "T", "T", "T", "K", "T", "T", "T", "T", "T", "T", "T", "T", "I", "T", "T", "T", "T", "T"],
  "I-":    ["T", "T", "T", "T", "T", "-", "K", "T", "T", "T", "T", "T", "K", "T", "I", "I", "-", "T", "T", "T", "-"],
  "NO3-":  ["T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T"],
  "CH3COO-":["T","T", "T", "T", "T", "T", "I", "T", "T", "T", "T", "T", "T", "-", "T", "T", "T", "T", "T", "T", "T"],
  "S2-":   ["T", "T", "T", "T", "T", "K", "K", "-", "T", "T", "T", "K", "K", "-", "K", "K", "K", "-", "K", "K", "-"],
  "SO32-": ["T", "T", "T", "T", "T", "K", "K", "I", "K", "K", "K", "K", "K", "-", "I", "K", "-", "-", "K", "I", "-"],
  "SO42-": ["T", "T", "T", "T", "T", "T", "I", "T", "I", "K", "K", "T", "-", "T", "T", "K", "-", "T", "T", "T", "T"],
  "CO32-": ["T", "T", "T", "T", "T", "-", "K", "K", "K", "K", "K", "K", "-", "-", "I", "K", "-", "-", "K", "K", "-"],
  "SiO32-":["K", "T", "T", "T", "-", "-", "-", "K", "K", "K", "K", "K", "-", "-", "K", "K", "-", "-", "K", "-", "-"],
  "CrO42-":["T", "T", "T", "T", "T", "K", "K", "T", "K", "I", "K", "K", "K", "I", "I", "K", "-", "T", "K", "I", "I"],
  "PO43-": ["T", "K", "T", "T", "T", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "K", "I"],
  "OH-":   ["T", "T", "T", "T", "T", "K", "-", "K", "I", "T", "T", "K", "-", "K", "K", "K", "K", "K", "K", "K", "K"],
  "HCO3-": ["T", "T", "T", "T", "T", "T", "-", "T", "T", "T", "T", "T", "-", "-", "-", "-", "-", "-", "T", "T", "-"],
};

export const SOLUBILITY_MATRIX: Record<string, Record<string, SolubilityCode>> = Object.fromEntries(
  SOLUBILITY_ANIONS.map((anion) => {
    const row = RAW_ROWS[anion.id] ?? [];
    const colMap: Record<string, SolubilityCode> = {};
    SOLUBILITY_CATIONS.forEach((cation, idx) => {
      colMap[cation.id] = row[idx] ?? "-";
    });
    return [anion.id, colMap];
  })
);

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function buildCompoundFromIons(
  cation: IonSpec,
  anion: IonSpec
): { key: string; latex: string; label: string } {
  const key = `${cation.id}_${anion.id}`;

  // Special case: H+ + OH- -> H2O
  if (cation.id === "H+" && anion.id === "OH-") {
    return { key, latex: "\\text{H}_2\\text{O}", label: "H₂O" };
  }

  const g = gcd(cation.charge, anion.charge);
  const cCount = anion.charge / g;
  const aCount = cation.charge / g;

  const formatPart = (ion: IonSpec, count: number) => {
    if (count === 1) return ion.latexBase;
    if (ion.polyatomic) return `(${ion.latexBase})_{${count}}`;
    return `${ion.latexBase}_{${count}}`;
  };

  const formatLabelPart = (ion: IonSpec, count: number) => {
    const subDigits = String(count)
      .split("")
      .map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)] ?? d)
      .join("");
    const baseClean = ion.label.replace(/[⁺⁻²³]/g, "");
    if (count === 1) return baseClean;
    if (ion.polyatomic) return `(${baseClean})${subDigits}`;
    return `${baseClean}${subDigits}`;
  };

  // Organic acetate salts write anion first (e.g. CH3COONa, (CH3COO)2Ca)
  if (anion.isAcetate && cation.id !== "H+") {
    return {
      key,
      latex: `${formatPart(anion, aCount)}${formatPart(cation, cCount)}`,
      label: `${formatLabelPart(anion, aCount)}${formatLabelPart(cation, cCount)}`,
    };
  }
  if (anion.isAcetate && cation.id === "H+") {
    return {
      key,
      latex: "\\text{CH}_3\\text{COOH}",
      label: "CH₃COOH",
    };
  }

  return {
    key,
    latex: `${formatPart(cation, cCount)}${formatPart(anion, aCount)}`,
    label: `${formatLabelPart(cation, cCount)}${formatLabelPart(anion, aCount)}`,
  };
}

export interface PrecipitateNote {
  color: string;
  swatch: string;
  note?: string;
}

export const PRECIPITATE_NOTES: Record<string, PrecipitateNote> = {
  "Ag+_Cl-": { color: "Kết tủa trắng", swatch: "#f8fafc", note: "Bị hoá đen ngoài ánh sáng" },
  "Ag+_Br-": { color: "Kết tủa vàng nhạt", swatch: "#fef9c3" },
  "Ag+_I-": { color: "Kết tủa vàng đậm", swatch: "#facc15" },
  "Pb2+_Cl-": { color: "Ít tan (nước lạnh)", swatch: "#f1f5f9", note: "Tan được trong nước nóng" },
  "Pb2+_I-": { color: "Kết tủa vàng tươi", swatch: "#eab308", note: "Tan trong nước nóng, kết tinh óng ánh khi nguội" },
  "Ba2+_SO42-": { color: "Kết tủa trắng", swatch: "#f8fafc", note: "Không tan trong axit mạnh (nhận biết SO₄²⁻)" },
  "Sr2+_SO42-": { color: "Kết tủa trắng", swatch: "#f8fafc" },
  "Pb2+_SO42-": { color: "Kết tủa trắng", swatch: "#f8fafc" },
  "Ca2+_SO42-": { color: "Ít tan (trắng)", swatch: "#f1f5f9", note: "Thạch cao (CaSO₄·2H₂O)" },
  "Ca2+_CO32-": { color: "Kết tủa trắng", swatch: "#f8fafc", note: "Đá vôi; tan dần trong CO₂ + H₂O dư" },
  "Ba2+_CO32-": { color: "Kết tủa trắng", swatch: "#f8fafc", note: "Tan trong axit giải phóng CO₂" },
  "Mg2+_OH-": { color: "Kết tủa trắng", swatch: "#f8fafc" },
  "Ca2+_OH-": { color: "Ít tan (nước vôi trong)", swatch: "#e2e8f0", note: "Độ tan giảm khi tăng nhiệt độ" },
  "Cu2+_OH-": { color: "Kết tủa xanh lam", swatch: "#3b82f6", note: "Tan trong NH₃ dư tạo phức xanh thẫm" },
  "Fe2+_OH-": { color: "Kết tủa trắng xanh", swatch: "#86efac", note: "Để ngoài không khí hoá nâu đỏ thành Fe(OH)₃" },
  "Fe3+_OH-": { color: "Kết tủa nâu đỏ", swatch: "#991b1b" },
  "Al3+_OH-": { color: "Kết tủa keo trắng", swatch: "#f1f5f9", note: "Hydroxide lưỡng tính, tan trong kiềm mạnh dư" },
  "Zn2+_OH-": { color: "Kết tủa keo trắng", swatch: "#f1f5f9", note: "Lưỡng tính; tan trong kiềm dư & NH₃ dư" },
  "Cr3+_OH-": { color: "Kết tủa lục xám", swatch: "#6b7280", note: "Hydroxide lưỡng tính" },
  "Cu2+_S2-": { color: "Kết tủa đen", swatch: "#1e293b", note: "Không tan trong HCl, H₂SO₄ loãng" },
  "Pb2+_S2-": { color: "Kết tủa đen", swatch: "#1e293b", note: "Không tan trong HCl, H₂SO₄ loãng" },
  "Ag+_S2-": { color: "Kết tủa đen", swatch: "#1e293b", note: "Không tan trong HCl, H₂SO₄ loãng" },
  "Hg2+_S2-": { color: "Kết tủa đen", swatch: "#1e293b" },
  "Fe2+_S2-": { color: "Kết tủa đen", swatch: "#1e293b", note: "Tan được trong HCl, H₂SO₄ loãng" },
  "Zn2+_S2-": { color: "Kết tủa trắng", swatch: "#f8fafc" },
  "Mn2+_S2-": { color: "Kết tủa hồng nhạt", swatch: "#fbcfe8" },
  "Ag+_PO43-": { color: "Kết tủa vàng", swatch: "#facc15" },
  "Ag+_CrO42-": { color: "Kết tủa đỏ gạch", swatch: "#dc2626" },
  "Ba2+_CrO42-": { color: "Kết tủa vàng", swatch: "#facc15" },
  "Pb2+_CrO42-": { color: "Kết tủa vàng", swatch: "#facc15" },
  "H+_SiO32-": { color: "Kết tủa keo trắng", swatch: "#f1f5f9", note: "Axit yếu nhất không tan trong nước" },
};

export interface MetalReactivityItem {
  symbol: string;
  isH?: boolean;
  mnemonic: string;
  note?: string;
}

export const METAL_REACTIVITY_SERIES: ReadonlyArray<MetalReactivityItem> = [
  { symbol: "K", mnemonic: "Khi", note: "Tác dụng H₂O ở nhiệt độ thường" },
  { symbol: "Na", mnemonic: "Nào", note: "Tác dụng H₂O ở nhiệt độ thường" },
  { symbol: "Ba", mnemonic: "Bạn", note: "Tác dụng H₂O ở nhiệt độ thường" },
  { symbol: "Ca", mnemonic: "Cần", note: "Tác dụng H₂O ở nhiệt độ thường" },
  { symbol: "Mg", mnemonic: "May", note: "Khử H⁺ (HCl, H₂SO₄ loãng)" },
  { symbol: "Al", mnemonic: "Áo", note: "Khử H⁺" },
  { symbol: "Zn", mnemonic: "Giáp", note: "Khử H⁺" },
  { symbol: "Fe", mnemonic: "Sắt", note: "Khử H⁺" },
  { symbol: "Ni", mnemonic: "Nhớ", note: "Khử H⁺" },
  { symbol: "Sn", mnemonic: "Sang", note: "Khử H⁺" },
  { symbol: "Pb", mnemonic: "Phố", note: "Khử H⁺" },
  { symbol: "H", isH: true, mnemonic: "Hỏi", note: "Mốc phân chia phản ứng với H⁺" },
  { symbol: "Cu", mnemonic: "Cửa", note: "Không khử H⁺ loãng" },
  { symbol: "Hg", mnemonic: "Hàng", note: "Không khử H⁺ loãng" },
  { symbol: "Ag", mnemonic: "Á", note: "Không khử H⁺ loãng" },
  { symbol: "Pt", mnemonic: "Phi", note: "Chỉ tan trong cường toan" },
  { symbol: "Au", mnemonic: "Âu", note: "Chỉ tan trong cường toan" },
];

export const METAL_REACTIVITY_LATEX =
  "\\text{K, Na, Ba, Ca, Mg, Al, Zn, Fe, Ni, Sn, Pb, }(\\text{H})\\text{, Cu, Hg, Ag, Pt, Au}";

export const ELECTROCHEMICAL_SERIES_LATEX =
  "\\frac{\\text{K}^+}{\\text{K}} < \\frac{\\text{Na}^+}{\\text{Na}} < \\frac{\\text{Mg}^{2+}}{\\text{Mg}} < \\frac{\\text{Al}^{3+}}{\\text{Al}} < \\frac{\\text{Zn}^{2+}}{\\text{Zn}} < \\frac{\\text{Fe}^{2+}}{\\text{Fe}} < \\frac{2\\text{H}^+}{\\text{H}_2} < \\frac{\\text{Cu}^{2+}}{\\text{Cu}} < \\frac{\\text{Fe}^{3+}}{\\text{Fe}^{2+}} < \\frac{\\text{Ag}^+}{\\text{Ag}}";

export const QUICK_SOLUBILITY_RULES: ReadonlyArray<string> = [
  "Tất cả muối Nitrate (NO₃⁻), Acetate (CH₃COO⁻, trừ AgCH₃COO ít tan) và muối của Na⁺, K⁺, Li⁺, NH₄⁺ đều TAN.",
  "Muối Chloride (Cl⁻), Bromide (Br⁻), Iodide (I⁻) đa số TAN, trừ AgCl, AgBr, AgI (không tan) và muối chì(II) (ít tan ở nước lạnh).",
  "Muối Sulfate (SO₄²⁻) đa số TAN, trừ BaSO₄, SrSO₄, PbSO₄ (không tan) và CaSO₄, Ag₂SO₄ (ít tan).",
  "Muối Carbonate (CO₃²⁻), Sulfite (SO₃²⁻), Phosphate (PO₄³⁻), Silicate (SiO₃²⁻) đa số KHÔNG TAN, trừ muối của Na⁺, K⁺, Li⁺, NH₄⁺.",
  "Muối Hydrogencarbonate (HCO₃⁻) đều TAN (lưỡng tính, dễ bị nhiệt phân tạo CO₃²⁻ + CO₂ + H₂O).",
  "Base / Hydroxide (OH⁻) đa số KHÔNG TAN, trừ LiOH, NaOH, KOH, Ba(OH)₂ (tan) và Ca(OH)₂ (ít tan).",
];
