#!/usr/bin/env bash
# Builds food-gym.apk with the Android SDK's own tools. No other libraries.
set -euo pipefail
shopt -s globstar
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
TOOLS=$(ls -d "$SDK"/build-tools/* | grep -v rc | sort -V | tail -1)
JAR=$(ls -d "$SDK"/platforms/android-3[4-9] | sort -V | head -1)/android.jar
echo "Tools: $TOOLS, platform: $JAR"
rm -rf out && mkdir -p out/classes out/gen
"$TOOLS/aapt2" compile --dir res -o out/res.zip
"$TOOLS/aapt2" link -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml --java out/gen --min-sdk-version 26 --target-sdk-version 34 --version-code "${VERSION:-1}" --version-name "1.${VERSION:-0}" out/res.zip
javac -nowarn -source 11 -target 11 -classpath "$JAR" -d out/classes out/gen/**/*.java src/**/*.java
"$TOOLS/d8" --release --min-api 26 --lib "$JAR" --output out out/classes/**/*.class
(cd out && zip -q base.apk classes.dex)
"$TOOLS/zipalign" -f -p 4 out/base.apk out/food-gym.apk
if [ -n "${KEY_PASS:-}" ]; then
  # The app's own key, always the same, so a new version installs over the old one. key.p12 is encrypted; its password is a repository secret.
  "$TOOLS/apksigner" sign --ks key.p12 --ks-type PKCS12 --ks-key-alias app --ks-pass env:KEY_PASS out/food-gym.apk
  touch out/own-key
else
  # No password here (a fork, a test): a key that is thrown away after this build.
  PASS=$(openssl rand -hex 16)
  keytool -genkeypair -keystore out/key.jks -storepass "$PASS" -keypass "$PASS" -alias app -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Food and gym" 2>/dev/null
  "$TOOLS/apksigner" sign --ks out/key.jks --ks-pass "pass:$PASS" --key-pass "pass:$PASS" out/food-gym.apk
  rm -f out/key.jks
fi
"$TOOLS/apksigner" verify --verbose out/food-gym.apk
"$TOOLS/aapt2" dump badging out/food-gym.apk | head -12
