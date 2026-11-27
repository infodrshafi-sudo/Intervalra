/* ============================================================
   rules.js — dati delle linee guida, separati dalla IU.
   Fonti codificate:
   [A] Kopp SL, Vandermeulen E, McBane RD, Perlas A, Leffert L, Horlocker T.
       Regional anesthesia in the patient receiving antithrombotic or
       thrombolytic therapy: ASRA PM Evidence-Based Guidelines (5th ed).
       Reg Anesth Pain Med 2025. doi:10.1136/rapm-2024-105766
   [E] Kietaibl S, Ferrandis R, Godier A, et al. Regional anaesthesia in
       patients on antithrombotic drugs. Joint ESAIC/ESRA guidelines.
       Eur J Anaesthesiol 2022;39:100-132. doi:10.1097/EJA.0000000000001600

   NOTA: nessun testo delle linee guida e' riprodotto verbatim.
   I contenuti testuali are English paraphrases; i values numerici,
   the soglie e i gradi di raccomandazione are dati fattuali.
   ============================================================ */

const META = {
  version: '1.3.0-en',
  built: '2026-11-27',
  sources: {
    A: {
      short: 'ASRA PM, 5th ed.',
      full: 'Kopp SL et al. Reg Anesth Pain Med 2025;0:1–29',
      doi: '10.1136/rapm-2024-105766',
      note: 'Published online on 29 Jan 2025 (with correction notice). Supersedes the 4th edition (2018).'
    },
    E: {
      short: 'ESAIC/ESRA',
      full: 'Kietaibl S et al. Eur J Anaesthesiol 2022;39:100–132',
      doi: '10.1097/EJA.0000000000001600',
      note: 'Joint European guidelines, 2022.'
    }
  }
};

/* ------------------------------------------------------------
   TIPI DI RISULTATO
   hours   : interval fisso in hours
   days    : interval fisso in days
   range   : interval min–max (unit: 'h' | 'd')
   lab     : no interval fisso, is required a value di laboratorio
   against : block not recommended (with eventuale via d'uscita)
   zero    : nessun intervallo richiesto
   ------------------------------------------------------------ */

const T = {
  h: (v, o = {}) => ({ type: 'hours', value: v, ...o }),
  d: (v, o = {}) => ({ type: 'days', value: v, ...o }),
  range: (a, b, unit, o = {}) => ({ type: 'range', min: a, max: b, unit, ...o }),
  lab: (o = {}) => ({ type: 'lab', ...o }),
  against: (o = {}) => ({ type: 'against', ...o }),
  zero: (o = {}) => ({ type: 'zero', ...o })
};

/* `when` : condizioni valutate in ordine, la prima che matcha vince.
   crclMin = CrCl >= n ; crclMax = CrCl < n ; ageMin = eta >= n */

