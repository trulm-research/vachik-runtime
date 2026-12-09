# vachik-runtime

Ready-to-use binaries of the Vachik text-to-speech engine: **Anu** (complete Hindi / Telugu voices in 17 - 105 KB of
weights) and **Spanda** (the 1M / 5M voices). One small native library or WebAssembly module, no Python, no ONNX Runtime,
no GPU, no network: text in, 16 kHz audio out.

| | |
|---|---|
| **Download** | 233 - 413 KB per platform: command-line tools, static and shared library, headers |
| **Smallest complete system** | 86 KB: one executable (69 KB) plus a Hindi voice (17 KB) |
| **In the browser** | 109 KB WebAssembly engine (172 KB with Spanda) |
| **Speed** | 11 - 51 times faster than real time on one arm64 core, no GPU |
| **Memory** | 7 - 36 MB for the whole process, voice included |
| **Dependencies** | none |

Measured on an Apple M2; details per platform and voice in [BENCHMARK.md](BENCHMARK.md).

This repository holds everything you need to *use* the engine: the binaries for every platform, headers, language
wrappers and examples. Clone it and nothing needs compiling or downloading except a voice.

| you want | it is in |
|---|---|
| command-line tool, C library (Linux, macOS, Windows; x86_64 + arm) | [`prebuilt/PLATFORM/`](prebuilt) `bin/` and `lib/`, headers in [`include/`](include) |
| Node.js / browser | [`js/`](js): `vachik.wasm` (Anu + Spanda), `vachik-anu.wasm` (Anu only) and the wrapper `vachik.js` |
| Android | [`prebuilt/android/jniLibs/`](prebuilt/android/jniLibs) and [`android/Vachik.java`](android/Vachik.java) |

The same binaries are attached to each [release](https://github.com/trulm-research/vachik-runtime/releases) as one archive per platform, with
a `SHA256SUMS` file, for those who want a single platform without cloning.

## Quick start

```bash
git clone https://github.com/trulm-research/vachik-runtime && cd vachik-runtime
scripts/setup.sh                                 # copies this machine's binaries from prebuilt/ to vachik/
scripts/fetch_voice.sh vachik-anu-hindi-17K      # a voice from Hugging Face into models/
vachik/bin/vachik-anu -m models/vachik-anu-hindi-17K -o hello.wav "नमस्ते, बताइए मैं आपकी क्या सहायता कर सकता हूँ?"
```

Voices are separate downloads from https://huggingface.co/viswamaicoe. The engine supports twelve of them (Anu and
Spanda families, Hindi and Telugu): [docs/VOICES.md](docs/VOICES.md) lists them and shows how to download them. Text must be in Hindi, Telugu or Kannada script (numbers, dates, `%` and `₹` are read out); Latin words are refused with a message.

On Windows without a Unix shell, use `prebuilt\windows-x86_64\bin\vachik-anu.exe` directly; for the examples, copy
`prebuilt\windows-x86_64` to `vachik` and `include` to `vachik\include`.

## Browser demo

Two demo pages show the engine running entirely inside a browser tab. Each is one self-contained HTML file with the
WebAssembly engine and the voices embedded: no server, no installation, and nothing you type leaves the page.

| page | voices | size |
|---|---|---|
| `demo/vachik-anu-browser.html` | five Anu voices (Hindi 17K, 53K, 105K binary; Telugu 17K, 53K) | 496 KB |
| `demo/vachik-spanda-browser.html` | three Spanda 1M voices (Hindi, Hindi call-centre, Telugu call-centre) plus two Anu voices | 4.2 MB |

**1. Build the pages** (needs Python 3 and `curl`; about 3 MB of voices are downloaded once):

```bash
scripts/fetch_voice.sh demo
python3 web/build.py models demo/vachik-anu-browser.html
python3 web/build.py --spanda models demo/vachik-spanda-browser.html
```

**2. Open a page**: double-click the file, or from a terminal:

```bash
open demo/vachik-anu-browser.html          # macOS
xdg-open demo/vachik-anu-browser.html      # Linux
start demo\vachik-anu-browser.html         # Windows
```

Use `demo/vachik-spanda-browser.html` in the same way for the Spanda page. Any current browser works (Chrome, Edge,
Firefox, Safari), also offline.

**3. Try it**: choose a voice, type or pick a sentence in Hindi or Telugu script, and press **Speak**. The page shows
the waveform, how long the audio is and how long it took to compute; **Play again** repeats the last result.

The pages embed the voices, so the voices' licences apply to any copy of a page you publish.

To use the engine in your own page or application instead (JavaScript, C, Python, Go, Rust, Android), see
[docs/INTEGRATION.md](docs/INTEGRATION.md).

## What is in `prebuilt/PLATFORM`

```
bin/vachik-anu            command-line tool, Anu + Spanda voices (static on Linux: no libraries needed)
bin/vachik-anu-tiny       the same for Anu voices only, as small as possible
lib/libvachik_anu.a       static library
lib/libvachik_anu.so      shared library (.dylib on macOS; vachik_anu.dll + vachik_anu.lib on Windows)
```

`PLATFORM` is `linux-x86_64`, `linux-arm64`, `linux-armv7`, `macos-x86_64`, `macos-arm64`, `windows-x86_64` or
`windows-arm64`. The headers `vachik_anu.h` and `vachik_spanda.h` are in `include/`, the same for every platform.

The Linux libraries need glibc 2.17 or newer (any distribution since 2014). macOS binaries are ad-hoc signed.

## Use it from your language

| language | start here |
|---|---|
| C / C++ | [`examples/c`](examples/c/hello.c) |
| Python | [`examples/python/vachik.py`](examples/python/vachik.py) (ctypes, no packages) |
| Go | [`examples/go`](examples/go/main.go) (cgo, static) |
| Rust | [`examples/rust`](examples/rust) |
| Node.js, Deno, Bun | [`examples/node/tts.mjs`](examples/node/tts.mjs), [`js/`](js) |
| Browser | [`examples/web/index.html`](examples/web/index.html) |
| Android (Java / Kotlin) | [`android/Vachik.java`](android/Vachik.java) |

[docs/INTEGRATION.md](docs/INTEGRATION.md) has the commands and the API for each.

## Versions

`VERSION` names the release this checkout matches; `vachik-anu --version` and `vachik_version()` report the version of a
binary. [CHANGELOG.md](CHANGELOG.md) lists the changes.

## Licence

Apache-2.0: see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md); keep both with any copy of the binaries you pass on.
The voices have their own licences, stated on their model cards.
