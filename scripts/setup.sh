#!/bin/sh
# Select the binaries for this machine: copies prebuilt/PLATFORM (and include/) to vachik/, where the examples look.
#   scripts/setup.sh [PLATFORM]      default: this machine
# Result:  vachik/bin, vachik/lib, vachik/include
# PLATFORM is one of the folders in prebuilt/: linux-x86_64 linux-arm64 linux-armv7 macos-x86_64 macos-arm64
# windows-x86_64 windows-arm64. Nothing is downloaded. The WebAssembly engines are already in js/.
set -e
cd "$(dirname "$0")/.."
case "$(uname -s)" in
  Linux) os=linux ;; Darwin) os=macos ;; MINGW*|MSYS*|CYGWIN*) os=windows ;; *) os=unknown ;;
esac
case "$(uname -m)" in
  x86_64|amd64) arch=x86_64 ;; arm64|aarch64) arch=arm64 ;; armv7l|armv8l) arch=armv7 ;; *) arch=unknown ;;
esac
PLATFORM=${1:-${VACHIK_PLATFORM:-$os-$arch}}
if [ ! -d "prebuilt/$PLATFORM/lib" ]; then
  echo "no binaries for '$PLATFORM' ($(uname -s) $(uname -m)). Pass one of:" >&2
  ls prebuilt | grep -v -e android -e VERSION | sed 's/^/  /' >&2
  exit 1
fi
rm -rf vachik && mkdir vachik
cp -R "prebuilt/$PLATFORM/bin" "prebuilt/$PLATFORM/lib" vachik/
cp -R include vachik/include
echo "vachik $(cat VERSION) for $PLATFORM: vachik/bin, vachik/lib, vachik/include"
