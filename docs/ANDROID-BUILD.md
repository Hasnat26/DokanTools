# DokanTools Android build (Capacitor)

The Android app is the same static Next.js export (`out/`) wrapped by Capacitor 8 (`org.dokantools.app`). No web behaviour changes: native code paths run only when `Capacitor.isNativePlatform()` is true (`src/lib/native-pdf.mjs`).

Capacitor 8 is pinned because Capacitor 9 requires Node 24 and this repo builds on Node 22.

## Local build
Requirements: Node 22, JDK 17+, Android SDK (set `ANDROID_HOME`; platform 36 and build-tools via Android Studio or `sdkmanager`).

```
npm ci
npm run build          # static export to out/
npx cap sync android   # copies out/ into android/app/src/main/assets/public
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
Open in Android Studio with `npx cap open android`. Re-run `npm run build && npx cap sync android` after every web change.

## CI build
`.github/workflows/android-debug-apk.yml` (manual `workflow_dispatch`, or PRs touching Android files) builds an UNSIGNED debug APK and uploads it as the `dokantools-debug-apk` artifact. It contains no signing configuration.

## Signing policy
- No keystore, passwords, `keystore.properties` or `local.properties` are committed (see `.gitignore`).
- The owner generates the Play upload keystore (`keytool -genkeypair ...`) on their own machine and keeps it offline (plus a backup). If release CI is added later, store the keystore (base64) and passwords only in GitHub Secrets.
- A debug APK is for testing only and cannot be uploaded to Play.

## Native PDF behaviour
- Share PDF: writes the PDF to the app cache, then opens the Android share sheet with the file URI (`@capacitor/filesystem` + `@capacitor/share`). The template `file_paths.xml` already exposes `cache-path`.
- Download PDF: writes to the Documents directory and shows the saved URI. Storage permission behaviour across Android versions is UNVERIFIED on a device.

## Play Store checklist
- [ ] Owner creates Play Console developer account (one-time fee; amount and identity-verification requirements UNVERIFIED, check Play Console).
- [ ] Generate upload keystore; enrol in Play App Signing.
- [ ] Build a signed release `.aab` locally (`./gradlew bundleRelease` with owner-held signing config).
- [ ] Target API level: project uses targetSdk 36; Play's current minimum target API requirement is UNVERIFIED, check the Play Console policy page before upload.
- [ ] Privacy policy URL and Data safety form (app is offline-first; optional Google Drive backup uses the appDataFolder scope).
- [ ] Content rating questionnaire, store listing (Bangla/English text, icon, feature graphic, phone screenshots).
- [ ] Replace default Capacitor launcher icons and splash in `android/app/src/main/res`.
- [ ] New personal-account testing-track requirements before production (e.g. closed testing with a minimum number of testers for a minimum period): UNVERIFIED, check Play Console.
- [ ] Google OAuth for Drive backup inside the WebView/`https://localhost` origin is untested: UNVERIFIED; Google may block OAuth in embedded WebViews.
- [ ] Service worker/PWA install prompts are irrelevant inside the wrapper; offline works because assets are bundled in the APK.