const DRUGS = [

  /* ===================== DOAC — anti-Xa diretti ===================== */
  {
    id: 'apixaban',
    label: 'Apixaban',
    brand: 'Eliquis',
    group: 'DOAC — direct factor Xa inhibitor',
    renal: 'optional',
    assay: 'Apixaban plasma level < 30 ng/mL, or anti-Xa activity ≤ 0.1 IU/mL.',
    doses: [
      { id: 'low', label: 'Low dose', hint: '2.5 mg twice daily — DVT prophylaxis after hip/knee arthroplasty; reduction of recurrent DVT/PE risk after initial treatment.' },
      { id: 'high', label: 'High dose', hint: '5 mg twice daily (NVAF) · 10 mg twice daily for 7 days, then 5 mg twice daily (DVT/PE treatment) · 2.5 mg twice daily if ≥2 apply: age ≥80, weight <60 kg, creatinine ≥1.5 mg/dL.' }
    ],
    deep: {
      low: {
        A: [{ when: {}, r: T.h(36, { grade: 'IIC', text: 'Withhold low-dose apixaban for at least 36 hours before a neuraxial or deep block. If the interval is < 36 hours, consider a plasma drug level or anti-Xa activity.' }) }],
        E: [{ when: {}, r: T.h(36, { grade: '1C', text: 'Last dose at least 36 hours before the neuraxial procedure.' }) }]
      },
      high: {
        A: [{ when: {}, r: T.h(72, { grade: 'IIC', text: 'Withhold high-dose apixaban for at least 72 hours before a neuraxial or deep block. If the interval is < 72 hours, consider a plasma drug level or anti-Xa activity. ASRA does not specify a renal-function adjustment for apixaban.' }) }],
        E: [
          { when: { crclMax: 30 }, r: T.lab({ grade: '2C', text: 'With CrCl < 30 mL/min, the procedure may be performed if the appropriate laboratory assay is within the local laboratory\'s normal range.' }) },
          { when: {}, r: T.h(72, { grade: '1C', text: 'Last dose at least 72 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      low: { A: { text: 'Needle placement or catheter removal at least 6 hours before the first postoperative dose.', grade: 'IIC' } },
      high: { A: { text: 'Needle placement or catheter removal at least 24 hours before the first postoperative dose.', grade: 'IIC' } }
    },
    catheter: {
      low: 'If a low dose is inadvertently administered with a catheter in place: withhold for at least 36 hours before removal, or document a drug level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL. [A, IIC]',
      high: 'If a high dose is inadvertently administered with a catheter in place: withhold for at least 72 hours before removal, or document a drug level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL. [A, IIC]'
    },
    extra: ['Traumatic needle placement: the manufacturer recommends delaying the next apixaban dose by 48 hours. [A]']
  },

  {
    id: 'rivaroxaban',
    label: 'Rivaroxaban',
    brand: 'Xarelto',
    group: 'DOAC — direct factor Xa inhibitor',
    renal: 'required',
    assay: 'Rivaroxaban plasma level < 30 ng/mL, or anti-Xa activity ≤ 0.1 IU/mL.',
    doses: [
      { id: 'low', label: 'Low dose', hint: '10 mg/day (DVT prophylaxis after hip/knee arthroplasty; VTE prophylaxis in medically ill patients; recurrent DVT/PE) · 2.5 mg twice daily + aspirin (CAD/PAD).' },
      { id: 'high', label: 'High dose', hint: '20 mg/day (NVAF; 15 mg/day if CrCl 15–50) · 15 mg twice daily for 21 days, then 20 mg/day (DVT/PE treatment).' }
    ],
    deep: {
      low: {
        A: [
          { when: { crclMax: 30 }, r: T.h(30, { grade: 'IIC', text: 'With CrCl < 30 mL/min, withhold low-dose rivaroxaban for at least 30 hours before the block.' }) },
          { when: {}, r: T.h(24, { grade: 'IIC', text: 'Withhold low-dose rivaroxaban for at least 24 hours before a neuraxial or deep block. If the interval is < 24 hours, consider a plasma drug level or anti-Xa assay.' }) }
        ],
        E: [
          { when: { crclMax: 30 }, r: T.h(30, { grade: '1C', text: 'With CrCl < 30 mL/min, the last dose should be at least 30 hours before the procedure.' }) },
          { when: {}, r: T.h(24, { grade: '1C', text: 'Last dose at least 24 hours before the neuraxial procedure.' }) }
        ]
      },
      high: {
        A: [{ when: {}, r: T.h(72, { grade: 'IIC', text: 'Withhold high-dose rivaroxaban for at least 72 hours before a neuraxial or deep block. If the interval is < 72 hours, consider a plasma drug level or anti-Xa assay. ASRA does not specify a renal adjustment for the high dose.' }) }],
        E: [
          { when: { crclMax: 30 }, r: T.lab({ grade: '2C', text: 'With CrCl < 30 mL/min, the procedure may be performed if the appropriate laboratory assay is within the local laboratory\'s normal range.' }) },
          { when: {}, r: T.h(72, { grade: '1C', text: 'Last dose at least 72 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      low: { A: { text: 'Needle placement or catheter removal at least 6 hours before the first postoperative dose.', grade: 'IIC' } },
      high: { A: { text: 'Needle placement or catheter removal at least 24 hours before the first postoperative dose.', grade: 'IIC' } }
    },
    catheter: {
      low: 'If a low dose is inadvertently administered with a catheter in place: withhold for ≥24 hours (30 hours if CrCl <30) before removal, or document a drug level <30 ng/mL or anti-Xa ≤0.1 IU/mL. [A, IIC]',
      high: 'If a high dose is inadvertently administered with a catheter in place: withhold for ≥72 hours before removal, or document a drug level <30 ng/mL or anti-Xa ≤0.1 IU/mL. [A, IIC]'
    },
    extra: ['Traumatic needle placement: the manufacturer recommends delaying the next rivaroxaban dose by 24 hours. [A]']
  },

  {
    id: 'edoxaban',
    label: 'Edoxaban',
    brand: 'Lixiana / Savaysa',
    group: 'DOAC — direct factor Xa inhibitor',
    renal: 'optional',
    assay: 'Edoxaban plasma level < 30 ng/mL, or anti-Xa activity ≤ 0.1 IU/mL.',
    doses: [
      { id: 'low', label: 'Low dose', hint: 'There is no approved indication for low-dose edoxaban.', unavailable: 'ASRA 5th edition notes that there is no approved indication for low-dose edoxaban. Select “High dose”.' },
      { id: 'high', label: 'High dose', hint: '60 mg/day (NVAF, CrCl >50–≤95; do not use if CrCl >95) · 30 mg/day if CrCl 15–50, body weight ≤60 kg or P-gp inhibitors · DVT/PE treatment 60 mg/day.' }
    ],
    deep: {
      high: {
        A: [{ when: {}, r: T.h(72, { grade: 'IIC', text: 'Withhold high-dose edoxaban for at least 72 hours before a neuraxial or deep block. If the interval is < 72 hours, consider a plasma drug level or anti-Xa assay. Specific edoxaban data are lacking; this recommendation is based on pharmacokinetics and expert opinion.' }) }],
        E: [
          { when: { crclMax: 30 }, r: T.lab({ grade: '2C', text: 'With CrCl < 30 mL/min, the procedure may be performed if the appropriate laboratory assay is within the local laboratory\'s normal range.' }) },
          { when: {}, r: T.h(72, { grade: '1C', text: 'Last dose at least 72 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      high: { A: { text: 'Needle placement or catheter removal at least 24 hours before the first postoperative dose.', grade: 'IIC' } }
    },
    catheter: {
      high: 'If a high dose is inadvertently administered with a catheter in place: withhold for ≥72 hours before removal, or document a drug level <30 ng/mL or anti-Xa ≤0.1 IU/mL. [A, IIC]'
    },
    extra: ['ASRA does not provide recommendations on traumatic needle placement for edoxaban. [A]']
  },

  /* ===================== DOAC — direct thrombin inhibitor ===================== */
  {
    id: 'dabigatran',
    label: 'Dabigatran',
    brand: 'Pradaxa',
    group: 'DOAC — direct thrombin inhibitor',
    renal: 'required',
    assay: 'Dabigatran plasma level < 30 ng/mL (dTT). PT and aPTT cannot be used to quantify dabigatran.',
    doses: [
      { id: 'low', label: 'Low dose', hint: '110 mg on day 1, then 220 mg/day — DVT/PE prophylaxis after hip arthroplasty (CrCl >30).' },
      { id: 'high', label: 'High dose', hint: '150 mg twice daily (NVAF, CrCl >30; DVT/PE treatment) · 75 mg twice daily if CrCl 15–30 or CrCl 30–50 with P-gp inhibitors.' }
    ],
    deep: {
      low: {
        A: [
          { when: { crclMax: 30 }, r: T.against({ grade: 'IIC', escape: true, text: 'With CrCl <30 mL/min, ASRA advises against neuraxial or deep blocks unless a dabigatran plasma level <30 ng/mL is available.' }) },
          { when: {}, r: T.h(48, { grade: 'IIC', text: 'Withhold low-dose dabigatran for at least 48 hours before a neuraxial or deep block. If the interval is < 48 hours, consider a plasma drug level.' }) }
        ],
        E: [{ when: {}, r: T.h(48, { grade: '1C', text: 'Last dose at least 48 hours before the neuraxial procedure.' }) }]
      },
      high: {
        A: [
          { when: { crclMax: 30 }, r: T.against({ grade: 'IIC', escape: true, text: 'With CrCl <30 mL/min, ASRA advises against neuraxial or deep blocks unless a dabigatran plasma level <30 ng/mL is available.' }) },
          { when: { crclMin: 30, crclMax: 50 }, r: T.h(120, { grade: 'IIC', text: 'With CrCl 30–49 mL/min, withhold high-dose dabigatran for 120 hours before the block. If the interval is <120 hours, consider a plasma drug level.' }) },
          { when: { crclMin: 50 }, r: T.h(72, { grade: 'IIC', text: 'With CrCl ≥50 mL/min, withhold high-dose dabigatran for at least 72 hours before the block. If the interval is <72 hours, consider a plasma drug level.' }) }
        ],
        E: [
          { when: { crclMax: 50 }, r: T.lab({ grade: '2C', text: 'With CrCl <50 mL/min, the procedure may be performed if thrombin time is within the local laboratory\'s normal range (or drug level <30 ng/mL).' }) },
          { when: {}, r: T.h(72, { grade: '1C', text: 'Last dose at least 72 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      low: { A: { text: 'Needle placement or catheter removal at least 6 hours before the first postoperative dose.', grade: 'IIC' } },
      high: { A: { text: 'Needle placement or catheter removal at least 24 hours before the first postoperative dose.', grade: 'IIC' } }
    },
    catheter: {
      low: 'If a low dose is inadvertently administered with a catheter in place: withhold for ≥48 hours before removal, or document a drug level <30 ng/mL. [A, IIC]',
      high: 'If a high dose is inadvertently administered with a catheter in place: withhold for ≥72 hours (120 hours if CrCl 30–49) before removal, or document a drug level <30 ng/mL. [A, IIC]'
    },
    extra: ['ASRA does not provide recommendations on traumatic needle placement for dabigatran. [A]']
  },

  /* ===================== VKA ===================== */
  {
    id: 'warfarin',
    label: 'Warfarin',
    brand: 'Coumadin',
    group: 'Vitamin K antagonist',
    renal: 'no',
    gate: 'INR measured and normalized according to the local laboratory reference range.',
    doses: [{ id: 'std', label: 'Therapeutic dose', hint: 'Any dose used for chronic therapy.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.d(5, { grade: 'IB', gate: true, text: 'Withhold warfarin for 5 days before the planned procedures and measure the INR. The INR must be normalized (within the local laboratory\'s normal range) before needle placement. Time alone is not sufficient; the laboratory value is required.' }) }],
        E: [{ when: {}, r: T.d(5, { grade: '1C/2C', gate: true, text: 'Perform the neuraxial procedures after the VKA has been withheld and the INR has returned to the local laboratory\'s normal range (e.g. 1.1), irrespective of the target INR. A last dose 5 days before is suggested (2C). An INR < 1.5 may be acceptable in an individual patient after risk–benefit assessment (2C).' }) }]
      }
    },
    resume: {
      std: { A: { text: 'Remove neuraxial catheters with an INR < 1.5. With an INR of 1.5–3, the risk of maintaining the catheter is unknown: maintain or remove cautiously while monitoring the INR and duration of therapy. With an INR > 3, reduce or withhold the dose if the catheter is in place (grade IA). Perform neurological assessment for at least 48 hours after removal.', grade: 'IIC/IA' } }
    },
    catheter: {
      std: 'During epidural analgesia with low-dose warfarin: monitor the INR daily. Perform routine sensory and motor neurological testing; adjust the analgesic solution to minimize motor block. [A, IIC/IC]'
    },
    extra: [
      'INR ≤1.4 in patients never exposed to warfarin does not increase the risk of spinal bleeding. [A]',
      'Acenocoumarol (Sintrom): ESAIC suggests a last dose 3 days before; phenprocoumon 7 days before. A normalized INR remains the criterion. [E, 2C]'
    ]
  },

  /* ===================== LMWH ===================== */
  {
    id: 'lmwh-low',
    label: 'LMWH — low dose',
    brand: 'Enoxaparina, dalteparina, nadroparina, tinzaparina',
    group: 'Low-molecular-weight heparin',
    renal: 'required',
    assay: 'Anti-Xa activity ≤ 0.1 IU/mL (an acceptable level has not been established; ASRA suggests this threshold).',
    doses: [{ id: 'std', label: 'Low dose (prophylactic)', hint: 'Enoxaparina 40 mg/day o 30 mg twice daily · dalteparina 5000 IU/die · ESAIC: ≤ 50 IU anti-Xa/kg/die.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.h(12, { grade: 'IC', text: 'Needle placement should occur at least 12 hours after a low dose of LMWH. If the interval is < 12 hours, consider anti-Xa activity (2C). ASRA does not specify a fixed extension for renal impairment, but suggests considering residual anti-Xa activity in older adults, patients with severe obesity, and those with severe renal impairment.' }) }],
        E: [
          { when: { crclMax: 30 }, r: T.h(24, { grade: '1C', text: 'With CrCl < 30 mL/min, halve the low dose of LMWH or double the drug-free interval to 24 hours.' }) },
          { when: {}, r: T.h(12, { grade: '1C', text: 'Last administration at least 12 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      std: { A: { text: 'Low dose twice daily: give the first dose the following day and at least 12 hours after needle placement; remove the catheter before starting LMWH and delay administration for 4 hours after removal. Once-daily low dose: first dose ≥12 hours after needle placement, second dose no sooner than 24 hours after the first; the catheter may remain in place and should be removed 12 hours after the last dose, with the next dose ≥4 hours after removal.', grade: 'IC' } }
    },
    catheter: {
      std: 'With a neuraxial catheter in place, concomitant administration of drugs that affect haemostasis (antiplatelet agents, standard heparin, dextran) is discouraged, regardless of the LMWH regimen (grade IA). If LMWH therapy exceeds 4 days, check the platelet count before needle placement (grade IC). [A]'
    },
    extra: ['Blood encountered during needle or catheter placement does not require cancellation of surgery, but delaying LMWH initiation by 24 hours is suggested, after discussion with the surgeon. [A, IIC]']
  },

  {
    id: 'lmwh-high',
    label: 'LMWH — high dose',
    brand: 'Enoxaparina, dalteparina, tinzaparina',
    group: 'Low-molecular-weight heparin',
    renal: 'required',
    assay: 'Anti-Xa activity ≤ 0.1 IU/mL (an acceptable level has not been established; ASRA suggests this threshold).',
    doses: [{ id: 'std', label: 'High dose (therapeutic / bridging)', hint: 'Enoxaparina 1 mg/kg twice daily o 1,5 mg/kg/die · dalteparina 120 IU/kg twice daily o 200 IU/kg/die · tinzaparina 175 IU/kg/die · ESAIC: > 50 IU anti-Xa/kg/die.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.h(24, { grade: 'IC', text: 'With high (therapeutic) LMWH doses, needle placement or catheter insertion should be delayed for at least 24 hours. If the interval is < 24 hours, consider anti-Xa testing, particularly in patients over 75 years and with CrCl ≤ 30 mL/min (IIC). In moderate (CrCl 30–49) or severe (< 30) renal impairment, the last dose should be halved.' }) }],
        E: [
          { when: { crclMax: 30 }, r: T.h(48, { grade: '1C', text: 'With CrCl < 30 mL/min, halve the high dose of LMWH or double the drug-free interval to 48 hours; alternatively, wait until the laboratory target is reached (anti-Xa ≤ 0.1 IU/mL).' }) },
          { when: {}, r: T.h(24, { grade: '1C', text: 'Last administration at least 24 hours before the neuraxial procedure.' }) }
        ]
      }
    },
    resume: {
      std: { A: { text: 'High-dose LMWH may be restarted 24 hours after surgery that is not at high bleeding risk and 48–72 hours after high-bleeding-risk surgery. Remove neuraxial catheters 4 hours before the first postoperative dose; the first postoperative dose must also be at least 24 hours after needle placement or catheter insertion — use whichever interval is longer.', grade: 'IC' } }
    },
    catheter: {
      std: 'ESAIC: high-dose LMWH, VKA, DOACs and high-dose unfractionated heparin should not be administered while a neuraxial catheter is in place; low-dose LMWH may be used in the meantime. [E, 2C]'
    },
    extra: [
      'Recent observational studies: a significant proportion of patients have measurable anti-Xa activity 24 hours after the last high dose. In a 2023 prospective trial (n=103), the median time for anti-Xa to fall below 0.2 IU/mL was 31.5 hours. [A]',
      'LMWH therapy >4 days: check the platelet count before needle placement (risk of HIT). [A, IC]'
    ]
  },

  /* ===================== UFH ===================== */
  {
    id: 'ufh-iv',
    label: 'IV unfractionated heparin',
    brand: 'IV sodium heparin',
    group: 'Unfractionated heparin',
    renal: 'no',
    gate: 'Coagulation status assessed and normal (aPTT / anti-Xa / ACT within the local laboratory reference range).',
    doses: [{ id: 'std', label: 'IV infusion or bolus', hint: 'Any intravenous regimen.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.range(4, 6, 'h', { grade: 'IA', gate: true, text: 'Stop the heparin infusion for at least 4–6 hours and verify normal coagulation status before a neuraxial or deep block. Delay IV re-administration for at least 1 hour after needle placement.' }) }],
        E: [{ when: {}, r: T.h(6, { grade: '2C', gate: true, text: 'High-dose UFH: the procedure may be performed when anti-Xa, aPTT or ACT have returned to the local laboratory\'s normal range; a last IV administration at least 6 hours beforehand is suggested. For low-dose IV UFH (≤100 IU/kg/day): 4 hours.' }) }]
      }
    },
    resume: {
      std: { A: { text: 'Delay IV heparin for at least 1 hour after needle placement. Remove the catheter 4–6 hours after the last dose and after coagulation status has been assessed; restart heparin 1 hour after removal. Monitor for motor block postoperatively and use the lowest effective local anaesthetic concentration to detect a haematoma early.', grade: 'IA' } }
    },
    catheter: {
      std: 'Maintaining neuraxial or deep plexus catheters during full anticoagulation in cardiac surgery is not suggested. If heparinization is unexpected, monitor neurological status and use the lowest effective local anaesthetic concentration. [A, IIC]'
    },
    extra: [
      'UFH therapy >4 days: check the platelet count before block placement or catheter removal (HIT). [A, IC]',
      'Bloody or difficult needle placement: there is no evidence supporting mandatory cancellation of the case. Communicate with the surgeon and make an individualized decision. [A, IA]',
      'Neuraxial anaesthesia is not recommended during high-dose anticoagulation and cardiopulmonary bypass. [A]'
    ]
  },

  {
    id: 'ufh-sc-low',
    label: 'Subcutaneous UFH — low dose',
    brand: 'Subcutaneous calcium / sodium heparin',
    group: 'Unfractionated heparin',
    renal: 'no',
    gate: 'In alternativa all’waiting: stato coagulativo valutato e normale.',
    doses: [{ id: 'std', label: '5000 IU ×2 o three times daily', hint: 'Thromboprophylaxis. ESAIC: ≤200 IU/kg/day SC.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.range(4, 6, 'h', { grade: 'IIC', text: 'With preoperative low-dose SC UFH (5,000 IU twice or three times daily), needle placement should occur at least 4–6 hours after administration, or after coagulation status has been assessed and found normal.' }) }],
        E: [{ when: {}, r: T.h(4, { grade: '1C', text: 'Last administration at least 4 hours before the neuraxial procedure.' }) }]
      }
    },
    resume: {
      std: { A: { text: 'There is no contraindication to maintaining a neuraxial catheter with low-dose UFH. Remove the catheter at least 4–6 hours after administration; the next heparin dose may be given immediately after removal.', grade: 'IIC' } }
    },
    catheter: { std: 'Review medication daily to identify other drugs that affect haemostasis (antiplatelet agents, LMWH, oral anticoagulants). [A, IB]' },
    extra: ['UFH therapy >4 days: check the platelet count before block placement or catheter removal (HIT). [A, IC]']
  },

  {
    id: 'ufh-sc-high',
    label: 'Subcutaneous UFH — high dose',
    brand: 'Subcutaneous calcium / sodium heparin',
    group: 'Unfractionated heparin',
    renal: 'no',
    gate: 'Confirmation of normal coagulation status (aPTT).',
    doses: [
      { id: 'mid', label: '7500–10 000 IU twice daily o ≤ 20 000 IU/die', hint: 'Intermediate dose.' },
      { id: 'high', label: '>10,000 IU per dose or >20,000 IU/day', hint: 'High dose.' }
    ],
    deep: {
      mid: {
        A: [{ when: {}, r: T.h(12, { grade: 'IIC', gate: true, text: 'With 7,500–10,000 IU twice daily or a total daily dose ≤20,000 IU, the neuraxial block should occur at least 12 hours after SC administration, with confirmation of normal coagulation status.' }) }],
        E: [{ when: {}, r: T.h(12, { grade: '2C', gate: true, text: 'High-dose subcutaneous UFH: a last administration at least 12 hours beforehand is suggested; the procedure may be performed if anti-Xa, aPTT or ACT are within the local laboratory\'s normal range.' }) }]
      },
      high: {
        A: [{ when: {}, r: T.h(24, { grade: 'IIC', gate: true, text: 'With >10,000 IU per dose or >20,000 IU/day, the neuraxial block should occur at least 24 hours after SC administration, with confirmation of normal coagulation status.' }) }],
        E: [{ when: {}, r: T.h(12, { grade: '2C', gate: true, text: 'ESAIC does not distinguish this dose category: for high-dose SC UFH (>200 IU/kg/day), it suggests at least 12 hours and return of tests to the local laboratory\'s normal range.' }) }]
      }
    },
    resume: {
      mid: { A: { text: 'The safety of neuraxial catheters with doses >5,000 IU for administration or >15,000 IU/day has not been established. Assess risks and benefits individually, increase neurological monitoring, and use solutions that minimize sensory and motor block.', grade: 'IIC' } },
      high: { A: { text: 'The safety of neuraxial catheters with doses >5,000 IU for administration or >15,000 IU/day has not been established. Assess risks and benefits individually, increase neurological monitoring, and use solutions that minimize sensory and motor block.', grade: 'IIC' } }
    },
    catheter: {
      mid: 'Safety not established. Individualized decision + enhanced neurological monitoring. [A, IIC]',
      high: 'Safety not established. Individualized decision + enhanced neurological monitoring. [A, IIC]'
    },
    extra: [
      'The effect of UFH is not linear: doses >5,000 IU disproportionately increase the intensity and duration of the effect. [A]',
      'UFH therapy >4 days: check the platelet count (HIT). [A, IC]'
    ]
  },

  /* ===================== Fondaparinux ===================== */
  {
    id: 'fondaparinux',
    label: 'Fondaparinux',
    brand: 'Arixtra',
    group: 'Parenteral factor Xa inhibitor',
    renal: 'required',
    age: 'required',
    assay: 'activity anti-Xa calibrata sul fondaparinux ≤ 0,1 IU/mL.',
    elderlyCut: 75,
    doses: [
      { id: 'low', label: 'Low dose', hint: '2,5 mg/day — prophylaxis VTE.' },
      { id: 'high', label: 'High dose', hint: '5–10 mg/day — treatment of acute DVT and PE.' }
    ],
    deep: {
      low: {
        A: [
          { when: { crclMax: 30 }, r: T.against({ grade: 'IIC', text: 'In severe renal impairment (CrCl <30 mL/min), ASRA advises against neuraxial and deep plexus/peripheral nerve blocks because the half-life is 72 hours. The drug is also contraindicated with CrCl <30 and in patients weighing <50 kg.' }) },
          { when: { crclMin: 30, crclMax: 50 }, r: T.h(58, { grade: 'IIC', text: 'With moderate renal impairment (CrCl 30–50 mL/min), withhold fondaparinux for at least 58 hours.' }) },
          { when: { ageMin: 75 }, r: T.h(42, { grade: 'IIC', ageInferred: true, text: 'In older patients with normal renal function, withhold the low dose (2.5 mg/day) for 42 hours.' }) },
          { when: {}, r: T.h(36, { grade: 'IIC', ageInferred: true, text: 'In younger patients with normal renal function, withhold the low dose (2.5 mg/day) for 36 hours.' }) }
        ],
        E: [
          { when: { crclMax: 50 }, r: T.h(72, { grade: '1C', text: 'With CrCl <50 mL/min, the last low dose should be at least 72 hours before the procedure, or fondaparinux should be reduced to 1.5 mg/day.' }) },
          { when: {}, r: T.h(36, { grade: '1C', text: 'Last low-dose administration (≤ 2.5 mg/day) at least 36 hours before the neuraxial procedure.' }) }
        ]
      },
      high: {
        A: [
          { when: { crclMax: 30 }, r: T.against({ grade: 'IIC', text: 'Fondaparinux is contraindicated with CrCl < 30 mL/min; ASRA advises against neuraxial and deep blocks because of its 72-hour half-life.' }) },
          { when: { ageMin: 75 }, r: T.h(105, { grade: 'IIC', ageInferred: true, text: 'In older patients with normal renal function, withhold the high dose (5–10 mg/day) for at least 105 hours.' }) },
          { when: {}, r: T.h(70, { grade: 'IIC', ageInferred: true, text: 'In younger patients with normal renal function, withhold the high dose (5–10 mg/day) for at least 70 hours.' }) }
        ],
        E: [{ when: {}, r: T.against({ grade: '1C', escape: true, text: 'With high-dose fondaparinux (> 2.5 mg/day), ESAIC does not recommend neuraxial procedures. If unavoidable (e.g. catheter removal), perform them only when fondaparinux-calibrated anti-Xa has returned to the local laboratory\'s normal range (2C); an interval of approximately 4 days is suggested (2C).' }) }]
      }
    },
    resume: {
      low: { A: { text: 'Neuraxial catheters should be removed at least 6 hours before the first postoperative dose.', grade: 'IIC' } },
      high: { A: { text: 'Neuraxial catheters should be removed at least 6 hours before the first postoperative dose.', grade: 'IIC' } }
    },
    catheter: {
      low: 'If needle placement is considered before the recommended intervals, test fondaparinux-calibrated anti-Xa activity (≤ 0.1 IU/mL). [A, IIC]',
      high: 'If needle placement is considered before the recommended intervals, test fondaparinux-calibrated anti-Xa activity (≤ 0.1 IU/mL). [A, IIC]'
    },
    extra: [
      'Plasma half-life: 17 hours in healthy younger adults, 21 hours in healthy older adults, 29 hours with CrCl 30–50, and 72 hours with CrCl < 30. Protamine is ineffective. [A]',
      'ASRA does not define “younger” and “older” numerically. This app uses 75 years as the threshold; this is an app-specific inference, not a guideline statement.'
    ]
  },

  /* ===================== Antiaggreganti ===================== */
  {
    id: 'aspirin',
    label: 'Acetylsalicylic acid',
    brand: 'Aspirin, Cardioaspirin',
    group: 'Antiplatelet — COX-1 inhibitor',
    renal: 'no',
    doses: [
      { id: 'low', label: 'Low dose (< 200 mg/day)', hint: 'Cardioaspirin 100 mg. ESAIC: < 200 mg/day.' },
      { id: 'high', label: 'High dose (≥ 200 mg/day)', hint: 'ESAIC: ≥ 200 mg/day.' }
    ],
    deep: {
      low: {
        A: [{ when: {}, r: T.zero({ grade: 'IC', text: 'NSAIDs and aspirin do not represent an additional risk of major bleeding after regional techniques and do not create a level of risk that interferes with neuraxial or deep plexus/peripheral nerve blocks. There is no specific recommendation for timing of a single injection, catheter techniques, postoperative monitoring or catheter removal.' }) }],
        E: [{ when: {}, r: T.zero({ grade: '1C', text: 'Low-dose aspirin (< 200 mg) is not a contraindication to neuraxial procedures when the risk–benefit assessment is favourable. Single-shot spinal anaesthesia is preferred to epidural anaesthesia (1C).' }) }]
      },
      high: {
        A: [{ when: {}, r: T.zero({ grade: 'IC', text: 'ASRA does not distinguish by dose: NSAIDs and aspirin do not create a level of risk that interferes with block performance. This differs from ESAIC, which suggests 3–7 days for doses ≥200 mg.' }) }],
        E: [{ when: {}, r: T.range(3, 7, 'd', { grade: '1C', text: 'With high-dose aspirin (≥ 200 mg), the last dose should be taken at least 3 days (with a normal platelet count), and up to 7 days, before the neuraxial procedure. Consider specific platelet-function testing.' }) }]
      }
    },
    resume: {
      low: { A: { text: 'No specific timing recommendation. ESAIC: the next dose may be given at its normally scheduled time.', grade: 'IC' } },
      high: { A: { text: 'ESAIC: the next high dose may be administered at least 6 hours after the neuraxial procedure (2C).', grade: '—' } }
    },
    catheter: {
      low: 'No specific concern regarding catheter-removal timing. [A, IC]',
      high: 'ASRA has no specific concern regarding catheter-removal timing. [A, IC]'
    },
    extra: ['NSAIDs alone do not significantly increase the risk of spinal haematoma, but combination with UFH, LMWH, oral anticoagulants and thrombolytics increases the frequency of bleeding complications. [A]']
  },

  {
    id: 'clopidogrel',
    label: 'Clopidogrel',
    brand: 'Plavix',
    group: 'Antiplatelet — thienopyridine, P2Y12 inhibitor',
    renal: 'no',
    doses: [{ id: 'std', label: '75 mg/day (or loading dose)', hint: 'Steady state in 7 days with 75 mg/day; in 2–15 hours with a 300–600 mg loading dose.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.range(5, 7, 'd', { grade: 'IIC', text: 'The suggested interval between stopping clopidogrel and needle placement is 5–7 days. These intervals reflect product information and platelet-function recovery: most patients recover by the shorter interval, but patients at high bleeding risk require longer intervals.' }) }],
        E: [{ when: {}, r: T.range(5, 7, 'd', { grade: '1C', text: 'Regardless of dose, the last dose should be 5–7 days before the neuraxial procedure. A normal platelet count and/or platelet aggregation test may help support using the 5-day interval.' }) }]
      }
    },
    resume: {
      std: { A: { text: 'The thienopyridine may be restarted immediately after needle placement or catheter removal, provided no loading dose is given. If a loading dose is administered, a 6-hour interval between catheter removal and administration is suggested.', grade: 'IIC' } }
    },
    catheter: {
      std: 'Neuraxial and deep plexus catheters may be maintained for 1–2 days with clopidogrel, provided no loading dose is administered (the antiplatelet effect is not immediate). [A, IIC]'
    },
    extra: []
  },

  {
    id: 'prasugrel',
    label: 'Prasugrel',
    brand: 'Efient',
    group: 'Antiplatelet — thienopyridine, P2Y12 inhibitor',
    renal: 'no',
    doses: [{ id: 'std', label: 'Dose standard', hint: '' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.range(7, 10, 'd', { grade: 'IIC', text: 'The suggested interval between stopping prasugrel and needle placement is 7–10 days.' }) }],
        E: [{ when: {}, r: T.d(7, { grade: '1C', text: 'Regardless of dose, the last dose should be 7 days before the neuraxial procedure.' }) }]
      }
    },
    resume: {
      std: { A: { text: 'It may be restarted immediately after needle placement or catheter removal, provided no loading dose is given; if a loading dose is administered, wait 6 hours after removal. ESAIC: the next dose should be given at least 24 hours after the procedure (2C).', grade: 'IIC' } }
    },
    catheter: {
      std: 'Neuraxial and deep plexus catheters should not be maintained with prasugrel because of its rapid onset of action. [A, IIC]'
    },
    extra: ['Recovery of platelet reactivity after discontinuation: ≥50% of patients by day 6, ≥75% by day 7, and ≥90% by day 9. [A]']
  },

  {
    id: 'ticagrelor',
    label: 'Ticagrelor',
    brand: 'Brilique',
    group: 'Antiplatelet — reversible P2Y12 inhibitor',
    renal: 'no',
    doses: [{ id: 'std', label: 'Dose standard', hint: '' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.d(5, { grade: '2C', text: 'The recommended interval between discontinuing ticagrelor and needle placement is 5 days. This differs from the 4th edition, which indicated 5–7 days.' }) }],
        E: [{ when: {}, r: T.d(5, { grade: '1C', text: 'Regardless of dose, the last dose should be 5 days before the neuraxial procedure.' }) }]
      }
    },
    resume: {
      std: { A: { text: 'It may be restarted immediately after needle placement or catheter removal, provided no loading dose is given; if a loading dose is administered, wait 6 hours after removal. ESAIC: the next dose should be given at least 24 hours after the procedure (2C).', grade: 'IIC' } }
    },
    catheter: {
      std: 'Neuraxial catheters should not be maintained with ticagrelor because of its rapid onset of action. [A, IIC]'
    },
    extra: ['After discontinuation, platelet function recovers by 70% in 3 days and returns to baseline in 5 days. [A]']
  },

  {
    id: 'cangrelor',
    label: 'Cangrelor',
    brand: 'Kengrexal',
    group: 'Antiplatelet — reversible IV P2Y12 inhibitor',
    renal: 'no',
    doses: [{ id: 'std', label: 'Infusione IV', hint: '30 µg/kg bolo + 4 µg/kg/min.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.h(3, { grade: 'IIC', text: 'The bleeding risk in the presence of residual cangrelor effect is unknown. Based on its elimination half-life, avoid needle placement for 3 hours after discontinuation.' }) }],
        E: []
      }
    },
    resume: {
      std: { A: { text: 'The first postoperative dose of cangrelor should be administered 8 hours after removal of the neuraxial or deep plexus catheter.', grade: 'IIC' } }
    },
    catheter: { std: 'Catheters should be removed before cangrelor is restarted postoperatively. [A, IIC]' },
    extra: ['Plasma half-life 3–6 minutes; platelet recovery 80% at 60 minutes and 90% at 90 minutes. Not covered by ESAIC. [A]']
  },

  {
    id: 'cilostazol',
    label: 'Cilostazol',
    brand: 'Pletal',
    group: 'Antiplatelet — PDE III inhibitor',
    renal: 'no',
    doses: [{ id: 'std', label: 'Dose standard', hint: '' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.d(2, { grade: 'IIC', text: 'The bleeding risk in the presence of residual cilostazol effect is unknown. Based on its elimination half-life, avoid needle placement for 2 days after discontinuation.' }) }],
        E: []
      }
    },
    resume: {
      std: { A: { text: 'The first postoperative dose of cilostazol should be administered 6 hours after removal of the neuraxial or deep plexus catheter.', grade: 'IIC' } }
    },
    catheter: { std: 'Catheters should be removed before cilostazol is restarted postoperatively. [A, IIC]' },
    extra: ['Half-life 11 hours, prolonged in severe renal impairment; terminal half-life of the active metabolite 21 hours. Not covered by ESAIC. [A]']
  },

  {
    id: 'gp2b3a',
    label: 'GP IIb/IIIa inhibitors',
    brand: 'Abciximab, eptifibatide, tirofiban',
    group: 'Antiplatelet — GP IIb/IIIa antagonists',
    renal: 'no',
    doses: [
      { id: 'abciximab', label: 'Abciximab (ReoPro)', hint: '' },
      { id: 'eptifibatide', label: 'Eptifibatide / tirofiban', hint: '' }
    ],
    deep: {
      abciximab: {
        A: [{ when: {}, r: T.range(24, 48, 'h', { grade: 'IC', gate: true, text: 'Platelet aggregation returns to normal 24–48 hours after abciximab. Avoid needle placement until platelet function has recovered. Use caution in patients receiving dual therapy with possible residual NSAID effect.' }) }],
        E: []
      },
      eptifibatide: {
        A: [{ when: {}, r: T.range(4, 8, 'h', { grade: 'IC', gate: true, text: 'Platelet aggregation returns to normal 4–8 hours after eptifibatide or tirofiban. Avoid needle placement until platelet function has recovered.' }) }],
        E: []
      }
    },
    resume: {
      abciximab: { A: { text: 'These agents are contraindicated within 4 weeks of surgery. If administered in an emergency after a neuraxial or deep plexus technique, limit the infusion to drugs that minimize sensory and motor block and monitor the patient closely for neurological changes.', grade: 'IC' } },
      eptifibatide: { A: { text: 'These agents are contraindicated within 4 weeks of surgery. If administered in an emergency after a neuraxial or deep plexus technique, limit the infusion to drugs that minimize sensory and motor block and monitor the patient closely for neurological changes.', grade: 'IC' } }
    },
    catheter: {
      abciximab: 'The timing of removal depends on the current thrombotic risk, the need to continue antithrombotic therapy, and the bleeding risk during catheter management and removal. [A, IIC]',
      eptifibatide: 'The timing of removal depends on the current thrombotic risk, the need to continue antithrombotic therapy, and the bleeding risk during catheter management and removal. [A, IIC]'
    },
    extra: ['Thrombocytopenia is a known adverse effect. ESAIC did not include these agents in its systematic review. [A]']
  },

  /* ===================== Inibitori diretti della trombina parenterali ===================== */
  {
    id: 'dti-parenteral',
    label: 'Inibitori parenterali of the trombina',
    brand: 'Argatroban, bivalirudin, desirudin',
    group: 'Parenteral anticoagulant',
    renal: 'no',
    doses: [{ id: 'std', label: 'any regime', hint: 'Typically used in patients with HIT who require therapeutic anticoagulation.' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.against({ grade: 'IIC', text: 'ASRA advises against neuraxial techniques in patients receiving parenteral thrombin inhibitors. There is no antidote, and the antithrombin effect cannot be reversed pharmacologically.' }) }],
        E: [{ when: {}, r: T.against({ grade: '2C', escape: true, text: 'ESAIC did not include these agents in its systematic review. If urgently indicated while a catheter is already in place, use multidisciplinary management with laboratory assays and neurological monitoring; the catheter may be removed after short-acting drugs have been withheld for 4–5 half-lives (e.g. argatroban 4 hours).' }) }]
      }
    },
    resume: { std: { A: { text: 'ASRA does not provide restart recommendations because it advises against the block.', grade: '—' } } },
    catheter: { std: 'ESAIC: remove the catheter after withholding the short-acting drug for 4–5 half-lives (argatroban ≈4 hours). [E, 2C]' },
    extra: ['The effect is monitored with aPTT and persists for 1–3 hours after IV administration. [A]']
  },

  /* ===================== Fibrinolytics / thrombolytics ===================== */
  {
    id: 'thrombolytic',
    label: 'Fibrinolytics / thrombolytics',
    brand: 'Alteplase, tenecteplase, streptokinase, urokinase',
    group: 'Thrombolytic',
    renal: 'no',
    gate: 'Document normalization of coagulation tests, including fibrinogen.',
    doses: [{ id: 'std', label: 'any regime', hint: '' }],
    deep: {
      std: {
        A: [{ when: {}, r: T.h(48, { grade: 'IA', gate: true, text: 'In patients who have received fibrinolytic or thrombolytic therapy, ASRA recommends avoiding needle placement for at least 48 hours and suggests documenting normalization of coagulation tests, including fibrinogen. Original thrombolytic guidelines suggest avoiding these drugs for 10 days after puncture of not-compressible vessels (grade IA).' }) }],
        E: []
      }
    },
    resume: {
      std: { A: { text: 'In patients who received a neuraxial block close to fibrinolytic therapy, perform frequent neurological monitoring (e.g. every 2 hours) for at least 48 hours after the last dose. If the block is associated with a continuous epidural infusion, limit the infusion to drugs that minimize sensory and motor block.', grade: 'IC' } }
    },
    catheter: {
      std: 'There is no definitive recommendation for catheter removal in a patient who unexpectedly receives fibrinolytics during an epidural infusion. Measuring fibrinogen (one of the last factors to recover) is suggested to assess residual effect and removal timing. Perform frequent neurological monitoring for at least 48 hours after removal. [A, IIC]'
    },
    extra: ['Fibrinogen and plasminogen are maximally depressed at 5 hours and remain significantly depressed 27 hours after therapy. [A]']
  }
];

/* ------------------------------------------------------------
   BLOCCHI — categorizzazione ESAIC Tab. 2
   ------------------------------------------------------------ */
const BLOCKS = {
  deep: {
    id: 'deep',
    label: 'Neuraxial or deep peripheral nerve block',
    sub: 'High bleeding risk',
    examples: 'Spinal · epidural · thoracic and lumbar paravertebral · lumbar plexus · psoas compartment · infraclavicular · deep cervical plexus · stellate ganglion · proximal sciatic · lumbar sympathetic · sacral · quadratus lumborum · transversalis fascia · PENG',
    note: 'ASRA: for deep plexus or deep peripheral nerve blocks, the same rules as for neuraxial blocks are recommended (grade IC).'
  },
  superficial: {
    id: 'superficial',
    label: 'Superficial peripheral nerve block',
    sub: 'Low bleeding risk — compressible site',
    examples: 'Interscalene · supraclavicular · axillary · suprascapular · femoral · femoral triangle · adductor canal · sciatic (subgluteal, popliteal) · fascia iliaca · ESP · serratus · intercostal · TAP · rectus sheath · ilioinguinal · iliohypogastric · pudendal · peribulbar · sub-Tenon · superficial cervical plexus',
    note: 'ESAIC: superficial blocks may be performed in patients receiving anticoagulants or antiplatelet agents (R37, 1C); drug-free intervals do not apply. ASRA is less explicit: for plexus or peripheral nerve techniques other than deep blocks, decisions should be based on site compressibility, vascularity, and the consequences of potential bleeding (grade IIC).'
  }
};

const SUPERFICIAL_ESAIC = {
  zero: 'No drug-free interval is required. Give the next dose at its normally scheduled time. No routine laboratory testing is required (consider a specific assay if accumulation is suspected, e.g. renal impairment). [E, Table 4]',
  range: 'No drug-free interval is required, provided the value is within or below the patient\'s individual therapeutic range. Therapeutic ranges for DOACs have not yet been defined. [E, Table 4]'
};

/* Categoria ESAIC per i blocchi superficiali (Tab. 4) */
const SUPERFICIAL_CLASS = {
  apixaban: 'zero',
  rivaroxaban: 'zero',
  edoxaban: 'zero',
  dabigatran: 'zero',
  warfarin: 'range',
  'lmwh-low': 'zero',
  'lmwh-high': 'range',
  'ufh-iv': 'range',
  'ufh-sc-low': 'zero',
  'ufh-sc-high': 'range',
  fondaparinux: 'zero',
  aspirin: 'zero',
  clopidogrel: 'range',
  prasugrel: 'range',
  ticagrelor: 'range',
  cangrelor: 'range',
  cilostazol: 'range',
  gp2b3a: 'range',
  'dti-parenteral': 'range',
  thrombolytic: 'range'
};

/* Esposto come oggetto globale: funziona da file://, da GitHub Pages e in Node.
   I moduli ES non si caricano da file:// (CORS, origin null). */

/* ============================================================
   EMBRICAZIONE / BRIDGING
   Fonti: ASRA Tab. 3 (stratificazione del rischio tromboembolico,
   adattata da Douketis) + testo ASRA sulla gestione periprocedurale
   del warfarin; ESAIC Raccomandazione 1 (Delphi: Consensus 9/12).
   ============================================================ */

const BRIDGE = {
  scope: 'Bridging applies to vitamin K antagonists. Neither guideline addresses preoperative bridging of DOACs: their short half-lives generally make interruption sufficient. A separate source is required for that approach.',

  /* soglie che definiscono le fasce — ASRA Tab. 3 */
  levels: {
    high:     { label: 'High',     def: '>10%/year risk of arterial thromboembolism, or >10%/month risk of VTE' },
    moderate: { label: 'Moderate', def: '4–10%/year risk of arterial thromboembolism, or 4–10%/month risk of VTE' },
    low:      { label: 'Low',    def: '<4%/year risk of arterial thromboembolism, or <2%/month risk of VTE' }
  },

  strokeRF: 'AF · previous stroke/TIA (including stroke/TIA during a previous interruption of anticoagulation) · previous valve thrombosis · rheumatic heart disease · hypertension · diabetes · heart failure · age ≥75 years.',
  cancerHigh: 'Pancreas · myeloproliferative disorders · primary brain tumour · stomach · oesophagus.',

  indications: {
    valve: {
      label: 'Mechanical heart valve',
      fields: [
        { id: 'vtype', type: 'select', label: 'Valve type and position', options: [
          ['avr', 'Bileaflet aortic valve'],
          ['mvr', 'Mechanical mitral valve'],
          ['cage', 'Caged-ball or tilting-disc valve (aortic or mitral)']
        ]},
        { id: 'vrf', type: 'check', label: 'Major stroke risk factors', hintKey: 'strokeRF' },
        { id: 'vstroke', type: 'check', label: 'Stroke or TIA within the last 3 months' }
      ]
    },
    af: {
      label: 'Atrial fibrillation',
      fields: [
        { id: 'chads', type: 'score', label: 'CHA₂DS₂-VASc',
          hint: 'Calculated automatically from age and sex in Patient details plus the risk factors below. The score feeds the existing ASRA Table 3 risk screen; it does not independently decide whether to bridge. ASRA Table 3 equivalences: CHA₂DS₂-VASc ≥7 ≈ CHADS₂ 5–6 (high) · 5–6 ≈ CHADS₂ 3–4 (moderate) · 1–4 ≈ CHADS₂ 0–2 (low).' },
        { id: 'af_hf', type: 'check', label: 'Congestive heart failure or left ventricular dysfunction (1 point)' },
        { id: 'af_htn', type: 'check', label: 'Hypertension (1 point)' },
        { id: 'af_dm', type: 'check', label: 'Diabetes mellitus (1 point)' },
        { id: 'aprior', type: 'check', label: 'Previous stroke, TIA or systemic thromboembolism (2 points)' },
        { id: 'af_vascular', type: 'check', label: 'Vascular disease: prior myocardial infarction, peripheral arterial disease or aortic plaque (1 point)' },
        { id: 'astroke', type: 'check', label: 'Stroke or TIA within the last 3 months (high-risk feature; included in the 2-point stroke history)' },
        { id: 'arheum', type: 'check', label: 'Rheumatic valvular heart disease (high-risk feature; not part of CHA₂DS₂-VASc)' }
      ]
    },
    vte: {
      label: 'Venous thromboembolism',
      fields: [
        { id: 'when', type: 'select', label: 'Time since thromboembolic event', options: [
          ['m1', 'Less than 1 month'],
          ['m3', '1–3 months'],
          ['m12', '3–12 months'],
          ['old', 'More than 12 months']
        ]},
        { id: 'recur', type: 'check', label: 'Recurrent VTE' },
        { id: 'thromb', type: 'select', label: 'Thrombophilia', options: [
          ['no', 'Absent'],
          ['mild', 'Non-severe (heterozygous factor V Leiden or prothrombin G20210A)'],
          ['severe', 'Severe (protein C, protein S or antithrombin deficiency; homozygous factor V Leiden or prothrombin G20210A; double heterozygosity; multiple thrombophilias)']
        ]},
        { id: 'apl', type: 'check', label: 'Antiphospholipid antibodies' },
        { id: 'cancer', type: 'select', label: 'Cancer', options: [
          ['no', 'Absent'],
          ['recent', 'Active cancer or recent history of cancer'],
          ['high', 'Active cancer with high VTE risk']
        ], hintKey: 'cancerHigh' }
      ]
    }
  },

  /* protocollo pre-operatorio, alto rischio — testo ASRA */
  protocol: {
    steps: [
      { key: 'stop',  t: 'Last warfarin dose', d: 'Select the procedure date first, then withhold warfarin 5 days beforehand.' },
      { key: 'start', t: 'Start LMWH', d: 'Start enoxaparin 1 mg/kg twice daily when the INR falls below the lower limit of the target range. This is not a fixed calendar day; it is an INR-guided event.' },
      { key: 'last',  t: 'Last LMWH dose', d: 'On the morning of the day before the procedure.' },
      { key: 'block', t: 'Block', d: 'INR measured and normalized according to the local laboratory. The high-dose LMWH interval also applies: at least 24 hours (ASRA, IC).' }
    ],
    prereq: 'Before using LMWH, verify CrCl ≥ 30 mL/min and platelets ≥ 100 × 10⁹/L. In severe renal impairment, use IV UFH as an alternative.',
    dose: 'Enoxaparin 1 mg/kg twice daily.',
    noBridge: 'In patients at low-to-moderate thromboembolic risk, heparin bridging is not indicated before or after the procedure. Withhold warfarin 5 days before and restart after the procedure; appropriate thromboprophylaxis is indicated during the interval.',
    accp: 'ACCP guidelines recommend against heparin bridging in patients at low-to-moderate thromboembolic risk. Bridging may be used in high-risk patients, defined as an arterial thromboembolism risk > 10%/year or a VTE risk > 10%/month.'
  },

  /* regole indicazione-specifiche sul bridging — testo ASRA */
  perIndication: {
    valve: {
      avoid: 'For procedures with the highest bleeding risk, thromboembolic risk is sufficiently low to avoid bridging in patients with a bileaflet mechanical aortic valve and no other risk factors.',
      reasonable: 'In patients with a mechanical aortic valve plus thromboembolic risk factors, an older-generation mechanical aortic valve, or a mechanical mitral valve, LMWH bridging is reasonable when warfarin has been withheld and the INR is subtherapeutic.'
    },
    vte: {
      consider: 'In patients taking warfarin for VTE, LMWH bridging may be considered if the thrombotic event occurred within 3 months of the planned procedures, active cancer is present, or severe thrombophilia is documented.'
    }
  },

  /* fase post-operatoria */
  post: {
    asra: {
      restart: 'Outside the circumstances listed above, simply withhold warfarin 5 days before the procedure and restart it afterwards. Appropriate DVT thromboprophylaxis is indicated during the peri-procedural interval before therapeutic warfarin is resumed.',
      catheter: 'Neuraxial injections and epidural catheter removal appear safe when performed within 24 hours of starting warfarin. Parvizi et al. observed no spinal haematomas in more than 12,000 patients whose catheters were removed within 24–48 hours of starting therapy. No spinal haematoma occurred after removal 12–14 hours after warfarin, even with INR 1.5–1.9. Catheters should be removed with INR <1.5.',
      grade: 'IIC / IA'
    },
    esaic: {
      text: 'After neuraxial procedures, the next VKA dose should follow postoperative thromboprophylaxis or therapeutic anticoagulation guidelines (1C). If a neuraxial catheter is in place, the next VKA dose should be given only after its removal (1C). Low-dose LMWH may be used while the catheter remains in place (2C).',
      grade: '1C / 2C',
      rec: 'Recommendation 1 — Delphi: Consensus 9/12'
    },
    divergence: 'ASRA considers catheter removal within 24 hours of starting warfarin safe, supported by data from more than 12,000 patients. ESAIC recommends the opposite: no VKA dose while the catheter remains in place (1C). This is an operational contradiction, not a nuance: either warfarin is restarted with the catheter in place or it is not.',
    lmwhResume: 'Restart high-dose LMWH: 24 hours after surgery that is not at high bleeding risk, and 48–72 hours after high-bleeding-risk surgery. Remove the catheter 4 hours before the first postoperative dose, and give that dose at least 24 hours after needle placement or catheter insertion — use whichever interval is longer. [ASRA, IC]',
    gap: 'Neither source specifies the duration of LMWH–VKA overlap until the therapeutic INR is reached. The classic rule (overlap ≥ 5 days and INR ≥ 2 for 2 consecutive days) comes from ACCP, not these documents, and is not encoded here.'
  }
};


/* ---- Ponte antiaggregante — ESAIC R17, R20, R21 + farmacologia ASRA ---- */
BRIDGE.dapt = {
  scenario: 'ESAIC R20 scenario: a neuraxial or deep nerve catheter is already in place, and the patient urgently requires dual antiplatelet therapy (DAPT), typically for acute coronary syndrome or a postoperative stent. The catheter cannot be removed while the patient is on DAPT, and DAPT cannot be delayed.',
  interdisc: 'If urgent administration of combined antithrombotic agents is required while a neuraxial catheter is already in place, multidisciplinary management is suggested, together with drug laboratory assays and neurological monitoring after neuraxial procedures. [E, R20, 2C]',
  strategy: 'With combined antiplatelet and anticoagulant treatment, the neuraxial catheter may be removed after reducing the anticoagulant dose or replacing the antiplatelet agent with a short-acting antiplatelet agent (e.g. tirofiban, eptifibatide or cangrelor). [E, R20, 2C]',
  aspirin: 'Maintain or reduce aspirin to a low dose (e.g. 100 mg) and replace the second antiplatelet agent with the short-acting agent tirofiban or cangrelor as a bridge.',
  loading: 'After aspirin and clopidogrel loading doses, the neuraxial catheter may be removed immediately, before clopidogrel reaches its full effect. [E, R20, 2C]',
  next: 'With a neuraxial catheter in place, the next dose of a P2Y12 inhibitor should be administered only after catheter removal. [E, R17, 2C]',
  nextDose: 'After neuraxial procedures, the next P2Y12 inhibitor dose may be given without delay (clopidogrel 75 mg), after a minimum of 24 hours (prasugrel, ticagrelor), or after a minimum of 2 days (clopidogrel 300 mg). [E, R17, 2C]',

  agents: {
    tirofiban:  { label: 'Tirofiban',  stop: 8, src: 'E', text: 'Tirofiban may be discontinued 8 hours before catheter removal. [E, R20]',
                  cross: 'ASRA does not specify a bridging interval, but places normalization of platelet aggregation after eptifibatide or tirofiban at 4–8 hours. ESAIC\'s 8 hours matches the upper end of this range; the two sources agree.' },
    cangrelor:  { label: 'Cangrelor',  stop: 3, src: 'E', text: 'Cangrelor may be discontinued 3 hours before catheter removal. [E, R20]',
                  cross: 'ASRA independently arrives at 3 hours for cangrelor before needle placement, based on its elimination half-life (3–6 minutes; platelet recovery 80% at 60 minutes and 90% at 90 minutes). The two sources agree.' }
  },

  anticoag: {
    none: { label: 'None', stop: null },
    ufh:  { label: 'Low-dose UFH', stop: 4,  text: 'Low-dose UFH: withhold for 4 hours before catheter removal. [E]' },
    lmwh: { label: 'Low-dose LMWH', stop: 12, text: 'Low-dose LMWH: withhold for 12 hours before catheter removal. [E]' }
  },

  /* interazione recettoriale cangrelor / P2Y12 orali — testo ASRA */
  cangrelorInteraction: {
    blocked: 'Clopidogrel and prasugrel <b>do not work</b> during cangrelor infusion: their active metabolites cannot bind to the receptor while it is occupied by cangrelor. They should therefore be administered <b>immediately after</b> cangrelor is discontinued. [A]',
    ok: 'Ticagrelor has a binding site distinct from that of cangrelor: it may be administered <b>during</b> the infusion or immediately afterwards. [A]',
    restart: 'The first postoperative dose of cangrelor should be administered 8 hours after removal of the neuraxial or deep plexus catheter. [A, IIC]'
  },

  p2y12: {
    clopidogrel: { label: 'Clopidogrel', blockedByCangrelor: true },
    prasugrel:   { label: 'Prasugrel',   blockedByCangrelor: true },
    ticagrelor:  { label: 'Ticagrelor',  blockedByCangrelor: false }
  },

  monitor: 'Platelet and plasma function measurements should be considered before neuraxial, deep or superficial procedures. Specific platelet-function tests within the local laboratory\'s normal range may be considered as a target before neuraxial or deep nerve procedures. [E, R30, 2C]',
  gap: 'The antiplatelet bridging recommendations are all grade 2C — the weakest level. No studies compare bridging with the alternatives (leaving the catheter in place during DAPT or removing it during DAPT). ESAIC proposes this as a reasonable approach to a scenario in which every option carries risk, not as an established practice.'
};

globalThis.INTERVALLO_RULES = { META, DRUGS, BLOCKS, SUPERFICIAL_CLASS, SUPERFICIAL_ESAIC, BRIDGE };
