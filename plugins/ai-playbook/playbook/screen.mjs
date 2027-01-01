// The terminal: keys in, lines out, and everything put back as it was however it ends. No package is used.
import { StringDecoder } from "node:string_decoder";

const SEQUENCES = { A: "up", B: "down", C: "right", D: "left", H: "home", F: "end", Z: "backtab", "1~": "home", "7~": "home", "4~": "end", "8~": "end", "5~": "pageup", "6~": "pagedown", "3~": "delete" };
const SINGLE = { "\r": "enter", "\n": "enter", "\t": "tab", "\x7f": "back", "\b": "back", "\x03": "quit", "\x04": "quit", "\x15": "clear", "\x1a": "suspend", "\x10": "up", "\x0e": "down" };

/** Turns what the terminal sent into keys. Anything incomplete comes back as `rest`, to go in front of the next lot. */
export function readKeys(s) {
  const keys = [];
  while (s) {
    if (s[0] === "\x1b") {
      const ground = /^\x1b\]11;(?:rgba?:)?([^\x07\x1b]*)(?:\x07|\x1b\\)/.exec(s);
      const other = /^\x1b[\]P][^\x07\x1b]*(?:\x07|\x1b\\)/.exec(s);
      const code = /^\x1b(?:\[([\d;?<>=]*[@-~])|O([@-~]))/.exec(s);
      if (ground) {
        keys.push({ name: "ground", text: ground[1] });
        s = s.slice(ground[0].length);
      } else if (other) s = s.slice(other[0].length);
      else if (code) {
        const name = SEQUENCES[(code[1] ?? code[2]).replace(/^1;\d+(?=[A-H])/, "").replace(/;\d+~$/, "~")];
        if (name) keys.push({ name });
        s = s.slice(code[0].length);
      } else if (s === "\x1b" || /^\x1b(?:\[[\d;?<>=]*|O|[\]P][^\x07]*)$/.test(s)) return { keys, rest: s };
      else {
        keys.push({ name: "esc" });
        s = s.slice(1);
      }
    } else {
      const ch = String.fromCodePoint(s.codePointAt(0));
      s = s.slice(ch.length);
      if (SINGLE[ch]) keys.push({ name: SINGLE[ch] });
      else if (ch >= " ") keys.push({ name: "text", text: ch });
    }
  }
  return { keys, rest: "" };
}

/** How many colours may be used: 0 for none, 4 for the terminal's own sixteen, 8 for 256, or 24 for all of them. */
export function depthOf(env, tty) {
  if (!tty || env.NO_COLOR || env.TERM === "dumb") return 0;
  if (/^(truecolor|24bit)$/i.test(env.COLORTERM ?? "") || /direct|kitty|ghostty|alacritty/.test(env.TERM ?? "")) return 24;
  return /256/.test(env.TERM ?? "") ? 8 : 4;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function near([r, g, b]) {
  const steps = [0, 95, 135, 175, 215, 255];
  const at = (v) => steps.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(steps[best] - v) ? i : best), 0);
  const cube = [at(r), at(g), at(b)];
  const grey = Math.max(0, Math.min(23, Math.round(((r + g + b) / 3 - 8) / 10)));
  const far = (c) => (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
  return far(cube.map((i) => steps[i])) <= far([8 + grey * 10, 8 + grey * 10, 8 + grey * 10]) ? 16 + 36 * cube[0] + 6 * cube[1] + cube[2] : 232 + grey;
}

// Ink, grey and one pen, each as it looks on a dark ground, on a light one, and in a terminal with only sixteen colours.
// The pen is for what's crossed out and the notes beside it. Nothing else is coloured.
const INKS = {
  pen: ["#EE8A5A", "#B8471B", 33],
  dim: ["#9A9FA9", "#5F656F", 90],
  rule: ["#4A4E57", "#C9CAC5", 90],
};
export function paints(depth, light) {
  const wrap = (on, off) => (s) => (depth && s ? `\x1b[${on}m${s}\x1b[${off}m` : s);
  const code = (name, ground) => {
    const [dark, pale, basic] = INKS[name];
    const c = rgb(light ? pale : dark);
    if (depth < 8) return ground ? basic + 10 : basic;
    return depth === 24 ? `${ground ? 48 : 38};2;${c.join(";")}` : `${ground ? 48 : 38};5;${near(c)}`;
  };
  const out = { bold: wrap(1, 22), reverse: wrap(7, 27), cut: wrap(`9;${code("pen")}`, "29;39"), over: wrap(`${code("pen")};${code("rule", true)}`, "39;49") };
  for (const name of Object.keys(INKS)) out[name] = wrap(code(name), 39);
  return out;
}

