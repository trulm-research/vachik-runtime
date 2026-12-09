/* Vachik voices for JavaScript: Node.js, Deno, Bun and browsers, over the WebAssembly engine (no native add-on, no
 * dependencies). The engines vachik.wasm (Anu + Spanda) and vachik-anu.wasm (Anu only, smaller) belong next to this file.
 *
 *   import { loadEngine, encodeWav } from "./vachik.js";
 *   const engine = await loadEngine();                               // or loadEngine(urlOrPathOrBytes)
 *   const voice = await engine.loadVoice("path/to/vachik-anu-hindi-17K");        // Node / Deno / Bun: a model folder
 *   const voice = engine.loadAnu(modelBytes, configJsonText);                    // anywhere: the model.safetensors bytes
 *   const pcm = voice.synth("नमस्ते");                                // Float32Array, 16 kHz mono, -1..1
 *   voice.free();
 *
 * synth() is synchronous and takes ~1/20 of the audio's duration: in a browser call it from a Web Worker for long texts. */

export const SAMPLE_RATE = 16000;

const SPANDA_GRAPHS = ["encoder", "decoder", "conditioning", "vocoder_step"];
const isNode = typeof process !== "undefined" && !!(process.versions && process.versions.node);
const hasScheme = (s) => /^[a-z][a-z0-9+.-]+:/i.test(s) && !/^[a-z]:[\\/]/i.test(s);     // "https:..." but not "C:\..."

async function readBytes(src) {
  if (src instanceof ArrayBuffer || ArrayBuffer.isView(src)) return src;
  const isUrl = src instanceof URL || hasScheme(String(src));
  if (isNode && (!isUrl || new URL(src).protocol === "file:")) {
    const { readFile } = await import("node:fs/promises");
    return readFile(isUrl ? new URL(src) : src);
  }
  const res = await fetch(src);
  if (!res.ok) throw new Error(`cannot fetch ${res.url || src}: HTTP ${res.status}`);
  return res.arrayBuffer();
}

const asBytes = (b) => (b instanceof Uint8Array ? b : ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b));
const asText = (t) => (t == null ? null : typeof t === "string" ? t : new TextDecoder().decode(asBytes(t)));

/** The engine needs a few WASI calls only for libc start-up and messages: there is no file system behind them. */
function wasiImports(memory, log) {
  const dv = () => new DataView(memory().buffer);
  const zero2 = (a, b) => { dv().setUint32(a, 0, true); dv().setUint32(b, 0, true); return 0; };
  const wasi = {
    environ_sizes_get: zero2,
    environ_get: () => 0,
    args_sizes_get: zero2,
    args_get: () => 0,
    clock_time_get(id, precision, out) { dv().setBigUint64(out, BigInt(Math.round(performance.now() * 1e6)), true); return 0; },
    fd_write(fd, iovs, n, written) {
      let total = 0, text = "";
      for (let i = 0; i < n; i++) {
        const p = dv().getUint32(iovs + 8 * i, true), len = dv().getUint32(iovs + 8 * i + 4, true);
        text += new TextDecoder().decode(new Uint8Array(memory().buffer, p, len));
        total += len;
      }
      dv().setUint32(written, total, true);
      if (text.trim()) log(text.trim());
      return 0;
    },
    fd_prestat_get: () => 8,                                   // EBADF: no pre-opened directories
    proc_exit(code) { throw new Error(`vachik engine exited with code ${code}`); },
  };
  return { wasi_snapshot_preview1: new Proxy(wasi, { get: (t, k) => t[k] || (() => 52) }) };      // 52 = ENOSYS
}

/** One loaded voice. Call free() when done with it. */
export class Voice {
  constructor(engine, handle, family) {
    this._engine = engine; this._handle = handle;
    this.family = family;                                      // "anu" | "spanda"
    this.sampleRate = SAMPLE_RATE;
  }

  /** Text (Hindi / Telugu / Kannada script) to a Float32Array of 16 kHz mono samples. speed <= 0: the voice's default. */
  synth(text, speed = 0) {
    if (!this._handle) throw new Error("this voice was freed");
    const e = this._engine, x = e._x, p = e._cstr(String(text));
    let n;
    try { n = (this.family === "spanda" ? x.vs_synth : x.va_synth)(this._handle, p, speed); }
    finally { x.va_free(p); }
    if (n < 0) throw new Error(e._error());
    return new Float32Array(x.memory.buffer, x.va_audio(), n).slice();
  }

  free() {
    if (!this._handle) return;
    (this.family === "spanda" ? this._engine._x.vs_unload : this._engine._x.va_unload)(this._handle);
    this._handle = 0;
  }
}

export class Engine {
  constructor(instance) {
    this._x = instance.exports;
    if (this._x._initialize) this._x._initialize();
    /** false for the Anu-only module (vachik-anu.wasm) */
    this.hasSpanda = typeof this._x.vs_load === "function";
    /** the engine's library version, e.g. "0.1.0" (null for engines built before versions existed) */
    this.version = this._x.va_version ? this._string(this._x.va_version()) : null;
  }

  _put(bytes) {
    const b = asBytes(bytes), p = this._x.va_alloc(Math.max(1, b.length));
    if (!p) throw new Error("out of WebAssembly memory");
    new Uint8Array(this._x.memory.buffer, p, b.length).set(b);
    return p;
  }
  _cstr(s) { const b = new TextEncoder().encode(s), z = new Uint8Array(b.length + 1); z.set(b); return this._put(z); }
  _string(p) {
    const u = new Uint8Array(this._x.memory.buffer, p);
    let end = 0; while (u[end]) end++;
    return new TextDecoder().decode(u.subarray(0, end));
  }
  _error() { return this._string(this._x.va_error()) || "unknown error"; }

