# Notices

vachik-c
Copyright 2026 Vachik contributors

Licensed under the Apache License, Version 2.0 (see `LICENSE`). This file must accompany every copy of the source code
and of the binaries built from it.

## Designs this code follows

vachik-c contains no third-party source files. It re-implements designs published by others:

| component | used for | licence |
|---|---|---|
| PiVo (Empero Research) | design of the Anu and Spanda acoustic models (`src/acoustic.c`) | Apache-2.0 |
| FARGAN vocoder (Opus 1.5, Xiph.Org) | Spanda vocoder (`src/spanda.c`) | BSD-3-Clause |
| Opus band layout (Xiph.Org) | band tables of the Anu vocoder post-filter (`src/anu.c`) | BSD-3-Clause |
| PyTorch random generator (MT19937 + Box-Muller layout) | reproduced in `src/rng.c` so the noise matches the Python runtime | BSD-3-Clause |

## Inside the prebuilt binaries

The release packages are compiled with Zig, which links parts of these runtime libraries into the files:

| component | in | licence |
|---|---|---|
| musl libc | the Linux command-line tools (statically linked) and the WebAssembly engines (WASI libc is derived from musl) | MIT |
| compiler-rt (LLVM) | all binaries | Apache-2.0 with LLVM exception |
| mingw-w64 runtime | the Windows binaries | Zope Public License 2.1 and public domain |

musl libc: Copyright © 2005-2020 Rich Felker, et al.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Voices

Model weights are not part of this repository or of the release packages. They are hosted at
https://huggingface.co/viswamaicoe, each with its own model card and licence.
