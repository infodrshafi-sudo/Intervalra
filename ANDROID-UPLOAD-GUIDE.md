# Upload Intervalra – English (mobile-first) from Android

1. Download `Intervalra-English-Mobile.zip` to your Android phone.
2. Open Files and extract the ZIP. Open the extracted folder `Intervalra-main`.
3. In Chrome, open your GitHub repository: https://github.com/infodrshafi-sudo/Intervalra
4. Choose **Add file → Upload files**.
5. Select the contents of the extracted `Intervalra-main` folder (not the enclosing folder and not the ZIP).
6. Upload to the repository root, replacing the existing files with the same names.
7. Commit to the `main` branch.
8. Wait for GitHub Pages to deploy, then open https://infodrshafi-sudo.github.io/Intervalra/

The ZIP contains the project files directly inside `Intervalra-main/`. GitHub's Upload files screen does not automatically extract ZIP files.

## What changed
- Consolidated and replaced the stylesheet with a mobile-first responsive design.
- Improved Android touch targets, input sizing, responsive patient fields, sticky tabs, result readability, and safe-area spacing.
- Added accessibility labels and live announcement behavior for results.
- Fixed remaining Italian UI fragments in `app.js`.
- Updated the PWA theme and cache version so the browser loads the new interface.

## What did not change
- `rules.js` guideline data, thresholds, intervals, dose categories and recommendation grades.
- The calculation logic in `app.js` (only user-facing language fragments were corrected).
- Clinical decision pathways.

## Verification
Run `node test.cjs` or `node test.mjs` in a Node.js environment. The test suite checks 105 assertions. Clinical recommendations still require review against the original guideline and local protocol before professional use.