  /** An Anu voice: the model.safetensors bytes and, optionally, the config.json text (default speed, language). */
  loadAnu(model, configJson = null) {
    const x = this._x, m = asBytes(model), p = this._put(m), cfg = asText(configJson), c = cfg ? this._cstr(cfg) : 0;
    const h = x.va_load(p, m.length, c);
    x.va_free(p); if (c) x.va_free(c);
    if (!h) throw new Error(this._error());
    return new Voice(this, h, "anu");
  }

  /** A Spanda voice: { encoder, decoder, conditioning, vocoder_step } = the four .onnx files' bytes, config and
   *  tokenizer = the config.json / tokenizer.json texts. */
  loadSpanda({ encoder, decoder, conditioning, vocoder_step, config, tokenizer }) {
    if (!this.hasSpanda) throw new Error("this engine is Anu-only (vachik-anu.wasm): load vachik.wasm for Spanda voices");
    const x = this._x, graphs = [encoder, decoder, conditioning, vocoder_step].map(asBytes);
    const ps = graphs.map((g) => this._put(g)), c = this._cstr(asText(config)), t = this._cstr(asText(tokenizer));
    const h = x.vs_load(ps[0], graphs[0].length, ps[1], graphs[1].length, ps[2], graphs[2].length, ps[3], graphs[3].length, c, t);
    ps.forEach((p) => x.va_free(p)); x.va_free(c); x.va_free(t);
    if (!h) throw new Error(this._error());
    return new Voice(this, h, "spanda");
  }

  /** A voice from its files by name, e.g. from an <input type="file" multiple> or a fetch of each file:
   *  { "model.safetensors": bytes, "config.json": ... } or { "encoder.onnx": bytes, ..., "tokenizer.json": ... }. */
  loadFiles(files) {
    if (files["encoder.onnx"]) {
      const need = [...SPANDA_GRAPHS.map((g) => g + ".onnx"), "config.json", "tokenizer.json"].filter((f) => !files[f]);
      if (need.length) throw new Error("Spanda voice: missing " + need.join(", "));
      const graphs = Object.fromEntries(SPANDA_GRAPHS.map((g) => [g, files[g + ".onnx"]]));
      return this.loadSpanda({ ...graphs, config: files["config.json"], tokenizer: files["tokenizer.json"] });
    }
    if (!files["model.safetensors"]) throw new Error("not a Vachik voice: no model.safetensors or encoder.onnx");
    return this.loadAnu(files["model.safetensors"], files["config.json"] || null);
  }

  /** A model folder as downloaded from Hugging Face. Node.js / Deno / Bun: a path on disk. Browsers: a base URL
   *  (the files are fetched from baseUrl/model.safetensors ...; pass family "spanda" for a Spanda folder). */
  async loadVoice(dir, family = null) {
    const files = {};
    if (isNode && !hasScheme(String(dir))) {
      const { readFile, readdir } = await import("node:fs/promises");
      const { join } = await import("node:path");
      const present = new Set(await readdir(dir));
      const want = present.has("encoder.onnx") ? [...SPANDA_GRAPHS.map((g) => g + ".onnx"), "config.json", "tokenizer.json"]
                                               : ["model.safetensors", "config.json"];
      for (const f of want) if (present.has(f)) files[f] = await readFile(join(dir, f));
    } else {
      const base = String(dir).replace(/\/?$/, "/");
      const want = family === "spanda" ? [...SPANDA_GRAPHS.map((g) => g + ".onnx"), "config.json", "tokenizer.json"]
                                       : ["model.safetensors", "config.json"];
      for (const f of want) files[f] = await readBytes(base + f);
    }
    return this.loadFiles(files);
  }
}

/** Load the WebAssembly engine. source: a URL or path to vachik.wasm / vachik-anu.wasm, its bytes, or a compiled
 *  WebAssembly.Module; default: vachik.wasm next to this file. options.log receives the engine's messages. */
export async function loadEngine(source, { log = (m) => console.warn("[vachik]", m) } = {}) {
  let exports = null;
  const imports = wasiImports(() => exports.memory, log);
  const module = source instanceof WebAssembly.Module ? source
    : await WebAssembly.compile(await readBytes(source || new URL("./vachik.wasm", import.meta.url)));
  const instance = await WebAssembly.instantiate(module, imports);
  exports = instance.exports;
  return new Engine(instance);
}

/** Samples to the bytes of a 16-bit mono WAV file (the same bytes the vachik-anu command-line tool writes). */
export function encodeWav(pcm, sampleRate = SAMPLE_RATE) {
  const out = new Uint8Array(44 + pcm.length * 2), dv = new DataView(out.buffer), data = pcm.length * 2;
  const tag = (at, s) => { for (let i = 0; i < 4; i++) out[at + i] = s.charCodeAt(i); };
  tag(0, "RIFF"); dv.setUint32(4, 36 + data, true); tag(8, "WAVE"); tag(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sampleRate, true); dv.setUint32(28, sampleRate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  tag(36, "data"); dv.setUint32(40, data, true);
  for (let i = 0; i < pcm.length; i++) {
    const v = Math.max(-1, Math.min(1, pcm[i]));
    dv.setInt16(44 + 2 * i, Math.trunc(Math.fround(Math.fround(v * 32767) + (v >= 0 ? 0.5 : -0.5))), true);
  }
  return out;
}
