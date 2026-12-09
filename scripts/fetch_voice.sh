#!/bin/sh
# Download Vachik voices from Hugging Face (https://huggingface.co/viswamaicoe) with curl: only the files the engine reads.
#   scripts/fetch_voice.sh NAME...        e.g. vachik-anu-hindi-17K vachik-spanda-hindi-1M      -> models/NAME/
#   scripts/fetch_voice.sh demo           the eight voices the browser demo pages embed
#   scripts/fetch_voice.sh all            every voice this engine supports (docs/VOICES.md)
# $VACHIK_MODELS names another folder than models/. Each voice has its own licence: see its page on Hugging Face.
set -e
OUT=${VACHIK_MODELS:-models}
ANU="vachik-anu-hindi-17K vachik-anu-hindi-26K-binary vachik-anu-hindi-53K vachik-anu-hindi-105K-binary vachik-anu-telugu-17K vachik-anu-telugu-53K"
SPANDA="vachik-spanda-hindi-1M vachik-spanda-hindi-5M vachik-spanda-hindi-callcentre-1M vachik-spanda-hindi-callcentre-5M vachik-spanda-telugu-callcentre-1M vachik-spanda-telugu-callcentre-5M"
DEMO="vachik-anu-hindi-17K vachik-anu-hindi-53K vachik-anu-hindi-105K-binary vachik-anu-telugu-17K vachik-anu-telugu-53K vachik-spanda-hindi-1M vachik-spanda-hindi-callcentre-1M vachik-spanda-telugu-callcentre-1M"
[ $# -gt 0 ] || { sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; echo; echo "supported voices:"; for v in $ANU $SPANDA; do echo "  $v"; done; exit 2; }
names=
for a in "$@"; do case $a in all) names="$names $ANU $SPANDA" ;; demo) names="$names $DEMO" ;; *) names="$names $a" ;; esac; done
for v in $names; do
  case " $ANU " in *" $v "*) files="model.safetensors config.json" ;; *)
  case " $SPANDA " in *" $v "*) files="encoder.onnx decoder.onnx conditioning.onnx vocoder_step.onnx config.json tokenizer.json" ;;
    *) echo "$v: not a voice this engine supports (run without arguments for the list)" >&2; exit 1 ;; esac ;; esac
  mkdir -p "$OUT/$v"
  for f in $files; do
    curl -fsSL -o "$OUT/$v/$f.part" "https://huggingface.co/viswamaicoe/$v/resolve/main/$f" || { rm -f "$OUT/$v/$f.part"; echo "cannot download $v/$f" >&2; exit 1; }
    mv "$OUT/$v/$f.part" "$OUT/$v/$f"
  done
  echo "$OUT/$v"
done
