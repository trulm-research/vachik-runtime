// node js/test.mjs [MODEL_DIR ...]      (also: deno run -A, bun)
// Without arguments: loads both engines and checks the error paths (no model needed). With model folders: synthesizes too.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadEngine, encodeWav, SAMPLE_RATE } from "./vachik.js";

const messages = [];
const engine = await loadEngine(undefined, { log: (m) => messages.push(m) });
assert.equal(engine.hasSpanda, true);
const pkg = JSON.parse(await readFile(new URL("./package.json", import.meta.url), "utf8"));
if (engine.version !== null) assert.equal(engine.version, pkg.version, "the .wasm and package.json versions agree");
console.log(`engine version ${engine.version} (package ${pkg.version})`);
const anuOnly = await loadEngine(new URL("./vachik-anu.wasm", import.meta.url));
assert.equal(anuOnly.hasSpanda, false);

assert.throws(() => engine.loadAnu(new Uint8Array(64)), Error, "garbage is refused as a model");
assert.throws(() => engine.loadFiles({}), /not a Vachik voice/);
assert.throws(() => anuOnly.loadSpanda({}), /Anu-only/);

const wav = encodeWav(new Float32Array([0, 1, -1, 0.5]));
assert.equal(wav.length, 44 + 8);
assert.deepEqual([...new Int16Array(wav.buffer, 44, 4)], [0, 32767, -32767, 16384]);

for (const dir of process.argv.slice(2)) {
  const voice = await engine.loadVoice(dir);
  const text = /telugu/i.test(dir) ? "నమస్కారం, మీకు ఏ సహాయం కావాలి?" : "नमस्ते, आप कैसे हैं?";
  const t0 = performance.now(), pcm = voice.synth(text), ms = performance.now() - t0;
  assert.ok(pcm.length > SAMPLE_RATE / 2 && pcm.every(Number.isFinite), "audio comes out");
  assert.ok(pcm.some((v) => Math.abs(v) > 0.01), "audio is not silent");
  assert.throws(() => voice.synth("hello"), /cannot pronounce/);
  assert.equal(voice.synth(text).length, pcm.length, "a voice can be used again after an error");
  voice.free();
  assert.throws(() => voice.synth(text), /freed/);
  console.log(`${dir}: ${voice.family}, ${(pcm.length / SAMPLE_RATE).toFixed(2)} s in ${ms.toFixed(0)} ms`);
}
console.log("ok");
