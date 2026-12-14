#!/usr/bin/env bash
# Builds and verifies a universal release APK locally. No publishing or key creation.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
tools="$sdk/build-tools/35.0.0"
keystore="${ARCADAILY_KEYSTORE:-$HOME/Library/Application Support/Arcadaily/signing/arcadaily.p12}"
if [[ ! -f "$keystore" ]]; then
    echo "Configure ARCADAILY_KEYSTORE com a chave original do Arcadaily." >&2
    exit 1
fi

./gradlew :app:assembleRelease "$@"
unsigned=app/build/outputs/apk/release/app-release-unsigned.apk
version="$(node -p 'require("./package.json").version')"
apk="build/Arcadaily-$version.apk"
mkdir -p build
"$tools/zipalign" -c -p 4 "$unsigned"
# Pass the password on stdin, never via arguments or project files.
password() {
    if [[ -n "${ARCADAILY_KEYSTORE_PASSWORD:-}" ]]; then
        printf '%s\n' "$ARCADAILY_KEYSTORE_PASSWORD"
    else
        security find-generic-password -a arcadaily -s com.maiconkevyn.arcadaily.release -w
    fi
}
password | "$tools/apksigner" sign --ks "$keystore" --ks-key-alias arcadaily --ks-pass stdin \
    --v4-signing-enabled false --out "$apk" "$unsigned"
certificate="$("$tools/apksigner" verify --print-certs "$apk" | awk '/certificate SHA-256 digest:/ {print $NF}')"
[[ "$certificate" == "$(cat scripts/release-cert.sha256)" ]] || { echo 'Assinatura divergente.' >&2; exit 1; }
manifest="$("$tools/aapt" dump badging "$apk")"
grep -Fq "package: name='com.maiconkevyn.arcadaily'" <<< "$manifest"
grep -Fq "versionName='$version'" <<< "$manifest"
if grep -Eq "application-debuggable|android.permission.INTERNET" <<< "$manifest"; then
    echo 'Release inválida. Verifique o manifesto.' >&2
    exit 1
fi
printf 'APK assinado: %s\n' "$apk"
shasum -a 256 "$apk"
