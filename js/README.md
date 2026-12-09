# vachik (JavaScript)

Vachik text-to-speech voices for Node.js 18+, Deno, Bun and browsers: one ES module over a WebAssembly engine
(112 - 176 KB), no dependencies, no native add-on. Output: 16 kHz mono `Float32Array`.

```js
import { loadEngine, encodeWav } from "vachik";

const engine = await loadEngine();
const voice = await engine.loadVoice("path/to/vachik-anu-hindi-17K");   // a model folder (Node) or base URL (browser)
const pcm = voice.synth("नमस्ते, आप कैसे हैं?");
voice.free();
```

The `.wasm` engines are included here, next to `vachik.js`: `node test.mjs` checks them, and `npm pack` makes the package for
`npm publish`. Voices are downloaded separately from https://huggingface.co/viswamaicoe. Full guide:
[docs/INTEGRATION.md](../docs/INTEGRATION.md#javascript-nodejs-deno-bun-browsers).
