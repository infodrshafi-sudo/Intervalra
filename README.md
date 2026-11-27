# Intervalra – English

**Regional Anaesthesia & Anticoagulation**

An installable Progressive Web App (PWA) for calculating drug-free intervals between the last administration of an antithrombotic agent and a neuraxial or peripheral nerve block, with dedicated bridging scenarios.

All calculations run locally in the browser. Patient data is not transmitted or stored by the application.

## Guideline sources

- **ASRA PM, 5th edition (2025):** Kopp SL, Vandermeulen E, McBane RD, Perlas A, Leffert L, Horlocker T. *Regional anesthesia in the patient receiving antithrombotic or thrombolytic therapy: ASRA PM Evidence-Based Guidelines (fifth edition).* Reg Anesth Pain Med 2025;0:1–29. doi:10.1136/rapm-2024-105766
- **ESAIC/ESRA (2022):** Kietaibl S, Ferrandis R, Godier A, et al. *Regional anaesthesia in patients on antithrombotic drugs. Joint ESAIC/ESRA guidelines.* Eur J Anaesthesiol 2022;39:100–132. doi:10.1097/EJA.0000000000001600

No guideline text is reproduced verbatim. The application presents paraphrased summaries and factual data (thresholds, intervals and recommendation grades), with source citations and DOI references.

## Mobile-first interface

The interface is designed phone-first for Android: large touch targets, responsive two-column patient fields where space allows, sticky section navigation, readable result cards, accessible live result announcements, and safe-area spacing. Tablet and desktop layouts expand progressively. The interface stylesheet is presentation-only; `rules.js` and the calculation paths in `app.js` retain the original clinical logic.

## Preserved design decisions

- ASRA is the primary source for the countdown; ESAIC/ESRA is displayed alongside it. Differences are flagged rather than silently reconciled.
- For a guideline interval range, the application calculates using the upper end and marks the lower end.
- No silent fallback: if required creatinine clearance or age information is missing, the application does not invent a number.
- Cockcroft–Gault is used for creatinine clearance. In obesity (BMI ≥ 30), the app's adjusted body-weight method is an explicitly disclosed app-specific inference, not a guideline recommendation.
- The app uses age 75 as its operational threshold for “older” fondaparinux patients; this is an app-specific inference, not a guideline definition.

## Modules

1. **Drug-free interval:** medication, dose category, block type, last dose date/time and patient parameters.
2. **Bridging:** VKA bridging risk stratification and an ESAIC R20 antiplatelet-bridging scenario.

The medication and guideline datasets remain separated from the user interface in `rules.js`. The calculation engine remains in `app.js`.

## Scope limitations

Combined antithrombotic therapies (except the dedicated bridging scenarios), emergencies, paediatric patients and surgical bleeding-risk assessment are outside the calculator's scope. For patients taking more than one antithrombotic agent, the longest applicable interval should be considered (ESAIC R19, 1C).

**Clinical safety:** This is an educational and decision-support reference, not a validated medical device or a prescribing tool. It does not replace clinical judgement, local protocols or review of the original guideline. Verify every recommendation against the primary source before applying it to a patient.

## Files

- `index.html` — application shell and English interface
- `app.css` — responsive interface styles
- `app.js` — calculation engine and rendering
- `rules.js` — guideline-derived data, kept separate from the UI
- `test.cjs`, `test.mjs` — original automated tests
- `manifest.webmanifest`, `sw.js`, `icon.*` — PWA installation and offline support

Classic scripts are retained (not ES modules) so the app can also be opened locally from `file://`. The service worker requires HTTPS and is enabled automatically on GitHub Pages.

## Run locally

Open `index.html` in a browser. The application works locally without a server; offline caching is available when served over HTTPS.

## Publish on GitHub Pages

1. Upload the project files to the root of a GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then save.
5. Open the published GitHub Pages URL.

## Tests

Run:

```bash
node test.cjs
```

The original test suite contains 105 assertions covering guideline thresholds, renal cut-offs, dose categories, Cockcroft–Gault calculations (mg/dL and µmol/L), adjusted body weight and data completeness.

The English release retains the original clinical rule values and calculation paths. Text translation does not constitute clinical revalidation.


## CHA₂DS₂-VASc calculator (atrial fibrillation bridging screen)

In the atrial-fibrillation bridging pathway, the score is calculated automatically using age and sex from Patient details, plus selectable risk factors: heart failure/LV dysfunction (1), hypertension (1), diabetes (1), previous stroke/TIA/systemic thromboembolism (2), and vascular disease (1). Female sex category adds 1; age 65–74 adds 1; age ≥75 adds 2. A recent stroke/TIA is also treated as a prior stroke for the score and remains a separate high-risk feature in the ASRA Table 3 screen. Rheumatic valvular heart disease remains a separate high-risk feature and is not included in CHA₂DS₂-VASc.

The calculator is a data-entry aid. The ASRA Table 3 mapping and bridging decision logic are unchanged. Verify the scoring convention and patient-specific classification against the primary guideline and local protocol.


## Visual theme (v1.5)
The mobile interface uses a warm ivory background, restrained purple primary colour, white rounded cards, subtle borders and pastel score/result panels. The visual changes are presentation-only. Clinical rules and scoring logic are not changed in this theme release.
