#!/usr/bin/env bash
# microbit/source -> assets/microbit/lilina-microbit-v2.hex, the program for a micro:bit V2. Not part of scripts/build.sh: only when microbit/ changes. created 2026-12-31 by Claude Code
# Needs git, cmake, python3 and arm-none-eabi-gcc 13.3.rel1 in the PATH (developer.arm.com, a download to unpack). The libraries are fetched into a folder outside of this one, as they were when this was written.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="${1:-$(mktemp -d)}"
command -v arm-none-eabi-gcc > /dev/null || { echo "arm-none-eabi-gcc is not in the PATH" >&2; exit 1; }
fetch() { # where, what, which commit
  [ -d "$1/.git" ] || { git init -q "$1"; git -C "$1" remote add origin "https://github.com/$2"; }
  git -C "$1" cat-file -e "$3" 2> /dev/null || git -C "$1" fetch -q --depth 1 origin "$3"
  git -C "$1" checkout -qf "$3"
  git -C "$1" submodule update -q --init --recursive --depth 1
}
fetch "$work" lancaster-university/microbit-v2-samples 32c4cbd7d5947eaab8bd339794a6b9b45c5d87d4
fetch "$work/libraries/codal-microbit-v2" lancaster-university/codal-microbit-v2 c849b8688144b44afe82406a21bbf5a374626249
fetch "$work/libraries/codal-core" lancaster-university/codal-core 3d485abe653cf0d4080cce66ac072c7f7096f200
fetch "$work/libraries/codal-nrf52" lancaster-university/codal-nrf52 140d1be88bb0223d1d07b72ab11c7b3a809ed0d4
fetch "$work/libraries/codal-microbit-nrf5sdk" microbit-foundation/codal-microbit-nrf5sdk 4b8abc690f6c9fca6132e6db5ee13a795a263f88
rm -rf "$work/source"; cp -r "$here/source" "$work/source"; cp "$here/codal.json" "$work/codal.json"
(cd "$work" && python3 build.py -c -j "$(nproc)")
mkdir -p "$here/../assets/microbit"
cp "$work/MICROBIT.hex" "$here/../assets/microbit/lilina-microbit-v2.hex"
ls -l "$here/../assets/microbit/lilina-microbit-v2.hex"