const CODE = /\x1b\[[\d;]*m/g;
export const bare = (s) => s.replace(CODE, "");
export const wide = (s) => [...bare(s)].length;
export const pad = (s, n) => s + " ".repeat(Math.max(0, n - wide(s)));
/** Cuts a line to `n` letters without losing its colours, and shows that it was cut. */
export function clip(s, n) {
  if (wide(s) <= n) return s;
  let out = "";
  let used = 0;
  for (let i = 0; i < s.length && used < n - 1; ) {
    CODE.lastIndex = i;
    const m = CODE.exec(s);
    if (m && m.index === i) {
      out += m[0];
      i += m[0].length;
    } else {
      const ch = String.fromCodePoint(s.codePointAt(i));
      out += ch;
      i += ch.length;
      used += 1;
    }
  }
  CODE.lastIndex = 0;
  return `${out.trimEnd()}…\x1b[0m`;
}
/** Breaks plain words into lines. */
export function fold(s, n) {
  const out = [];
  let line = "";
  for (const word of String(s).split(/\s+/)) {
    if (line && wide(line) + 1 + wide(word) > n) {
      out.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

/** Ctrl+C from anywhere. Leaving is one thing, and it's always tidy. */
export class Left extends Error {}

/** Takes the terminal over while `use` runs, then gives it back, even after a fault. */
export async function onScreen(use, { input = process.stdin, output = process.stdout, env = process.env } = {}) {
  const decoder = new StringDecoder("utf8");
  const waiting = [];
  let held = "";
  let timer;
  let wake;
  let on = false;
  const enter = () => {
    if (on) return;
    on = true;
    input.setRawMode(true);
    input.resume();
    output.write("\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H");
  };
  const leave = () => {
    if (!on) return;
    on = false;
    output.write("\x1b[0m\x1b[?25h\x1b[?1049l");
    try {
      input.setRawMode(false);
    } catch {
      // The terminal has gone.
    }
  };
  const depth = depthOf(env, true);
  const give = (k) => {
    if (k.name === "ground") {
      const v = k.text.split("/").map((h) => parseInt(h.slice(0, 2), 16));
      if (v.length >= 3 && v.every((x) => x >= 0)) {
        screen.light = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11 > 140;
        screen.ink = paints(depth, screen.light);
      }
      k = { name: "resize" };
    }
    if (wake) {
      const w = wake;
      wake = undefined;
      w(k);
    } else if (k.name !== "resize" || waiting.at(-1)?.name !== "resize") waiting.push(k);
  };
  const heard = (b) => {
    clearTimeout(timer);
    const r = readKeys(held + decoder.write(b));
    held = r.rest;
    for (const k of r.keys) give(k);
    // An escape on its own is the key. An escape with more coming is the start of another key.
    if (held) timer = setTimeout(() => {
      held = "";
      give({ name: "esc" });
    }, 40);
  };
  const resized = () => {
    output.write("\x1b[2J");
    give({ name: "resize" });
  };
  const ended = () => {
    leave();
    process.exit(143);
  };
  const light = /;(7|15)$/.test(env.COLORFGBG ?? "");
  const screen = {
    get cols() {
      return output.columns || 80;
    },
    get rows() {
      return output.rows || 24;
    },
    depth,
    light,
    ink: paints(depth, light),
    still: Boolean(env.PLAYBOOK_STILL),
    paint(lines) {
      const w = this.cols;
      output.write(`\x1b[?2026h\x1b[H${lines.slice(0, this.rows).map((l) => `${clip(l, w)}\x1b[0m\x1b[K`).join("\r\n")}\x1b[J\x1b[?2026l`);
    },
    /** The next key, or a tick if none comes in `ms`. */
    async key(ms) {
      const k =
        waiting.shift() ??
        (await new Promise((done) => {
          const t = ms === undefined ? undefined : setTimeout(() => {
            wake = undefined;
            done({ name: "tick" });
          }, ms);
          wake = (x) => {
            clearTimeout(t);
            done(x);
          };
        }));
      if (k.name === "quit") throw new Left();
      if (k.name === "suspend") {
        if (process.platform === "win32") return this.key(ms);
        leave();
        const back = new Promise((r) => process.once("SIGCONT", r));
        process.kill(process.pid, "SIGTSTP");
        await back;
        enter();
        return { name: "resize" };
      }
      return k;
    },
  };
  process.on("exit", leave);
  process.on("SIGTERM", ended);
  process.on("SIGHUP", ended);
  output.on("resize", resized);
  input.on("data", heard);
  try {
    enter();
    output.write("\x1b]11;?\x07"); // Asks what colour the ground is. A terminal that doesn't know says nothing.
    return await use(screen);
  } catch (e) {
    if (e instanceof Left) return undefined;
    throw e;
  } finally {
    clearTimeout(timer);
    leave();
    input.off("data", heard);
    output.off("resize", resized);
    process.off("SIGTERM", ended);
    process.off("SIGHUP", ended);
    process.off("exit", leave);
    input.pause();
  }
}

/** Draws, waits for a key, and draws again until a key gives an answer. `frames` brings the first drawing in; any key ends that. */
export async function until(s, draw, onKey, frames = 0) {
  let step = s.still ? frames : 0;
  for (;;) {
    s.paint(draw(frames ? Math.min(1, step / frames) : 1));
    const k = await s.key(step < frames ? 33 : undefined);
    if (k.name === "tick") {
      step += 1;
      continue;
    }
    if (k.name === "resize") continue;
    step = frames;
    const r = await onKey(k);
    if (r !== undefined) return r;
  }
}
