// The mark: a page of work with one line crossed out.
const LINES = [9, 9, 6, 10];
const CUT = 1;

/** Seven lines, eleven across. `part` goes from 0 to 1: the lines are written, then the pen goes through one of them. */
export function mark(ink, part = 1) {
  const written = Math.min(1, part / 0.6) * LINES.length;
  const ruled = Math.round(Math.max(0, (part - 0.6) / 0.4) * 11);
  return Array.from({ length: 7 }, (_, row) => {
    const i = row / 2;
    if (row % 2 || i >= written) return " ".repeat(11);
    const line = "█".repeat(LINES[i]);
    if (i !== CUT) return line.padEnd(11);
    const over = Math.min(ruled, LINES[i]);
    const past = ruled - over;
    return `${ink.over("━".repeat(over))}${ink.rule("█".repeat(LINES[i] - over))}${ink.pen("━".repeat(past))}${" ".repeat(11 - LINES[i] - past)}`;
  });
}

const LETTERS = {
  p: ["", "", "", "#####.", "######", "##..##", "##..##", "######", "#####.", "##....", "##...."],
  l: ["##", "##", "##", "##", "##", "##", "##", "##", "##"],
  a: ["", "", "", ".####.", "....##", ".#####", "##..##", "##..##", ".#####"],
  y: ["", "", "", "##..##", "##..##", "##..##", "##..##", ".#####", "....##", "....##", ".####."],
  b: ["##....", "##....", "##....", "#####.", "######", "##..##", "##..##", "######", "#####."],
  o: ["", "", "", ".####.", "######", "##..##", "##..##", "######", ".####."],
  k: ["##....", "##....", "##....", "##..##", "##.##.", "####..", "####..", "##.##.", "##..##"],
};
/** The word, six lines high and fifty-eight across. */
export function wordmark() {
  const rows = Array.from({ length: 12 }, (_, y) => [..."playbook"].map((c) => LETTERS[c][y] || ".".repeat(LETTERS[c][5].length)).join(".."));
  return [0, 2, 4, 6, 8, 10].map((y) => [...rows[y]].map((c, x) => (c === "#" ? (rows[y + 1][x] === "#" ? "█" : "▀") : rows[y + 1][x] === "#" ? "▄" : " ")).join(""));
}
export function banner(ink, part = 1) {
  const name = ["", ...wordmark()];
  return mark(ink, part).map((l, i) => `${l}   ${ink.bold(name[i])}`);
}

/** The mark as SVG, for everywhere else. */
export function svg({ size = 64, ink = "#0E1116", cut = "#C4C4BC", pen = "#B8471B", ground = "" } = {}) {
  const bars = LINES.map((n, i) => `<rect x="14" y="${16 + i * 18}" width="${n * 6.2}" height="8" fill="${i === CUT ? cut : ink}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 90 94" role="img" aria-label="How I run it">${ground ? `<rect width="90" height="94" fill="${ground}"/>` : ""}${bars.join("")}<path d="M9 40C32 36 56 39 80 35" fill="none" stroke="${pen}" stroke-width="4.5" stroke-linecap="round"/></svg>\n`;
}
