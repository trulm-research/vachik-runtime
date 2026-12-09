# Benchmarks

Vachik runtime 0.1.0: the release binaries exactly as published.

## Sizes

What you download, in KB. Sizes are exact for every platform.

| platform | package | `vachik-anu` | `vachik-anu-tiny` (Anu only) | shared library | static library |
|---|---|---|---|---|---|
| Linux x86_64 | 452 | 200 | 121 | 120 | 624 |
| Linux arm64 | 426 | 184 | 121 | 101 | 563 |
| Linux ARMv7 | 415 | 165 | 110 | 117 | 400 |
| macOS x86_64 | 350 | 130 | 69 | 126 | 456 |
| macOS arm64 | 335 | 152 | 103 | 151 | 429 |
| Windows x86_64 | 488 | 234 | 148 | 226 | 385 |
| Windows arm64 | 396 | 158 | 102 | 152 | 379 |

The Linux tools are fully static (no libc needed on the target), which makes them larger than a dynamically linked
build. The static libraries are not stripped.

| other packages | size (KB) |
|---|---|
| `vachik.wasm` (Anu + Spanda) | 172 |
| `vachik-anu.wasm` (Anu only) | 109 |
| JavaScript package (`vachik-0.1.0.tgz`, both engines) | 137 |
| Android `libvachik_jni.so`, arm64-v8a | 514 |
| Android `libvachik_jni.so`, armeabi-v7a | 368 |
| Android `libvachik_jni.so`, x86_64 | 532 |
| Android `libvachik_jni.so`, x86 | 430 |

| voice (downloaded separately) | size (KB) |
|---|---|
| Anu 17K | 17 |
| Anu 53K | 52 |
| Anu 105K binary | 102 |
| Spanda 1M | 947 |
| Spanda 5M | 5,293 |

The smallest complete system is `vachik-anu-tiny` plus an Anu 17K voice: 69 + 17 = 86 KB on macOS x86_64, 121 + 17 =
138 KB on Linux.

## Speed

Times faster than real time (seconds of audio produced per second of computing) on **one core** of an Apple M2. The
engine is single-threaded and uses no GPU.

| platform | Anu 17K | Anu 53K | Anu 105K binary | Spanda 1M | Spanda 5M |
|---|---|---|---|---|---|
| macOS arm64 | 37x | 35x | 30x | 51x | 12x |
| Linux arm64 (virtual machine on the same chip) | 27x | 26x | 23x | 42x | 11x |
| WebAssembly, Node.js 18 | 18x | 17x | 14x | 16x | 4x |

Put the other way round, one second of audio costs about 19 - 44 ms of one arm64 core for every voice except Spanda 5M
(81 - 92 ms). `vachik-anu-tiny` is about 10 - 15 % slower than the full tool.

## Memory

Peak memory of the whole command-line process, in MB: model, working buffers and output included.

| platform | Anu 17K | Anu 53K | Anu 105K binary | Spanda 1M | Spanda 5M |
|---|---|---|---|---|---|
| Linux arm64 | 12.7 | 14.6 | 15.7 | 7.4 | 27.4 |
| macOS arm64 | 27.5 | 28.3 | 27.3 | 9.9 | 35.5 |

In Node.js the WebAssembly heap was 44 MB after loading and using an Anu 17K voice; WebAssembly memory grows and is
not returned while the engine instance lives.

## How these were measured

- **Text**: 8 Hindi sentences of ordinary length, 34 - 45 s of audio depending on the voice.
- **Run**: `vachik-anu -m VOICE -f sentences.txt -d outdir`, best of 3 runs; synthesis time only, model loading
  excluded, as the tool reports it.
- **Memory**: peak resident set size reported by `/usr/bin/time`.
- **Machine**: Apple M2, 2026-12-08.

Speed and memory are given only for platforms measured on real arm64 hardware. The x86_64, ARMv7, Windows and Android
binaries are built and tested for each release, but have not yet been benchmarked on their own hardware, so no figures
are given for them.
