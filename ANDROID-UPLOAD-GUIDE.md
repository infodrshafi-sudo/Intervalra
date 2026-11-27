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
- All existing drug-specific withholding intervals, renal thresholds, dose categories and guideline recommendation grades.
- The existing ASRA Table 3 bridging risk thresholds and indication-specific decision pathways.
- Existing renal function and timing calculations. A separate CHA₂DS₂-VASc scoring function was added for the atrial-fibrillation pathway.

## Verification
Run `node test.cjs` or `node test.mjs` in a Node.js environment. The test suite checks 121 assertions. Clinical recommendations still require review against the original guideline and local protocol before professional use.


## CHA₂DS₂-VASc calculator update
- In Bridging → Atrial fibrillation, CHA₂DS₂-VASc is now calculated automatically.
- Age and sex are read from Patient details below.
- Select heart failure/LV dysfunction, hypertension, diabetes, prior stroke/TIA/systemic embolism and vascular disease as applicable.
- Recent stroke/TIA remains a separate high-risk flag and is counted only once in the score.
- Rheumatic valvular disease remains a separate high-risk flag, not a CHA₂DS₂-VASc component.

- CHA₂DS₂-VASc scoring: age 65–74 = 1; age ≥75 = 2; female sex category = 1; heart failure/LV dysfunction = 1; hypertension = 1; diabetes = 1; prior stroke/TIA/systemic thromboembolism = 2; vascular disease = 1.
- Age and sex are taken from the Patient details section. If either is missing, the score is not displayed as a calculated number.
- Recent stroke/TIA is counted once in the score and remains a separate high-risk override in the existing ASRA risk screen.


## Purple / ivory theme update
This release updates the visual design to a warm ivory and purple palette with rounded cards, input fields and navigation. It also updates the PWA theme colour, app icon and service-worker cache version. No clinical calculations or recommendation rules were changed in this visual-only update.
