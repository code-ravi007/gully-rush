# Gully Rush

Open-world game set in a fictional Indian neighbourhood (three.js, cannon-es physics). Walk, run and jump through the lanes, play gully cricket and do a parcel-delivery job. Everything (names, shops, ZipDabba, characters) is fictional.

## Layout
- `src/` game source (`0*.js`, `style.css`, `body.html`); `vendor/` three.js r160 and the bundled loaders/physics; `assets/` textures, HDRI, people and animals.
- `python3 build.py` writes `dist/index.html` plus `dist/assets/`. Serve `dist/` over http (file:// breaks WebGL textures).
- `?q=low|med|high` forces a graphics tier; `?manual` is the headless test mode (see `tools/`).
- `android/` is a Capacitor wrapper that bundles `dist/` so the app works offline.

## Android APK
Push to `main` (or run the "Android APK" workflow): GitHub Actions builds `gully-rush-debug-apk`. Download `app-debug.apk` from the run's artifacts and install it (allow "install unknown apps").
Locally: `npm ci && python3 build.py && npx cap sync android && cd android && ./gradlew assembleDebug` (needs JDK 17 and the Android SDK).

## Licences
See `THIRD_PARTY.md`.

## PWA
`dist/` is an installable, offline-capable PWA (manifest + service worker `sw.js`, which caches everything the device downloaded after first play). The `Pages` workflow deploys `dist/` to GitHub Pages on push to `main`. Open the URL on the phone, then "Add to Home screen" / "Install app".

## Low-end phones
Quality tier is automatic (`?q=low` to force). Low tier: about 6 MB download, about 50 MB of texture memory, no shadows or HDRI, Lambert materials, about 180 draw calls (headless measurements; see the repo thread for numbers).
