# Using the Vachik binaries from your language

Everything here uses the prebuilt binaries; nothing is compiled from the engine's source. Run `scripts/fetch.sh` first
(or unpack the release package for your platform as `vachik/` and copy the `.wasm` files into `js/`).

The interface is the same everywhere:

1. **load** a voice from a model folder (`vachik_anu_load` / `vachik_spanda_load`; a folder holding `encoder.onnx` is Spanda);
2. **synth**: UTF-8 text in, 16 kHz mono `float` samples (-1..1) out;
3. release the samples with **`vachik_free`**;
4. **free** the voice.

- Text is **UTF-8** in Hindi, Telugu or Kannada script. Errors come back as a message (in the `err` buffer in C; as an
  exception or error value in the wrappers). Latin words and unknown characters are refused, not skipped.
- **One voice per thread at a time.** Load one voice per worker, or lock around `synth`.
- `speed <= 0` means the voice's default speed.
- Voices are downloaded separately from https://huggingface.co/viswamaicoe.

## C / C++

```bash
cc examples/c/hello.c -Ivachik/include vachik/lib/libvachik_anu.a -lm -o hello
./hello path/to/vachik-anu-hindi-17K "नमस्ते, आप कैसे हैं?"
```

```c
#include "vachik_anu.h"

char err[512];
vachik_anu *v = vachik_anu_load("vachik-anu-hindi-17K", err, sizeof err);
float *pcm; int n;
if (v && vachik_anu_synth(v, "नमस्ते", 0, &pcm, &n, err, sizeof err) == 0) { /* n samples */ vachik_free(pcm); }
vachik_anu_free(v);
```

From C++ wrap the include in `extern "C" { ... }`. `vachik_anu_load_mem` / `vachik_spanda_load_mem` take the model bytes
instead of a path (no file system needed). On Windows the package holds `vachik_anu.dll` with its import library
`vachik_anu.lib` (works with MSVC and MinGW) and a MinGW static library `libvachik_anu.a`.

## Python

`ctypes` on the shared library: no compiler and no packages.

```bash
python3 examples/python/vachik.py path/to/vachik-anu-hindi-17K "नमस्ते, आप कैसे हैं?" out.wav
```

```python
from vachik import Voice, write_wav        # examples/python/vachik.py: copy it next to your code

with Voice("path/to/vachik-anu-hindi-17K") as voice:
    pcm = voice.synth("नमस्ते")              # array('f'); numpy.frombuffer(pcm, dtype="float32") if you use numpy
write_wav("out.wav", pcm)
```

The library is looked up in `$VACHIK_LIB`, then in `vachik/lib/` of this repository. `ctypes` releases the GIL during
`synth`, so threads can synthesize in parallel as long as each has its own `Voice`.

## Go

cgo links the static library: the result is one binary with no runtime dependency.

```bash
cd examples/go && go build -o vachik-go . && ./vachik-go path/to/vachik-anu-hindi-17K "नमस्ते" out.wav
```

```go
v, err := Open("path/to/vachik-anu-hindi-17K")
if err != nil { log.Fatal(err) }
defer v.Close()
pcm, err := v.Synth("नमस्ते", 0)            // []float32, 16 kHz mono
```

The two `#cgo` lines at the top of `main.go` point at `include/` and `vachik/lib/`; change them when you copy the wrapper
into your own module. To cross-compile, fetch the other platform's package (`VACHIK_PLATFORM=linux-arm64 scripts/fetch.sh`)
and build with a matching C cross-compiler.

## Rust

`build.rs` links the prebuilt static library; the `extern "C"` declarations and a safe `Voice` wrapper are in `src/main.rs`.

```bash
cd examples/rust && cargo run --release -- path/to/vachik-anu-hindi-17K "नमस्ते" out.wav
```

```rust
let mut voice = Voice::open("path/to/vachik-anu-hindi-17K")?;
let pcm: Vec<f32> = voice.synth("नमस्ते", 0.0)?;      // 16 kHz mono
```

`VACHIK_LIB_DIR` points `build.rs` at another library folder. On Windows use a `-gnu` Rust toolchain for the static
library, or link `vachik_anu.dll` through `vachik_anu.lib`.

## JavaScript (Node.js, Deno, Bun, browsers)

[`js/vachik.js`](../js/vachik.js) is one dependency-free ES module (with TypeScript types) around the WebAssembly engine;
the same file runs in Node.js 18+, Deno, Bun and browsers. `scripts/fetch.sh` puts `vachik.wasm` (Anu + Spanda) and
`vachik-anu.wasm` (Anu only, smaller) next to it. The release also has the whole `js/` folder as one installable package:
`npm install ./vachik-VERSION.tgz`.

```bash
node js/test.mjs                 # self-test; add model folders as arguments to synthesize too
node examples/node/tts.mjs path/to/vachik-anu-hindi-17K "नमस्ते, आप कैसे हैं?" out.wav
```

