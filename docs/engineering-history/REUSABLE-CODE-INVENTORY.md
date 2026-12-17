# Reusable code inventory

Static candidates only; no runtime acceptance.

## Android wrapper — DEFER

0a96068d33a329cf7dd6021c9df0e19161b30f32

```

A	.github/workflows/android-debug-apk.yml
M	.gitignore
A	android/.gitignore
A	android/app/.gitignore
A	android/app/build.gradle
A	android/app/capacitor.build.gradle
A	android/app/proguard-rules.pro
A	android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java
A	android/app/src/main/AndroidManifest.xml
A	android/app/src/main/java/org/dokantools/app/MainActivity.java
A	android/app/src/main/res/drawable-land-hdpi/splash.png
A	android/app/src/main/res/drawable-land-mdpi/splash.png
A	android/app/src/main/res/drawable-land-xhdpi/splash.png
A	android/app/src/main/res/drawable-land-xxhdpi/splash.png
A	android/app/src/main/res/drawable-land-xxxhdpi/splash.png
A	android/app/src/main/res/drawable-port-hdpi/splash.png
A	android/app/src/main/res/drawable-port-mdpi/splash.png
A	android/app/src/main/res/drawable-port-xhdpi/splash.png
A	android/app/src/main/res/drawable-port-xxhdpi/splash.png
A	android/app/src/main/res/drawable-port-xxxhdpi/splash.png
A	android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml
A	android/app/src/main/res/drawable/ic_launcher_background.xml
A	android/app/src/main/res/drawable/splash.png
A	android/app/src/main/res/layout/activity_main.xml
A	android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
A	android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml
A	android/app/src/main/res/mipmap-hdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png
A	android/app/src/main/res/values/ic_launcher_background.xml
A	android/app/src/main/res/values/strings.xml
A	android/app/src/main/res/values/styles.xml
A	android/app/src/main/res/xml/file_paths.xml
A	android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java
A	android/build.gradle
A	android/capacitor.settings.gradle
A	android/gradle.properties
A	android/gradle/wrapper/gradle-wrapper.jar
A	android/gradle/wrapper/gradle-wrapper.properties
A	android/gradlew
A	android/gradlew.bat
A	android/settings.gradle
A	android/variables.gradle
A	capacitor.config.ts
A	docs/ANDROID-BUILD.md
M	package-lock.json
M	package.json
M	src/app/dashboard/draft-memo/page.tsx
M	src/app/local-invoice/page.tsx
A	src/lib/native-pdf.d.mts
A	src/lib/native-pdf.mjs
A	tests/native-pdf.test.mjs

```

## English invoice — ADAPT

4c9913fac4c3972c8fc79a288041447af7373549

```

A	scripts/sample-invoice.mjs
M	src/app/dashboard/draft-memo/page.tsx
M	src/lib/draft-memo-domain.d.mts
M	src/lib/draft-memo-domain.mjs
M	src/lib/draft-memo-pdf.d.mts
M	src/lib/draft-memo-pdf.mjs
M	src/lib/product-presets.ts
A	tests/english-hotel-invoice.test.mjs

```

## Billing — DEFER policy

5cd55fe3956c7ce046f77bb26e050de5e56714b6

```

A	docs/BILLING-RULES.md
M	package-lock.json
M	package.json
A	src/lib/billing.mjs
M	src/lib/draft-memo-domain.mjs
A	tests/billing-options.test.mjs

```

## Payment fields — DEFER policy

87160ed35fb5c7c0dfd51930f1acda297daa4ccc

```

M	src/lib/draft-memo-pdf.mjs

```

## Counter/menu — ADAPT after integrity

c8bcab204dc83c11e9e12189d2a4a56ae2b44af4

```

M	src/lib/local-first-store.mjs
A	src/lib/menu.mjs
A	tests/local-store-counters.test.mjs

```

## Bangla UI — ADAPT

d56883aa2f44ec726ccedc0d92aa8b52830214e0

```

M	qa/browser/v1-functional.spec.mjs
A	scripts/billing-samples.mjs
M	src/app/local-invoice/page.tsx
A	src/components/RatePicker.tsx

```

## Logo and DB v3 — ADAPT after migration design

0db5d82b3be0bd929001d018fc614f550b35bc4e

```

M	src/lib/local-first-store.mjs
A	src/lib/shop-logo-canvas.ts
A	src/lib/shop-logo.d.mts
A	src/lib/shop-logo.mjs
A	src/lib/workspace-settings.mjs
A	tests/fixtures/synthetic-logo.mjs

```

## Slip PDF — ADAPT

0a3000b338a64b46a58a4539d3b79f81e3b981dc

```

A	scripts/slip-samples.mjs
M	src/lib/draft-memo-pdf.d.mts
M	src/lib/draft-memo-pdf.mjs
A	src/lib/invoice-slip-pdf.d.mts
A	src/lib/invoice-slip-pdf.mjs

```

## Paper selector — ADAPT

d33a5cce207e72addff4fd1e79a20f84022baf95

```

M	docs/BILLING-RULES.md
A	docs/INVOICE-LAYOUT.md
M	src/app/local-invoice/page.tsx
A	tests/invoice-slip.test.mjs
M	tests/static-pwa-contract.test.mjs

```
