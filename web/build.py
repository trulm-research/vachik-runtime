"""Self-contained browser demo: the WebAssembly engine + voices embedded (base64) into web/index.template.html.
    python3 web/build.py MODELS_DIR OUT.html             Anu voices only (vachik-anu.wasm, ~490 KB page)
    python3 web/build.py --spanda MODELS_DIR OUT.html    Spanda 1M voices + two Anu voices (vachik.wasm, ~4.5 MB page)
  The engine is taken from build/wasm/ (built from source) or js/ (the prebuilt binary); $VACHIK_WASM_DIR names another folder.
  MODELS_DIR = the folder holding the vachik-anu-* / vachik-spanda-* model folders (as downloaded from Hugging Face)."""
import base64, json, os, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
args = [a for a in sys.argv[1:] if a != "--spanda"]; SPANDA = "--spanda" in sys.argv
M, OUT = Path(args[0]), Path(args[1])
ANU_NOTE = ("Vachik Anu, one synthetic male announcer (designed with Indic Parler-TTS, spoken by IndicF5 reading SYSPIN sentences; "
            "no real person), CC-BY-4.0. Intelligible but clearly synthetic: a research model about how small a voice can be.")
CC_NOTE = ("Vachik Spanda, a synthetic call-centre persona (female, calm and professional; designed with Indic Parler-TTS and spoken "
           "by IndicF5; no real person), CC-BY-4.0. About 0.9 M parameters, int8.")
ANU = [("hi17", "vachik-anu-hindi-17K", "Anu Hindi 17K", "hi"), ("hi53", "vachik-anu-hindi-53K", "Anu Hindi 53K", "hi"),
       ("hi105", "vachik-anu-hindi-105K-binary", "Anu Hindi 105K binary", "hi"), ("te17", "vachik-anu-telugu-17K", "Anu Telugu 17K", "te"),
       ("te53", "vachik-anu-telugu-53K", "Anu Telugu 53K", "te")]
SPANDA_V = [("sphi", "vachik-spanda-hindi-1M", "Spanda Hindi 1M", "hi",
             "Vachik Spanda, trained on Kokoro-82M's Hindi voice hf_alpha (Apache-2.0) as the speech source, CC-BY-4.0. About 0.9 M parameters, int8."),
            ("sphicc", "vachik-spanda-hindi-callcentre-1M", "Spanda Hindi call-centre 1M", "hi", CC_NOTE),
            ("sptecc", "vachik-spanda-telugu-callcentre-1M", "Spanda Telugu call-centre 1M", "te", CC_NOTE)]
v = {}
if SPANDA:
    for key, folder, label, lang, note in SPANDA_V:
        d = M / folder; files = {n: (d / f"{n}.onnx").read_bytes() for n in ("encoder", "decoder", "conditioning", "vocoder_step")}
        v[key] = dict(family="spanda", label=label, lang=lang, note=note, bytes=sum(len(b) for b in files.values()),
                      files={n: base64.b64encode(b).decode() for n, b in files.items()},
                      config=(d / "config.json").read_text(encoding="utf-8"), tokenizer=(d / "tokenizer.json").read_text(encoding="utf-8"))
for key, folder, label, lang in ANU:
    if SPANDA and key not in ("hi17", "te17"): continue
    b = (M / folder / "model.safetensors").read_bytes()
    v[key] = dict(family="anu", label=label, lang=lang, note=ANU_NOTE, bytes=len(b), b64=base64.b64encode(b).decode())
name = "vachik.wasm" if SPANDA else "vachik-anu.wasm"
dirs = [Path(os.environ["VACHIK_WASM_DIR"])] if os.environ.get("VACHIK_WASM_DIR") else [HERE.parent / "build/wasm", HERE.parent / "js"]
found = [d / name for d in dirs if (d / name).exists()]
if not found: sys.exit(f"{name} not found in {', '.join(map(str, dirs))}")
wasm = found[0].read_bytes()
html = (HERE / "index.template.html").read_text(encoding="utf-8")
title = "Vachik Voices Demo" if SPANDA else "Vachik Anu Demo"
html = html.replace("@@TITLE@@", title).replace("@@WASM@@", base64.b64encode(wasm).decode()).replace("@@VOICES@@", json.dumps(v))
OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_text(html, encoding="utf-8")
print(f"{OUT}: {OUT.stat().st_size:,} bytes (engine {len(wasm):,} B, {len(v)} voices {sum(x['bytes'] for x in v.values()):,} B)")
