#!/bin/sh
# Download the Vachik binaries for this machine from the release and check them against SHA256SUMS:
#   scripts/fetch.sh [VERSION]       default: the version in ./VERSION
# Result:  vachik/bin, vachik/lib, vachik/include   (the platform package)
#          js/vachik.wasm, js/vachik-anu.wasm        (the WebAssembly engines, for Node.js and browsers)
# Environment: VACHIK_PLATFORM=linux-arm64 (another platform: linux-x86_64 linux-arm64 linux-armv7 macos-x86_64 macos-arm64
#              windows-x86_64 windows-arm64), VACHIK_DIST_DIR=folder (take the files from a local folder or mirror instead),
#              VACHIK_REPO=owner/name (another GitHub repository).
set -e
cd "$(dirname "$0")/.."
REPO=${VACHIK_REPO:-trulm-research/vachik-runtime}
V=${1:-$(cat VERSION)}; V=${V#v}
case "$(uname -s)" in
  Linux) os=linux ;; Darwin) os=macos ;; MINGW*|MSYS*|CYGWIN*) os=windows ;;
  *) echo "unsupported system $(uname -s): set VACHIK_PLATFORM" >&2; os=unknown ;;
esac
case "$(uname -m)" in
  x86_64|amd64) arch=x86_64 ;; arm64|aarch64) arch=arm64 ;; armv7l|armv8l) arch=armv7 ;;
  *) arch=unknown ;;
esac
PLATFORM=${VACHIK_PLATFORM:-$os-$arch}
case "$PLATFORM" in *unknown*) echo "no package for $(uname -s) $(uname -m): set VACHIK_PLATFORM" >&2; exit 1 ;; esac
case "$PLATFORM" in windows*) ext=zip ;; *) ext=tar.gz ;; esac
pkg="vachik-runtime-$V-$PLATFORM"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

get() {                                                    # get NAME: the release file NAME into $tmp, checksum verified
  if [ -n "$VACHIK_DIST_DIR" ]; then cp "$VACHIK_DIST_DIR/$1" "$tmp/$1"
  else curl -fsSL -o "$tmp/$1" "https://github.com/$REPO/releases/download/v$V/$1" || { echo "cannot download $1 (version $V)" >&2; exit 1; }
  fi
  [ "$1" = SHA256SUMS ] && return 0
  want=$(awk -v n="$1" '$2 == n || $2 == "*" n {print $1}' "$tmp/SHA256SUMS")
  have=$( (sha256sum "$tmp/$1" 2>/dev/null || shasum -a 256 "$tmp/$1") | awk '{print $1}')
  if [ -z "$want" ] || [ "$want" != "$have" ]; then echo "checksum of $1 does not match SHA256SUMS" >&2; exit 1; fi
}

get SHA256SUMS                                             # everything is downloaded and verified before anything is replaced
get "$pkg.$ext"
get "vachik-$V.wasm"
get "vachik-anu-$V.wasm"
case $ext in zip) unzip -q "$tmp/$pkg.$ext" -d "$tmp" ;; *) tar -xzf "$tmp/$pkg.$ext" -C "$tmp" ;; esac
rm -rf vachik && mv "$tmp/$pkg" vachik
cp "$tmp/vachik-$V.wasm" js/vachik.wasm
cp "$tmp/vachik-anu-$V.wasm" js/vachik-anu.wasm
echo "vachik $V for $PLATFORM: vachik/bin, vachik/lib, vachik/include; js/vachik.wasm, js/vachik-anu.wasm"
