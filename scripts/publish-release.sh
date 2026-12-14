#!/usr/bin/env bash
# Local release entry point. The original signing identity stays on the build host.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
unset ARC_CDP ARC_SCREENSHOTS
exec python3 -Bu scripts/publish_release.py "$@"
