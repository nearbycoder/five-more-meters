#!/bin/sh
# Keep this build independent of the active Blood compiler and store.
set -eu
cd "$(dirname "$0")/.."
root="$PWD"
version=0.0.24
if [ -z "${BLOOD_BIN:-}" ]; then
  BLOOD_BIN="$HOME/.blood/toolchains/v$version/blood"
  if [ ! -x "$BLOOD_BIN" ]; then BLOOD_BIN=blood; fi
fi
key=$(printf %s "$root" | cksum | cut -d " " -f 1)
export BLOOD_DB="${XDG_CACHE_HOME:-$HOME/.cache}/five-more-meters/v$version-$key"
export BLOOD_CPU=-mno-simd128
if [ -x /opt/homebrew/opt/llvm@22/bin/clang ]; then
  export BLOOD_CC="${BLOOD_CC:-/opt/homebrew/opt/llvm@22/bin/clang}"
fi
if [ -x /opt/homebrew/opt/lld@22/bin/wasm-ld ]; then
  export BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/opt/lld@22/bin/wasm-ld}"
fi
mkdir -p .cache docs/play
cd game
case "$("$BLOOD_BIN" --version)" in
  "blood $version "*) ;;
  *) echo "Please install Blood $version and set BLOOD_BIN to the absolute path." >&2; exit 1 ;;
esac
if [ "${1:-}" = "build" ]; then
  "$BLOOD_BIN" build snooze --target wasm32-unknown-unknown --emit cdylib -o "$root/docs/play/blade.wasm"
else
  unset BLOOD_CPU
  "$BLOOD_BIN" "$@"
fi
