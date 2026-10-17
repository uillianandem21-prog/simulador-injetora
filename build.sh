#!/usr/bin/env bash
# Requer JAVA_HOME (JDK 17) e ANDROID_HOME com platforms;android-34 e build-tools;34.0.0
set -e
BT=$ANDROID_HOME/build-tools/34.0.0; AJ=$ANDROID_HOME/platforms/android-34/android.jar
cp web/index.html web/scene3d.js web/sound.js android/assets/
cd android && rm -rf build && mkdir -p build/gen build/obj build/flat
$BT/aapt2 compile --dir res -o build/flat/res.zip
$BT/aapt2 link -I $AJ --manifest AndroidManifest.xml -A assets -o build/base.apk --java build/gen --auto-add-overlay build/flat/res.zip
javac --release 8 -classpath $AJ -d build/obj build/gen/com/injetora/simulador/R.java src/com/injetora/simulador/MainActivity.java
$BT/d8 --release --lib $AJ --min-api 24 --output build $(find build/obj -name '*.class')
cd build && cp base.apk unsigned.apk && (zip -q unsigned.apk classes.dex || python3 -c "import zipfile;z=zipfile.ZipFile('unsigned.apk','a');z.write('classes.dex');z.close()")
$BT/zipalign -f -p 4 unsigned.apk aligned.apk
KS=${KEYSTORE:-$HOME/release.jks}
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -alias injetora -keyalg RSA -keysize 2048 -validity 10000 -storepass injetora123 -keypass injetora123 -dname "CN=Simulador Injetora, C=BR"
$BT/apksigner sign --ks "$KS" --ks-pass pass:${KS_PASS:-injetora123} --out ../../Simulador-Injetora.apk aligned.apk
echo "APK gerado: Simulador-Injetora.apk"
