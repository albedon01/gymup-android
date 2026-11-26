#!/usr/bin/env bash
# Derleme öncesi: ikonları, açılış ekranını ve sabit imza anahtarını yerleştirir.
set -e
RES=android/app/src/main/res
rm -rf "$RES/mipmap-anydpi-v26"
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  cp "res/mipmap-$d/ic_launcher.png" "$RES/mipmap-$d/ic_launcher.png"
  cp "res/mipmap-$d/ic_launcher.png" "$RES/mipmap-$d/ic_launcher_round.png"
done
find "$RES" -name splash.png -exec cp res/splash.png {} \;
sed -i 's|<item name="android:background">@drawable/splash</item>|<item name="android:background">@drawable/splash</item><item name="windowSplashScreenBackground">#0d0e11</item>|' "$RES/values/styles.xml"
sed -i 's|<uses-permission android:name="android.permission.INTERNET" />|<uses-permission android:name="android.permission.INTERNET" /><uses-permission android:name="android.permission.VIBRATE" />|' android/app/src/main/AndroidManifest.xml
mkdir -p ~/.android
cp debug.keystore ~/.android/debug.keystore
