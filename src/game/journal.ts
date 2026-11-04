const NOTE_KEY = "colorless.personal-note.v1";
export function readPersonalNote() {
  try {
    const value = localStorage.getItem(NOTE_KEY);
    return typeof value === "string" ? value.slice(0, 2000) : "";
  } catch {
    return "";
  }
}
export function writePersonalNote(value: string) {
  try {
    localStorage.setItem(NOTE_KEY, value.slice(0, 2000));
    return true;
  } catch {
    return false;
  }
}
