// Vachik voices from Node.js (18+), Deno or Bun, over the WebAssembly engine. From the repository root:
//
//   node examples/node/tts.mjs MODEL_DIR "नमस्ते, आप कैसे हैं?" out.wav
import { writeFile } from "node:fs/promises";
import { loadEngine, encodeWav, SAMPLE_RATE } from "../../js/vachik.js";

const [dir, text, out = "out.wav"] = process.argv.slice(2);
if (!dir || !text) {
  console.error('usage: node tts.mjs MODEL_DIR "text" [out.wav]');
  process.exit(2);
}
try {
  const engine = await loadEngine();
  const voice = await engine.loadVoice(dir);        // Anu or Spanda folder as downloaded from Hugging Face
  const pcm = voice.synth(text);                    // Float32Array, 16 kHz mono
  voice.free();
  await writeFile(out, encodeWav(pcm));
  console.log(`${out}: ${(pcm.length / SAMPLE_RATE).toFixed(2)} s`);
} catch (e) {
  console.error("error:", e.message);
  process.exit(1);
}
