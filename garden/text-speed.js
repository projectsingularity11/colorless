export const textSpeeds = [
  ["Slow", 27],
  ["Normal", 52],
  ["Fast", 96],
  ["Instant", 0],
];

const storageKey = "undertone.text-speed";
const valid = (value) =>
  typeof value === "string" && textSpeeds.some(([label]) => value === label);

export function readSpeed(storage, reducedMotion) {
  try {
    const saved = storage.getItem(storageKey);
    if (valid(saved)) return saved;
  } catch {}
  return reducedMotion ? "Instant" : "Normal";
}

export function writeSpeed(storage, value) {
  if (!valid(value)) return;
  try {
    storage.setItem(storageKey, value);
  } catch {}
}

export const lettersPerSecond = (value) =>
  textSpeeds.find(([label]) => label === value)?.[1] ?? textSpeeds[1][1];

const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

export const glyphs = (text) =>
  segmenter
    ? Array.from(segmenter.segment(text), ({ segment }) => segment)
    : Array.from(text);
