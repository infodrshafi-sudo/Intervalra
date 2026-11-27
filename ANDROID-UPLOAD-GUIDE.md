# Upload Intervalra – English from Android

1. Download `Intervalra-English.zip` to your Android phone.
2. Open your Files app and extract the ZIP. The files are arranged at the project root (there is no extra enclosing folder).
3. In Chrome, open your GitHub repository: `https://github.com/infodrshafi-sudo/Intervalra`.
4. Choose **Add file → Upload files**.
5. Select the extracted project files (including `index.html`, `app.js`, `rules.js`, `app.css`, `manifest.webmanifest`, `sw.js`, icons, README, licence and test file).
6. Commit the changes to the `main` branch.
7. Wait for GitHub Pages to deploy, then open `https://infodrshafi-sudo.github.io/Intervalra/`.

Important: GitHub's normal **Upload files** screen does not automatically extract a ZIP uploaded as a single file. Extract the ZIP on Android first, then upload its contents. Replace the existing files at the repository root; do not upload them into a new subfolder.

If GitHub asks whether to replace files, confirm that you intend to update the existing project. Do not delete the repository or change its branch.

## Local checks completed

- JavaScript syntax checks pass.
- The original `test.cjs` suite passes all 105 assertions.
- A structural comparison confirms the original clinical rule data structure and all non-text values are unchanged.
- The PWA cache name has been changed so browsers fetch the English release instead of retaining the old Italian cache.

Clinical use: this remains an educational decision-support reference. Verify every recommendation against the original guideline and local protocol; it is not a validated medical device.
