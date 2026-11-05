export const appearanceStorageKey = "aichive.timetable.appearance.v1";
export const blockFields = { name: "과목명", time: "시간", location: "강의실", instructor: "교수명", code: "교과목번호", credits: "학점" } as const;
export type BlockField = keyof typeof blockFields;
export interface TimetableAppearance { fields: BlockField[]; fontSize: number; colorSeed: number; }
export function defaultAppearance(): TimetableAppearance { return { fields: ["name", "time", "location", "instructor"], fontSize: 12, colorSeed: 0 }; }
export function browserAppearance(): TimetableAppearance {
  try { return normalizeAppearance(JSON.parse(localStorage.getItem(appearanceStorageKey) ?? "null")); }
  catch { return defaultAppearance(); }
}

export function normalizeAppearance(value: unknown): TimetableAppearance {
  const defaults = defaultAppearance();
  if (!value || typeof value !== "object") return defaults;
  const stored = value as Partial<TimetableAppearance>;
  const fields = (Object.keys(blockFields) as BlockField[]).filter(field => Array.isArray(stored.fields) && stored.fields.includes(field));
  return {
    fields: fields.length ? fields : defaults.fields,
    fontSize: typeof stored.fontSize === "number" && Number.isFinite(stored.fontSize) ? Math.max(10, Math.min(20, Math.round(stored.fontSize))) : defaults.fontSize,
    colorSeed: Number.isInteger(stored.colorSeed) && stored.colorSeed! >= 0 && stored.colorSeed! <= 0xffffffff ? stored.colorSeed! : defaults.colorSeed,
  };
}

export function nextColorSeed(previous: number): number {
  const next = crypto.getRandomValues(new Uint32Array(1))[0];
  const hue = (previous % 360 + 45 + next % 271) % 360;
  const seed = Math.floor(next / 360) * 360 + hue;
  return seed <= 0xffffffff ? seed : hue;
}

export interface CourseColor { background: string; border: string; text: string; }
function hsl(hue: number, saturation: number, lightness: number): string {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation, h = hue / 60;
  const x = chroma * (1 - Math.abs(h % 2 - 1)), offset = lightness - chroma / 2;
  const rgb = h < 1 ? [chroma, x, 0] : h < 2 ? [x, chroma, 0] : h < 3 ? [0, chroma, x] : h < 4 ? [0, x, chroma] : h < 5 ? [x, 0, chroma] : [chroma, 0, x];
  return "#" + rgb.map(channel => Math.round((channel + offset) * 255).toString(16).padStart(2, "0")).join("");
}
export function coursePalette(seed: number): CourseColor[] {
  // Golden-angle hue spacing keeps the first courses far apart; all fills retain dark readable text in either page theme.
  return Array.from({ length: 48 }, (_, index) => {
    const hue = (seed % 360 + index * 137.508) % 360;
    return { background: hsl(hue, .52 + index % 3 * .04, .84 + index % 4 * .015), border: hsl(hue, .4, .32), text: "#202124" };
  });
}
export function courseColors(codes: string[], seed: number): Map<string, CourseColor> {
  const palette = coursePalette(seed);
  // Shuffle a canonical list with the stored seed: variety without randomizing again on render or refresh.
  const ordered = [...new Set(codes)].sort();
  let random = seed >>> 0 || 0x9e3779b9;
  for (let index = ordered.length - 1; index > 0; index--) {
    random ^= random << 13; random ^= random >>> 17; random ^= random << 5;
    const target = (random >>> 0) % (index + 1);
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  }
  return new Map(ordered.map((code, index) => [code, palette[index % palette.length]]));
}
