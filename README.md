# vachik-runtime

Ready-to-use binaries of the Vachik text-to-speech engine: **Anu** (complete Hindi / Telugu voices in 17 - 105 KB of
weights) and **Spanda** (the 1M / 5M voices). One small native library or WebAssembly module, no Python, no ONNX Runtime,
no GPU, no network: text in, 16 kHz audio out.

| | |
|---|---|
| **Download** | 335 - 488 KB per platform: command-line tools, static and shared library, headers |
| **Smallest complete system** | 86 KB: one executable (69 KB) plus a Hindi voice (17 KB) |
| **In the browser** | 109 KB WebAssembly engine (172 KB with Spanda) |
| **Speed** | 11 - 51 times faster than real time on one arm64 core, no GPU |
| **Memory** | 7 - 36 MB for the whole process, voice included |
| **Dependencies** | none |

Measured on an Apple M2; details per platform and voice in [BENCHMARK.md](BENCHMARK.md).

This repository holds what you need to *use* the engine: headers, language wrappers and examples. The binaries themselves
are attached to the [releases](https://github.com/trulm-research/vachik-runtime/releases); nothing here needs compiling.

| you want | download from the release | or |
|---|---|---|
| command-line tool, C library (Linux, macOS, Windows; x86_64 + arm) | `vachik-runtime-VERSION-PLATFORM.tar.gz` / `.zip` | `scripts/fetch.sh` |
| Node.js / browser | `vachik-VERSION.tgz` (JavaScript package), or the bare `vachik-VERSION.wasm` | `scripts/fetch.sh` |
| Android | `vachik-runtime-VERSION-android.zip` | |

`SHA256SUMS` in each release lists the checksum of every file.

## Quick start

```bash
git clone https://github.com/trulm-research/vachik-runtime && cd vachik-runtime
scripts/fetch.sh                 # downloads this machine's package into vachik/ and the WebAssembly engines into js/
scripts/fetch_voice.sh vachik-anu-hindi-17K      # a voice from Hugging Face into models/
vachik/bin/vachik-anu -m models/vachik-anu-hindi-17K -o hello.wav "नमस्ते, बताइए मैं आपकी क्या सहायता कर सकता हूँ?"
```

Voices are separate downloads from https://huggingface.co/viswamaicoe. The engine supports twelve of them (Anu and
Spanda families, Hindi and Telugu): [docs/VOICES.md](docs/VOICES.md) lists them and shows how to download them. Text must be in Hindi, Telugu or Kannada script (numbers, dates, `%` and `₹` are read out); Latin words are refused with a message.

On Windows without a Unix shell, download `vachik-runtime-VERSION-windows-x86_64.zip` from the release page and unzip it
as `vachik\`.

## Browser demo

The complete demo page (voice picker, sample sentences, waveform, timing) as one self-contained HTML file with the
WebAssembly engine and the voices embedded: nothing to serve, it opens with a double-click.

```bash
scripts/fetch.sh                                                     # js/vachik.wasm, js/vachik-anu.wasm
scripts/fetch_voice.sh demo                                          # the voices the pages embed, into models/
python3 web/build.py models demo/vachik-anu-browser.html                # five Anu voices, ~490 KB
python3 web/build.py --spanda models demo/vachik-spanda-browser.html    # three Spanda 1M + two Anu voices, ~4 MB
```

The pages embed the voices, so the voices' licences apply to the pages you publish.

## What is in a platform package

```
bin/vachik-anu            command-line tool, Anu + Spanda voices (static on Linux: no libraries needed)
bin/vachik-anu-tiny       the same for Anu voices only, as small as possible
lib/libvachik_anu.a       static library
lib/libvachik_anu.so      shared library (.dylib on macOS; vachik_anu.dll + vachik_anu.lib on Windows)
include/                  vachik_anu.h, vachik_spanda.h
```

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