```js
import { writeFile } from "node:fs/promises";
import { loadEngine, encodeWav } from "./js/vachik.js";       // "vachik" when installed as a package

const engine = await loadEngine();                            // vachik.wasm next to vachik.js
const voice = await engine.loadVoice("path/to/vachik-anu-hindi-17K");   // Anu or Spanda folder
const pcm = voice.synth("नमस्ते");                             // Float32Array, 16 kHz mono; throws Error on refused text
await writeFile("out.wav", encodeWav(pcm));
voice.free();
```

**Browsers**: serve this folder with any static server (`python3 -m http.server`) and open `/examples/web/`.

```html
<script type="module">
import { loadEngine, SAMPLE_RATE } from "./js/vachik.js";

const engine = await loadEngine();                                      // fetches ./js/vachik.wasm
const voice = await engine.loadVoice("/models/vachik-anu-hindi-17K");   // fetches model.safetensors + config.json
button.onclick = () => {
  const pcm = voice.synth("नमस्ते");
  const audio = new AudioContext(), buffer = audio.createBuffer(1, pcm.length, SAMPLE_RATE);
  buffer.copyToChannel(pcm, 0);
  const source = audio.createBufferSource(); source.buffer = buffer; source.connect(audio.destination); source.start();
};
</script>
```

`web/build.py` builds the complete demo page as a single HTML file with the engine and voices embedded (see the README).

| call | |
|---|---|
| `loadEngine(source?, { log }?)` | `source`: URL / path / bytes of a `.wasm`, or a `WebAssembly.Module`; default `vachik.wasm` beside the module |
| `engine.loadVoice(dirOrUrl, family?)` | a model folder on disk (Node) or a base URL (browser; `"spanda"` for a Spanda folder) |
| `engine.loadAnu(model, configJson?)` | from the `model.safetensors` bytes |
| `engine.loadSpanda({ encoder, decoder, conditioning, vocoder_step, config, tokenizer })` | from the four `.onnx` files' bytes and the two JSON texts |
| `engine.loadFiles({ name: bytes })` | from files by name, e.g. an `<input type="file" multiple>` |
| `voice.synth(text, speed = 0)` | `Float32Array`, 16 kHz mono |
| `voice.free()` | release the voice |
| `encodeWav(pcm)` | `Uint8Array` of a 16-bit WAV file |
| `engine.version` | the engine's version |

`synth` is synchronous: for long texts in a browser, run the engine in a Web Worker. Bundlers (Vite, webpack 5, esbuild)
pick up the `.wasm` through `new URL("./vachik.wasm", import.meta.url)`; otherwise pass its URL or bytes to `loadEngine`.
The module is ESM: from CommonJS use `const { loadEngine } = await import("vachik")`.

## Android (Java / Kotlin)

Download `vachik-runtime-VERSION-android.zip` from the release.

1. Copy its `jniLibs/` folder to `app/src/main/jniLibs/` (arm64-v8a, armeabi-v7a, x86_64, x86).
2. Copy `java/org/vachik/Vachik.java` (also [`android/Vachik.java`](../android/Vachik.java) here) to
   `app/src/main/java/org/vachik/`. The class must stay in the package `org.vachik`: the library's JNI functions carry that name.
3. Ship a voice: put the model folder in the app's files directory and call `Vachik.open(dir)`, or read an Anu
   `model.safetensors` straight from assets and call `Vachik.openAnu(bytes, configJson)`.

```kotlin
val bytes = assets.open("vachik-anu-hindi-17K/model.safetensors").readBytes()
val config = assets.open("vachik-anu-hindi-17K/config.json").bufferedReader().readText()
Vachik.openAnu(bytes, config).use { voice ->
    val pcm = voice.synth("नमस्ते", 0f)                 // FloatArray, 16 kHz mono; errors throw IllegalArgumentException
    val track = AudioTrack.Builder()
        .setAudioFormat(AudioFormat.Builder().setSampleRate(Vachik.SAMPLE_RATE)
            .setEncoding(AudioFormat.ENCODING_PCM_FLOAT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
        .setBufferSizeInBytes(pcm.size * 4).setTransferMode(AudioTrack.MODE_STATIC).build()
    track.write(pcm, 0, pcm.size, AudioTrack.WRITE_BLOCKING)
    track.play()
}
```

Call `synth` off the main thread. The libraries support Android 5.0 (API 21) upward and 16 KB pages (Android 15+).

## Other languages

Anything that can call C works the same way against the shared library in `vachik/lib/`:

- **C# / .NET**: `[DllImport("vachik_anu")]`; marshal text as UTF-8 (`byte[]` with a trailing 0).
- **Java on a desktop JVM (22+)**: the Foreign Function & Memory API (`java.lang.foreign`) on the shared library.
- **Dart / Flutter**: `dart:ffi` with `DynamicLibrary.open`; on Android use the `jniLibs` above.
- **Ruby, Lua, Julia, Zig, Nim ...**: their FFI on the same functions.

Always release returned sample buffers with `vachik_free` from the same library, never with the host language's own
`free`: on Windows a DLL and its caller can have different C runtimes.
