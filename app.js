(function () {
'use strict';

var R = globalThis.INTERVALLO_RULES;
if (!R) { console.error('rules.js not caricato: controlla l\'ordine dei tag <script> in index.html'); return; }
var META = R.META, DRUGS = R.DRUGS, BLOCKS = R.BLOCKS,
    SUPERFICIAL_CLASS = R.SUPERFICIAL_CLASS, SUPERFICIAL_ESAIC = R.SUPERFICIAL_ESAIC,
    BRIDGE = R.BRIDGE;

const $ = s => document.querySelector(s);
const el = t => document.createElement(t);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const state = { view: 'interval', block: 'deep', drug: DRUGS[0].id, dose: null, tick: null,
                ind: 'valve', iv: {},
                bmode: 'vka', p2y: 'clopidogrel', agent: 'tirofiban', ac: 'none', load: false };

/* ============================================================
   1. function renal — Cockcroft-Gault
   ============================================================ */
function ibwDevine(sex, hCm) {
  const over = Math.max(0, hCm / 2.54 - 60);
  return (sex === 'F' ? 45.5 : 50) + 2.3 * over;
}

/* ============================================================
   CHA2DS2-VASc — atrial fibrillation risk score
   Age and sex are read from the Patient details section.
   The calculator is kept separate from the ASRA bridging
   risk-category mapping below.
   ============================================================ */
function computeCHA2DS2VASc(age, sex, factors) {
  if (age === null || age === undefined || age === '' || !Number.isFinite(Number(age)) ||
      (sex !== 'M' && sex !== 'F')) return null;

  var agePoints = Number(age) >= 75 ? 2 : Number(age) >= 65 ? 1 : 0;
  var priorStroke = !!(factors.aprior || factors.astroke);
  var components = [
    { key: 'age', label: Number(age) >= 75 ? 'Age ≥75 years' : Number(age) >= 65 ? 'Age 65–74 years' : 'Age <65 years', points: agePoints, active: agePoints > 0 },
    { key: 'hf', label: 'Heart failure / left ventricular dysfunction', points: factors.af_hf ? 1 : 0, active: !!factors.af_hf },
    { key: 'htn', label: 'Hypertension', points: factors.af_htn ? 1 : 0, active: !!factors.af_htn },
    { key: 'dm', label: 'Diabetes mellitus', points: factors.af_dm ? 1 : 0, active: !!factors.af_dm },
    { key: 'stroke', label: 'Previous stroke, TIA or systemic thromboembolism', points: priorStroke ? 2 : 0, active: priorStroke },
    { key: 'vascular', label: 'Vascular disease', points: factors.af_vascular ? 1 : 0, active: !!factors.af_vascular },
    { key: 'sex', label: sex === 'F' ? 'Female sex category' : 'Male sex category', points: sex === 'F' ? 1 : 0, active: sex === 'F' }
  ];
  return {
    score: components.reduce(function (sum, item) { return sum + item.points; }, 0),
    components: components,
    agePoints: agePoints,
    sexPoints: sex === 'F' ? 1 : 0
  };
}

function renderAfScore(result) {
  var box = $('#afScoreSummary');
  if (!box) return;
  if (!result) {
    box.innerHTML = '<div class="af-score-empty"><b>Score not yet available</b><span>Enter the patient\'s age and select sex in Patient details below. The score will update automatically.</span></div>';
    return;
  }
  var active = result.components.filter(function (item) { return item.active; });
  var breakdown = active.length
    ? active.map(function (item) {
        return '<span class="af-score-chip">' + esc(item.label) + ' <b>+' + item.points + '</b></span>';
      }).join('')
    : '<span class="af-score-none">No additional points selected.</span>';
  box.innerHTML =
    '<div class="af-score-top"><div><span class="af-score-kicker">Calculated CHA₂DS₂-VASc</span><strong>' + result.score + '</strong><small>/ 9 points</small></div>' +
    '<span class="af-score-auto">AUTO-CALCULATED</span></div>' +
    '<div class="af-score-breakdown">' + breakdown + '</div>';
}

function computeCrCl({ age, sex, weight, height, cr, unit }) {
  if (!age || !sex || !weight || !cr) return null;
  const scr = unit === 'umol' ? cr / 88.4 : cr;
  if (scr <= 0) return null;

  let w = weight, basis = 'actual body weight', adjusted = false, bmi = null;
  if (height) {
    bmi = weight / Math.pow(height / 100, 2);
    const ibw = ibwDevine(sex, height);
    if (bmi >= 30 && weight > ibw) {
      w = ibw + 0.4 * (weight - ibw);
      adjusted = true;
      basis = 'adjusted body weight ' + w.toFixed(1) + ' kg — Devine IBW ' + ibw.toFixed(1) + ' kg + 0.4 × excess weight · BMI ' + bmi.toFixed(1);
    } else if (weight < ibw) {
      basis = 'actual body weight — below IBW (' + ibw.toFixed(1) + ' kg) · BMI ' + bmi.toFixed(1);
    } else {
      basis = 'actual body weight · BMI ' + bmi.toFixed(1);
    }
  }
  const crcl = ((140 - age) * w * (sex === 'F' ? 0.85 : 1)) / (72 * scr);
  return { crcl: Math.round(crcl * 10) / 10, basis, adjusted, bmi, noHeight: !height };
}

/* ============================================================
   2. assessment of the regole
   ============================================================ */
function matches(when, ctx) {
  if (when.crclMin !== undefined && !(ctx.crcl >= when.crclMin)) return false;
  if (when.crclMax !== undefined && !(ctx.crcl < when.crclMax)) return false;
  if (when.ageMin !== undefined && !(ctx.age >= when.ageMin)) return false;
  return true;
}

/* {r} | {missing:[…]} | {absent:true} — mai a fallthrough silenzioso */
function evaluate(list, ctx) {
  if (!list || !list.length) return { absent: true };
  let needCrcl = false, needAge = false;
  for (const row of list) {
    if (row.when.crclMin !== undefined || row.when.crclMax !== undefined) needCrcl = true;
    if (row.when.ageMin !== undefined) needAge = true;
  }
  const missing = [];
  if (needCrcl && (ctx.crcl === null || ctx.crcl === undefined)) missing.push('creatinine clearance');
  if (needAge && (ctx.age === null || ctx.age === undefined)) missing.push('age');
  if (missing.length) return { missing };

  for (const row of list) if (matches(row.when, ctx)) return { r: row.r };
  return { missing: ['a value that cannot be determined'] };
}

function hoursOf(r) {
  if (!r) return null;
  if (r.type === 'hours') return r.value;
  if (r.type === 'days') return r.value * 24;
  if (r.type === 'range') return r.unit === 'd' ? r.max * 24 : r.max;
  if (r.type === 'zero') return 0;
  return null;
}
function hoursMinOf(r) {
  if (r && r.type === 'range') return r.unit === 'd' ? r.min * 24 : r.min;
  return null;
}

/* ============================================================
   3. Formattazione
   ============================================================ */
function fmtDur(h) {
  if (h <= 0) return '0';
  const t = Math.round(h * 60);
  const d = Math.floor(t / 1440), hh = Math.floor((t % 1440) / 60), mm = t % 60;
  if (d > 0) return d + ' d ' + hh + ' h';
  if (hh > 0) return hh + ' h ' + String(mm).padStart(2, '0') + ' min';
  return mm + ' min';
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function fmtWhen(d) {
  const p = n => String(n).padStart(2, '0');
  return DAYS[d.getDay()] + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' · ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function label(r) {
  if (!r) return '—';
  switch (r.type) {
    case 'hours': return r.value + ' h';
    case 'days': return r.value + ' ' + (r.value === 1 ? 'day' : 'days');
    case 'range': return r.unit === 'd' ? r.min + '–' + r.max + ' days' : r.min + '–' + r.max + ' h';
    case 'zero': return 'no interval';
    case 'lab': return 'laboratory value';
    case 'against': return 'block not recommended';
  }
  return '—';
}

/* ============================================================
   4. Controlli
   ============================================================ */
const drug = () => DRUGS.find(d => d.id === state.drug);

function buildBlocks() {
  const box = $('#segBlock');
  Object.values(BLOCKS).forEach((b, i) => {
    const d = el('div');
    d.innerHTML = '<input type="radio" name="blk" id="blk-' + b.id + '" value="' + b.id + '" ' + (i === 0 ? 'checked' : '') + '>' +
      '<label for="blk-' + b.id + '">' + b.label + '<span class="s">' + b.sub + '</span></label>';
    box.appendChild(d);
  });
  box.addEventListener('change', e => { state.block = e.target.value; render(); });
}

function buildDrugs() {
  const sel = $('#drug');
  const groups = {};
  DRUGS.forEach(d => { (groups[d.group] ||= []).push(d); });
  Object.entries(groups).forEach(([g, list]) => {
    const og = el('optgroup'); og.label = g;
    list.forEach(d => {
      const o = el('option'); o.value = d.id;
      o.textContent = (d.brand && d.brand.split(',').length === 1) ? d.label + ' — ' + d.brand : d.label;
      og.appendChild(o);
    });
    sel.appendChild(og);
  });
  sel.value = state.drug;
  sel.addEventListener('change', () => { state.drug = sel.value; state.dose = null; buildDoses(); render(); });
}

function buildDoses() {
  const d = drug(), box = $('#segDose');
  box.innerHTML = '';
  const usable = d.doses.filter(x => !x.unavailable);
  if (!state.dose || !d.doses.some(x => x.id === state.dose)) state.dose = (usable[0] || d.doses[0]).id;
  d.doses.forEach(dose => {
    const dv = el('div');
    dv.innerHTML = '<input type="radio" name="dose" id="dz-' + dose.id + '" value="' + dose.id + '" ' +
      (dose.unavailable ? 'disabled' : '') + ' ' + (state.dose === dose.id ? 'checked' : '') + '>' +
      '<label for="dz-' + dose.id + '">' + esc(dose.label) + '</label>';
    box.appendChild(dv);
  });
  box.onchange = e => { state.dose = e.target.value; render(); };
}

/* ============================================================
   5. Render
   ============================================================ */
function readPatient() {
  const num = id => { const v = $(id).value; return v === '' ? null : parseFloat(v); };
  const sexEl = document.querySelector('input[name=sex]:checked');
  return {
    age: num('#age'),
    sex: sexEl ? sexEl.value : null,
    weight: num('#weight'), height: num('#height'),
    cr: num('#cr'), unit: $('#crUnit').value
  };
}

function renderCrCl(pt, wanted) {
  const box = $('#crclBox');
  const res = computeCrCl(pt);
  if (!res) {
    if (!wanted) { box.hidden = true; return null; }
    const miss = [];
    if (!pt.age) miss.push('age');
    if (!pt.sex) miss.push('sex');
    if (!pt.weight) miss.push('weight');
    if (!pt.cr) miss.push('serum creatinine');
    box.hidden = false;
    box.innerHTML = '<b>Creatinine clearance cannot be calculated.</b><div class="m">Cockcroft–Gault requires: ' + miss.join(', ') + '.</div>';
    return null;
  }
  box.hidden = false;
  const notes = ['Cockcroft-Gault · ' + res.basis];
  if (res.adjusted) notes.push('The adjusted-weight method in obesity is an app-specific choice and is not specified by the guidelines. Without this adjustment, CrCl may be overestimated and the interval may be too short.');
  if (res.noHeight) notes.push('Height not entered: actual body weight is used. In obesity, CrCl may be overestimated.');
  box.innerHTML = '<span class="v">' + res.crcl.toFixed(0) + ' <small>mL/min</small></span>' +
    '<div class="m">' + notes.map(esc).join('<br>') + '</div>';
  return res.crcl;
}

function stateOf(r, lastDose, now) {
  if (r.type === 'against') return { k: 'stop' };
  if (r.type === 'lab') return { k: 'lab' };
  if (r.type === 'zero') return { k: 'zero' };
  const need = hoursOf(r);
  if (need === null) return { k: 'none' };
  if (!lastDose || isNaN(lastDose.getTime())) return { k: 'nodate', need };
  const target = new Date(lastDose.getTime() + need * 3600e3);
  const elapsed = (now - lastDose) / 3600e3;
  return { k: (need - elapsed) <= 0 ? (r.gate ? 'gate' : 'clear') : 'wait', need, elapsed, remain: need - elapsed, target };
}

function srcCard(name, ev, key) {
  const s = META.sources[key];
  const cite = '<div class="cite">' + esc(s.full) + ' · doi:' + esc(s.doi) + '</div>';
  if (ev.absent) return '<div class="src"><div class="src-head"><span class="src-name">' + esc(name) + '</span>' +
    '<span class="src-val">not addressed</span></div><div class="src-body">' +
    '<p style="font-family:var(--sans);font-size:13px;color:var(--ink-3)">This drug was not included in this guideline\'s systematic review.</p>' + cite + '</div></div>';
  if (ev.missing) return '<div class="src"><div class="src-head"><span class="src-name">' + esc(name) + '</span>' +
    '<span class="src-val">missing data</span></div><div class="src-body">' +
    '<p style="font-family:var(--sans);font-size:13px;color:var(--ink-3)">The interval depends on: ' + esc(ev.missing.join(', ')) + '. Without this information, no interval is calculated.</p>' + cite + '</div></div>';
  const r = ev.r;
  return '<div class="src"><div class="src-head"><span class="src-name">' + esc(name) + '</span>' +
    '<span class="src-val">' + esc(label(r)) + '</span></div><div class="src-body">' +
    '<p>' + esc(r.text) + (r.grade ? '<span class="grade">' + esc(r.grade) + '</span>' : '') + '</p>' + cite + '</div></div>';
}

function renderInterval() {
  const d = drug();
  $('#blockEx').textContent = BLOCKS[state.block].examples;
  $('#drugGroup').textContent = d.group + (d.brand ? ' · ' + d.brand : '');
  const doseObj0 = d.doses.find(x => x.id === state.dose);
  $('#doseHint').textContent = doseObj0 ? doseObj0.hint : '';

  const out = $('#out');
  out.innerHTML = '';

  /* ---------- blocco superficiale ---------- */
  if (state.block === 'superficial') {
    $('#panelPt').hidden = true;
    const cls = SUPERFICIAL_CLASS[d.id] || 'range';
    out.innerHTML =
      '<div class="verdict is-clear"><div class="v-head">' +
        '<div class="v-state">No interval required</div>' +
        '<div class="v-num">0<u>h</u></div>' +
        '<div class="v-line">For a <b>superficial peripheral nerve block</b>, ESAIC does not apply drug-free intervals, regardless of the drug or dose. The determining factor is <b>site compressibility</b>, not elapsed time.</div>' +
      '</div>' +
      '<div class="v-gate"><b>Check the block classification first.</b> Distance from the skin is not the criterion: the same technique may be deep or superficial depending on the approach, anatomy and BMI. If uncertain, apply the rules for a deep block.</div></div>' +
      '<div class="guide">' +
        '<div class="src"><div class="src-head"><span class="src-name">ESAIC/ESRA · 2022, Tab. 4</span>' +
        '<span class="src-val">' + (cls === 'zero' ? '0 h' : 'range therapeutic') + '</span></div>' +
        '<div class="src-body"><p>' + esc(SUPERFICIAL_ESAIC[cls]) + '<span class="grade">1C / 2C</span></p>' +
        '<div class="cite">' + esc(META.sources.E.full) + ' · doi:' + esc(META.sources.E.doi) + '</div></div></div>' +
        '<div class="src"><div class="src-head"><span class="src-name">ASRA PM · 5th ed. 2025</span>' +
        '<span class="src-val">case by case</span></div>' +
        '<div class="src-body"><p>For plexus or peripheral nerve techniques other than deep blocks, ASRA suggests basing the decision to perform the block and manage or remove a catheter on site compressibility, vascularity and the consequences of potential bleeding. not fissa intervals.<span class="grade">IIC</span></p>' +
        '<div class="cite">' + esc(META.sources.A.full) + ' · doi:' + esc(META.sources.A.doi) + '</div></div></div>' +
      '</div>' +
      '<div class="panel"><h2>Da tenere present</h2><ul class="note-list">' +
        '<li>' + esc(BLOCKS.superficial.note) + '</li>' +
        '<li>Ultrasound guidance reduces vascular punctures and is recommended in patients receiving anticoagulant or antiplatelet therapy, but it <b>does not change</b> drug-free intervals (ESAIC R35, 1C).</li>' +
        '<li>In a consecutive series of 498 ultrasound-guided PECS blocks, 8 haematomas were observed, 5 in patients receiving antiplatelet or anticoagulant therapy: ultrasound-guided fascial plane blocks are not risk-free (ESAIC).</li>' +
        '<li>High-risk deep blocks (lumbar plexus, parasacral sciatic, infraclavicular) are contraindicated with P2Y12 inhibitors and should be performed with high-dose aspirin only if the risk–benefit assessment remains favourable (ESAIC).</li>' +
      '</ul></div>';
    stopTick();
    return;
  }

  /* ---------- blocco neurassiale / profondo ---------- */
  $('#panelPt').hidden = false;
  const dose = state.dose;
  const doseObj = d.doses.find(x => x.id === dose);
  const listA = d.deep && d.deep[dose] ? d.deep[dose].A : null;
  const listE = d.deep && d.deep[dose] ? d.deep[dose].E : null;

  const wantsRenal = [listA, listE].some(l => (l || []).some(r => r.when.crclMin !== undefined || r.when.crclMax !== undefined));
  const pt = readPatient();
  const crcl = renderCrCl(pt, wantsRenal);
  $('#panelPt').querySelector('h2').textContent = wantsRenal
    ? 'Patient — renal function changes the interval'
    : 'Patient — renal function does not change this drug\'s interval';

  if (doseObj && doseObj.unavailable) {
    out.innerHTML = '<div class="empty">' + esc(doseObj.unavailable) + '</div>';
    stopTick(); return;
  }

  const ctx = { crcl, age: pt.age };
  const evA = evaluate(listA, ctx);
  const evE = evaluate(listE, ctx);

  const lastVal = $('#last').value;
  const lastDose = lastVal ? new Date(lastVal) : null;
  const now = new Date();

  let head = '', bar = '', gate = '', flag = '', cls = 'is-lab';

  if (evA.missing) {
    head = '<div class="v-state">Missing information</div>' +
      '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">Cannot calculate</div>' +
      '<div class="v-line">For ' + esc(d.label) + ' the interval depends on: <b>' + esc(evA.missing.join(', ')) + '</b>. It is safer to stop than to provide a number based on an assumption.</div>';
  } else if (evA.absent) {
    head = '<div class="v-state">Not addressed by ASRA</div>' +
      '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">—</div>' +
      '<div class="v-line">See the ESAIC/ESRA position below.</div>';
  } else {
    const rA = evA.r;
    const st = stateOf(rA, lastDose, now);
    cls = { stop: 'is-stop', lab: 'is-lab', gate: 'is-lab', wait: 'is-wait', clear: 'is-clear', zero: 'is-clear', nodate: 'is-lab', none: 'is-lab' }[st.k];

    if (st.k === 'stop') {
      head = '<div class="v-state">Block not recommended</div>' +
        '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">Do not perform</div>' +
        '<div class="v-line">' + esc(rA.text) + '</div>';
      if (rA.escape) gate = '<div class="v-gate"><b>Only possible exception.</b> ' + esc(d.assay || 'Document the absence of residual anticoagulant activity using the appropriate assay.') + '</div>';
    } else if (st.k === 'lab') {
      head = '<div class="v-state">A laboratory value is required, not a waiting period</div>' +
        '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">Assay</div>' +
        '<div class="v-line">' + esc(rA.text) + '</div>';
      gate = '<div class="v-gate"><b>Threshold.</b> ' + esc(d.assay || d.gate || '') + '</div>';
    } else if (st.k === 'zero') {
      head = '<div class="v-state">No interval required</div>' +
        '<div class="v-num">0<u>h</u></div>' +
        '<div class="v-line">' + esc(rA.text) + '</div>';
    } else if (st.k === 'nodate') {
      const L = label(rA);
      head = '<div class="v-state">Required interval</div>' +
        '<div class="v-num">' + esc(L.replace(/\s*(h|days?)$/, '')) + '<u>' + (L.indexOf('h') > -1 ? 'h' : 'days') + '</u></div>' +
        '<div class="v-line">Enter the time of the last dose to determine when the block may be performed.</div>';
    } else {
      const need = st.need;
      const pct = Math.max(0, Math.min(100, (st.elapsed / need) * 100));
      const minH = hoursMinOf(rA);
      const tick = minH ? Math.min(100, (minH / need) * 100) : null;

      if (st.k === 'wait') {
        head = '<div class="v-state">Wait</div>' +
          '<div class="v-num">' + esc(fmtDur(st.remain)) + '</div>' +
          '<div class="v-line">Block may be performed from <b class="mono">' + esc(fmtWhen(st.target)) + '</b>. Required interval <b>' + esc(label(rA)) + '</b>; elapsed <b>' + esc(fmtDur(st.elapsed)) + '</b>.</div>';
      } else if (st.k === 'gate') {
        head = '<div class="v-state">Time elapsed — laboratory value still required</div>' +
          '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">Test required</div>' +
          '<div class="v-line">Elapsed <b>' + esc(fmtDur(st.elapsed)) + '</b>: the interval of <b>' + esc(label(rA)) + '</b> has elapsed. Time alone is not sufficient.</div>';
        gate = '<div class="v-gate"><b>Condition to meet.</b> ' + esc(d.gate || '') + '</div>';
      } else {
        head = '<div class="v-state">Interval completed</div>' +
          '<div class="v-num">' + esc(fmtDur(st.elapsed)) + '</div>' +
          '<div class="v-line">Elapsed since the last administration. The required interval is <b>' + esc(label(rA)) + '</b>; reached <b class="mono">' + esc(fmtWhen(st.target)) + '</b>.</div>';
      }

      bar = '<div class="bar-zone"><div class="bar"><div class="fill" style="width:' + pct.toFixed(1) + '%"></div>' +
        (tick !== null && tick < 100 ? '<div style="position:absolute;top:0;bottom:0;left:' + tick.toFixed(1) + '%;width:2px;background:#fff"></div>' : '') +
        '</div><div class="bar-ends">' +
        '<div>Last dose<b>' + esc(fmtWhen(lastDose)) + '</b></div>' +
        '<div>Threshold<b>' + esc(fmtWhen(st.target)) + '</b></div></div>' +
        (tick !== null && tick < 100 ? '<p class="hint" style="margin-top:8px">The marker indicates the lower end of the range (' + esc(label(rA)) + '). The app calculates using the <b>upper</b> end of the range: this is the more conservative choice, consistent with ASRA\'s bleeding-avoidance approach.</p>' : '') +
        '</div>';
    }

    /* divergenza fra the fonti */
    const hA = hoursOf(rA), hE = evE.r ? hoursOf(evE.r) : null;
    if (rA.type === 'against' && evE.r && evE.r.type !== 'against') {
      flag = '<div class="v-flag"><b>The two guidelines differ, and the difference is clinically important.</b> ASRA advises against the block in this situation. ESAIC is less restrictive: ' +
        (evE.r.type === 'lab'
          ? 'allows the procedure if the appropriate assay is within the local laboratory\'s normal range (2C).'
          : 'indicates ' + esc(label(evE.r)) + '.') +
        ' The decision must be individualized and documented in the clinical record.</div>';
    } else if (evE.r && hA !== null && hE !== null && Math.abs(hA - hE) > 0.5) {
      const longer = hE > hA ? 'ESAIC/ESRA' : 'ASRA';
      const lh = Math.max(hA, hE);
      flag = '<div class="v-flag"><b>The two guidelines differ.</b> ASRA ' + esc(label(rA)) + ' · ESAIC/ESRA ' + esc(label(evE.r)) + '. ' + esc(longer) +
        ' is more conservative: using the longer interval, the required time becomes <b>' + esc(fmtDur(lh)) + '</b>' +
        (lastDose && !isNaN(lastDose.getTime()) ? ', that is, from <b class="mono">' + esc(fmtWhen(new Date(lastDose.getTime() + lh * 3600e3))) + '</b>' : '') + '.</div>';
    } else if (evE.r && evE.r.type === 'lab' && rA.type !== 'lab') {
      flag = '<div class="v-flag"><b>The two guidelines differ.</b> With this renal function, ESAIC does not specify a fixed interval; it requires the assay to return to the local laboratory\'s normal range. ASRA retains ' + esc(label(rA)) + '.</div>';
    } else if (evE.r && evE.r.type === 'against' && rA.type !== 'against') {
      flag = '<div class="v-flag"><b>The two guidelines differ.</b> ESAIC does not recommend the neuraxial procedure in this situation; ASRA specifies ' + esc(label(rA)) + '.</div>';
    } else if (evE.absent) {
      flag = '<div class="v-flag">ESAIC/ESRA did not include this drug in its systematic review; this information is based on ASRA only.</div>';
    }

    if (rA.ageInferred) {
      flag += '<div class="v-flag"><b>App-specific inference.</b> ASRA distinguishes “younger” and “older” patients without defining them numerically. This app uses <b>75 years</b> as its threshold; this is an app-specific choice, not a guideline statement. At age ' +
        (pt.age === null ? '—' : pt.age) + ' years, the patient is classified as <b>' + (pt.age >= 75 ? 'older' : 'younger') + '</b>. Verify against the original guideline.</div>';
    }
  }

  const resume = d.resume && d.resume[dose] ? d.resume[dose].A : null;
  const cath = d.catheter ? d.catheter[dose] : null;
  const extra = d.extra || [];

  out.innerHTML =
    '<div class="verdict ' + cls + '"><div class="v-head">' + head + '</div>' + bar + gate + flag + '</div>' +
    '<div class="guide">' + srcCard('ASRA PM · 5th ed. 2025', evA, 'A') + srcCard('ESAIC/ESRA · 2022', evE, 'E') + '</div>' +

    '<details class="more"><summary>After the block</summary><div class="more-body">' +
      (resume ? '<h3>Resumption of therapy</h3><p>' + esc(resume.text) + (resume.grade && resume.grade !== '—' ? ' <span class="grade">' + esc(resume.grade) + '</span>' : '') + '</p>' : '') +
      (cath ? '<h3>Catheter in situ</h3><p>' + esc(cath) + '</p>' : '') +
      '<h3>Sorveglianza</h3>' +
      '<p>After the procedure, monitor for any new or progressive neurological deficit: new or worsening back pain, lower-limb weakness or paraesthesia, bladder or bowel dysfunction, or a block duration or extent not explained by the local anaesthetic pharmacodynamics. Regular assessments by trained staff are recommended for at least 24 hours after the procedure, and longer in high-risk patients. A suspected deficit requires immediate specialist neurological assessment and imaging (MRI is the gold standard). If indicated, surgical decompression should be performed within 6 hours (ESAIC R40, 1C/2C).</p>' +
      '<p>In the Vandermeulen series, 13% of patients with spinal haematoma had no identifiable risk factor: guidelines do not eliminate the complication; they modify its probability.</p>' +
    '</div></details>' +

    (extra.length ? '<details class="more"><summary>Pharmacological notes</summary><div class="more-body"><ul class="note-list">' +
      extra.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div></details>' : '') +

    '<details class="more"><summary>How to read this app</summary><div class="more-body">' +
      '<h3>Primary source</h3>' +
      '<p>The countdown uses <b>ASRA PM 5th edition</b> as its primary source. Differences with ESAIC/ESRA are flagged, but the app does not choose between them for you.</p>' +
      '<h3>Guideline methodology</h3>' +
      '<p>Intervals are derived from pharmacokinetics: ASRA uses <b>2 × t½</b> for low doses (≈25% residual) and <b>5 × t½</b> for high doses (3–6% residual), using the half-life associated with renal impairment where applicable. ESAIC uses 2 × t½ for low doses and 4–5 × t½ for high doses. No recommendation exceeds evidence level II: randomized trials for such a rare complication are not available, and ESAIC grades <b>all</b> evidence certainty as GRADE C.</p>' +
      '<h3>Range</h3>' +
      '<p>When a guideline specifies a range (e.g. clopidogrel 5–7 days), the app calculates using the upper end and marks the lower end with a tick.</p>' +
      '<h3>Dose category</h3>' +
      '<p>“Low” and “high” replace “prophylactic” and “therapeutic” from the 5th edition: the same dose may be therapeutic in one patient and prophylactic in another. Renal impairment, low body weight, older age and P-gp inhibitors may make a nominally low dose function as a high dose.</p>' +
      '<h3>What this tool does not do</h3>' +
      '<p>This tool does not manage combined therapies, emergencies or paediatric patients. Bridging has a dedicated tab. It does not know the patient\'s thrombotic risk, which is the other half of the decision. In pregnancy, ASRA suggests applying the same recommendations as for non-pregnant patients (IIC), with possible exceptions in a parturient at high thrombotic risk who requires urgent intervention.</p>' +
    '</div></details>';

  startTick();
}


/* ============================================================
   8. Bridging — stratificazione del risk (ASRA Table 3)
   ============================================================ */
var RANK = { low: 1, moderate: 2, high: 3 };

function assessRisk(ind, v) {
  var hits = [], gap = null;
  var add = function (level, text) { hits.push({ level: level, text: text }); };

  if (ind === 'valve') {
    if (v.vstroke) add('high', 'Stroke or TIA within the last 3 months');
    if (v.vtype === 'cage') add('high', 'Protesi caged ball o tilting disc');
    if (v.vtype === 'mvr') add(v.vrf ? 'high' : 'moderate', 'Mechanical mitral valve ' + (v.vrf ? 'with' : 'without') + ' major stroke risk factors');
    if (v.vtype === 'avr') add(v.vrf ? 'moderate' : 'low', 'Protesi aortica bileaflet ' + (v.vrf ? 'with' : 'without') + ' major stroke risk factors');
  }

  if (ind === 'af') {
    var s = v.chads;
    if (s === null || s === undefined || s === '') return { missing: 'the punteggio CHA₂DS₂-VASc' };
    if (v.astroke) add('high', 'Stroke or TIA within the last 3 months');
    if (v.arheum) add('high', 'Rheumatic valvular heart disease');
    if (s >= 7) add('high', 'CHA₂DS₂-VASc ' + s + ' (≥ 7)');
    else if (s >= 5) add('moderate', 'CHA₂DS₂-VASc ' + s + ' (5–6)');
    else if (s >= 1 && !v.aprior) add('low', 'CHA₂DS₂-VASc ' + s + ' (1–4), without pregresso ictus o TIA');
    else if (s >= 1 && v.aprior) gap = 'Table 3 classifies CHA₂DS₂-VASc scores of 1–4 as low risk only in the absence of previous stroke or TIA. With a previous stroke/TIA and a score of ' + s + ' the patient does not fall into any of the three defined categories. No risk category is assigned.';
    else gap = 'Table 3 does not include a CHA₂DS₂-VASc score of 0: the low-risk category starts at 1. No risk category is assigned.';
  }

  if (ind === 'vte') {
    if (v.when === 'm1') add('high', 'VTE nell’ultimo month');
    if (v.when === 'm3') add('high', 'VTE negli ultimi 3 months');
    if (v.when === 'm12') add('moderate', 'VTE 3–12 months ago');
    if (v.when === 'old') add('low', 'VTE da oltre 12 months');
    if (v.thromb === 'severe') add('high', 'Thrombophilia severe');
    if (v.thromb === 'mild') add('moderate', 'Thrombophilia not severe');
    if (v.apl) add('high', 'Antiphospholipid antibodies');
    if (v.cancer === 'high') add('high', 'Active cancer with high VTE risk');
    if (v.cancer === 'recent') add('moderate', 'Active cancer or recent history of cancer');
    if (v.recur) add('moderate', 'Recurrent VTE');
  }

  if (gap) return { gap: gap, hits: hits };
  if (!hits.length) return { missing: 'the indication details' };

  var level = hits.reduce(function (m, h) { return RANK[h.level] > RANK[m] ? h.level : m; }, 'low');
  return { level: level, hits: hits };
}

/* decisione sul bridging: regola generica ACCP + regola indicazione-specifica ASRA */
function bridgeDecision(ind, v, level) {
  var generic = level === 'high' ? 'yes' : 'no';
  var specific = null, specificText = null;

  if (ind === 'valve') {
    if (v.vtype === 'avr' && !v.vrf && !v.vstroke) { specific = 'no'; specificText = BRIDGE.perIndication.valve.avoid; }
    else { specific = 'yes'; specificText = BRIDGE.perIndication.valve.reasonable; }
  }
  if (ind === 'vte') {
    if (v.when === 'm1' || v.when === 'm3' || v.cancer !== 'no' || v.thromb === 'severe') {
      specific = 'consider'; specificText = BRIDGE.perIndication.vte.consider;
    } else { specific = 'no'; }
  }
  return { generic: generic, specific: specific, specificText: specificText };
}

/* ============================================================
   9. Bridging — costruzione dei controlli
   ============================================================ */
function buildInd() {
  var box = $('#segInd');
  box.innerHTML = '';
  Object.keys(BRIDGE.indications).forEach(function (k, i) {
    var d = el('div');
    d.innerHTML = '<input type="radio" name="ind" id="ind-' + k + '" value="' + k + '" ' + (state.ind === k ? 'checked' : '') + '>' +
      '<label for="ind-' + k + '">' + BRIDGE.indications[k].label + '</label>';
    box.appendChild(d);
  });
  box.onchange = function (e) { state.ind = e.target.value; state.iv = {}; buildIndFields(); render(); };
  buildIndFields();
}

function buildIndFields() {
  var box = $('#indFields');
  box.innerHTML = '';
  BRIDGE.indications[state.ind].fields.forEach(function (f) {
    var hint = f.hintKey ? BRIDGE[f.hintKey] : f.hint;
    var w = el('div');
    if (f.type === 'score') {
      w.className = 'af-score-field';
      w.innerHTML = '<div class="af-score-summary" id="afScoreSummary" aria-live="polite"><div class="af-score-empty"><b>Score not yet available</b><span>Enter the patient\'s age and select sex in Patient details below. The score will update automatically.</span></div></div>' +
        (hint ? '<p class="hint">' + esc(hint) + '</p>' : '');
    } else if (f.type === 'check') {
      w.className = 'chk';
      w.innerHTML = '<input type="checkbox" id="iv-' + f.id + '" ' + (state.iv[f.id] ? 'checked' : '') + '>' +
        '<div><label for="iv-' + f.id + '">' + esc(f.label) + '</label>' +
        (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + '</div>';
    } else if (f.type === 'select') {
      w.className = 'field';
      w.innerHTML = '<label for="iv-' + f.id + '">' + esc(f.label) + '</label><select id="iv-' + f.id + '">' +
        f.options.map(function (o) { return '<option value="' + o[0] + '" ' + (state.iv[f.id] === o[0] ? 'selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
        '</select>' + (hint ? '<p class="hint">' + esc(hint) + '</p>' : '');
    } else {
      w.className = 'field';
      w.innerHTML = '<label for="iv-' + f.id + '">' + esc(f.label) + '</label>' +
        '<input type="number" id="iv-' + f.id + '" min="' + f.min + '" max="' + f.max + '" inputmode="numeric" placeholder="—" value="' + (state.iv[f.id] !== undefined && state.iv[f.id] !== null ? state.iv[f.id] : '') + '">' +
        (hint ? '<p class="hint">' + esc(hint) + '</p>' : '');
    }
    box.appendChild(w);
    if (f.type === 'score') return;
    var input = w.querySelector('#iv-' + f.id);
    if (f.type === 'select' && state.iv[f.id] === undefined) state.iv[f.id] = f.options[0][0];
    input.addEventListener(f.type === 'check' ? 'change' : 'input', function () {
      state.iv[f.id] = f.type === 'check' ? input.checked
        : f.type === 'number' ? (input.value === '' ? null : parseInt(input.value, 10))
        : input.value;
      render();
    });
  });
}

/* ============================================================
   10. Bridging — render
   ============================================================ */
var DAYMS = 86400000;
function atHour(d, h) { var x = new Date(d.getTime()); x.setHours(h, 0, 0, 0); return x; }

function renderVka() {
  var out = $('#out');
  var v = state.iv, ind = state.ind;
  var pt = readPatient();
  var scoreResult = ind === 'af' ? computeCHA2DS2VASc(pt.age, pt.sex, v) : null;
  if (ind === 'af') renderAfScore(scoreResult);
  var riskValues = Object.assign({}, v);
  if (ind === 'af') {
    riskValues.chads = scoreResult ? scoreResult.score : null;
    riskValues.aprior = !!v.aprior;
  }
  var res = assessRisk(ind, riskValues);
  var pv = $('#procDate').value;
  var proc = pv ? new Date(pv) : null;
  if (proc && isNaN(proc.getTime())) proc = null;
  var crcl = renderCrCl(pt, true);
  $('#panelPt').hidden = false;
  $('#panelPt').querySelector('h2').textContent = 'Patient — weight is required for LMWH dosing and CrCl for the prerequisite assessment';

  /* --- missing data / non classificabile --- */
  if (res.missing || res.gap) {
    out.innerHTML =
      '<div class="verdict is-lab"><div class="v-head">' +
        '<div class="v-state">' + (res.gap ? 'Outside the table' : 'Missing information') + '</div>' +
        '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">' + (res.gap ? 'Not classified' : 'Cannot calculate') + '</div>' +
        '<div class="v-line">' + esc(res.gap || ('Enter ' + res.missing + ' to stratify thromboembolic risk.')) + '</div>' +
      '</div>' + (res.gap ? '<div class="v-gate"><b>What to do.</b> The authors describe Table 3 risk stratification as an empirical starting point to be combined with clinical judgement. Clinical judgement is essential here: assess the case with the cardiologist or haematologist.</div>' : '') +
      '</div>';
    stopTick(); return;
  }

  var level = res.level;
  var dec = bridgeDecision(ind, v, level);
  var bridging = dec.specific || dec.generic;
  var cls = level === 'high' ? 'is-stop' : level === 'moderate' ? 'is-wait' : 'is-clear';

  /* --- verdetto --- */
  var head =
    '<div class="v-state">Thromboembolic risk ' + esc(BRIDGE.levels[level].label.toLowerCase()) + '</div>' +
    '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">' +
      (bridging === 'no' ? 'Do not bridge' : bridging === 'consider' ? 'Consider bridging' : 'Bridging indicated') + '</div>' +
    '<div class="v-line">' + esc(BRIDGE.levels[level].def) + '.' +
    '<ul class="why">' + res.hits.map(function (h) {
      return '<li>' + esc(h.text) + ' <span class="tl-tag">' + esc(BRIDGE.levels[h.level].label) + '</span></li>';
    }).join('') + '</ul></div>';

  /* --- divergenza fra regola generica ACCP and regola indicazione-specifica ASRA.
         Confronto the DIREZIONE (embrico / non embrico), non l'etichetta:
         "may be used" and "may be considered" agree. --- */
  var perm = function (x) { return x === 'yes' || x === 'consider'; };
  var flag = '';
  if (dec.specific && perm(dec.specific) !== perm(dec.generic)) {
    var what = ind === 'valve' ? 'mechanical heart valves' : 'VTE';
    if (!perm(dec.generic) && perm(dec.specific)) {
      flag = '<div class="v-flag"><b>Two ASRA rules, two different answers.</b> The generic rule — derived from ACCP — recommends bridging <b>only</b> for high risk; here the risk is ' +
        esc(BRIDGE.levels[level].label.toLowerCase()) + ': it would not recommend bridging. The indication-specific text for ' + what +
        ' is more permissive and ' + (dec.specific === 'yes' ? 'considers bridging reasonable' : 'allows bridging to be considered') +
        '. The app follows the indication-specific rule because it is more specific, but the difference is real and appears within the same document.</div>';
    } else {
      flag = '<div class="v-flag"><b>Two ASRA rules, two different answers.</b> The generic rule classifies this patient as high risk, where bridging <b>may be used</b>. However, the indication-specific text for ' + what +
        ' lists specific conditions for bridging, and none is met here: the high-risk classification is based on a criterion not mentioned in that text. ' +
        'The app follows the indication-specific rule, but the contradiction is real and occurs within the same document: assess the individual case.</div>';
    }
  }

  /* --- timeline --- */
  var tl = '';
  if (bridging === 'no') {
    tl = '<div class="tl">' +
      step(proc ? new Date(proc.getTime() - 5 * DAYMS) : null, 'G−5', 'Last warfarin dose', 'Withhold 5 days before the selected date.', true) +
      step(null, 'INR', 'INR check', 'Measured and normalized according to the local laboratory reference range before needle placement.', false, true) +
      step(proc, 'G 0', 'Block', 'No heparin bridging before or after the procedure. Appropriate DVT thromboprophylaxis is indicated during the peri-procedural period.', true) +
      '</div>' +
      '<div class="v-gate"><b>Why not.</b> ' + esc(BRIDGE.protocol.accp) + '</div>';
  } else {
    var g5 = proc ? new Date(proc.getTime() - 5 * DAYMS) : null;
    var lastL = proc ? atHour(new Date(proc.getTime() - DAYMS), 8) : null;
    var gapH = proc && lastL ? (proc - lastL) / 3600e3 : null;
    var dose = pt.weight ? (pt.weight * 1).toFixed(0) + ' mg twice daily (1 mg/kg × ' + pt.weight + ' kg)' : null;

    tl = '<div class="tl">' +
      step(g5, 'G−5', 'Last warfarin dose', 'Select the procedure date first, then withhold warfarin 5 days beforehand.', true) +
      step(null, 'INR-guided', 'Start LMWH', 'Start enoxaparin <b>when the INR falls below the lower limit of the target range</b>. This is not a fixed calendar day; the app does not invent one. ' + (dose ? 'Dose: <b>' + esc(dose) + '</b>.' : '<b>Enter the patient\'s weight</b> to calculate the dose.'), false, true) +
      step(lastL, 'G−1', 'Last LMWH dose', 'On the morning of the day before the procedure.', true) +
      step(proc, 'G 0', 'Block', 'INR measured and normalized. The high-dose LMWH interval also applies: at least 24 hours.', true) +
      '</div>';

    var pre = [];
    if (crcl !== null && crcl < 30) pre.push('<b>CrCl ' + crcl.toFixed(0) + ' mL/min: below the threshold of 30.</b> ASRA indicates IV UFH as an alternative.');
    if (pt.weight === null) pre.push('The patient\'s weight is required to calculate the enoxaparin dose.');
    tl += '<div class="v-gate"><b>LMWH prerequisites.</b> ' + esc(BRIDGE.protocol.prereq) +
      (pre.length ? '<br><br>' + pre.join('<br>') : '') + '</div>';

    if (gapH !== null && gapH < 24) {
      tl += '<div class="v-flag"><b>The two ASRA rules conflict on timing.</b> Last LMWH dose on the morning of the previous day (assumed to be 08:00) and the procedure at ' +
        esc(fmtWhen(proc).split('· ')[1]) + ' give an interval of <b>' + esc(fmtDur(gapH)) + '</b>: less than the <b>24 hours</b> required for high-dose LMWH. Give the last dose earlier or postpone the procedure. ' +
        '<br><br><b>App-specific assumption:</b> ASRA says “in the morning” without specifying a time. 08:00 has been assumed.</div>';
    } else if (gapH !== null) {
      tl += '<div class="v-gate" style="background:var(--clear-bg);border-left-color:var(--clear)"><b style="color:var(--clear)">The two rules are consistent.</b> Last LMWH dose on the morning of the previous day (assumed 08:00) → <b>' +
        esc(fmtDur(gapH)) + '</b> until the procedure: the required 24 hours for high-dose LMWH are covered. <br><br><b>App-specific assumption:</b> ASRA says “in the morning” without specifying a time. 08:00 has been assumed.</div>';
    }
  }

  out.innerHTML =
    '<div class="verdict ' + cls + '"><div class="v-head">' + head + '</div>' + tl + flag + '</div>' +

    '<div class="guide">' +
      '<div class="src"><div class="src-head"><span class="src-name">ASRA PM · 5th ed., Table 3</span>' +
      '<span class="src-val">risk ' + esc(BRIDGE.levels[level].label.toLowerCase()) + '</span></div><div class="src-body">' +
      '<p>' + esc(BRIDGE.protocol.accp) + (dec.specificText ? ' ' + esc(dec.specificText) : '') + '</p>' +
      '<div class="cite">' + esc(META.sources.A.full) + ' · doi:' + esc(META.sources.A.doi) + '<br>Table 3 adapted from Douketis et al.</div></div></div>' +
      (ind === 'valve' || ind === 'af' ? '<div class="src"><div class="src-head"><span class="src-name">Major stroke risk factors</span><span class="src-val">Note † Table 3</span></div>' +
        '<div class="src-body"><p>' + esc(BRIDGE.strokeRF) + '</p></div></div>' : '') +
      (ind === 'vte' ? '<div class="src"><div class="src-head"><span class="src-name">Cancer with high VTE risk</span><span class="src-val">Note ‡ Table 3</span></div>' +
        '<div class="src-body"><p>' + esc(BRIDGE.cancerHigh) + '</p></div></div>' : '') +
    '</div>' +

    '<details class="more" open><summary>Postoperative phase — the guidelines conflict here</summary><div class="more-body">' +
      '<h3>ASRA <span class="grade">' + esc(BRIDGE.post.asra.grade) + '</span></h3>' +
      '<p>' + esc(BRIDGE.post.asra.restart) + '</p><p>' + esc(BRIDGE.post.asra.catheter) + '</p>' +
      '<h3>ESAIC/ESRA <span class="grade">' + esc(BRIDGE.post.esaic.grade) + '</span></h3>' +
      '<p>' + esc(BRIDGE.post.esaic.text) + '</p>' +
      '<p style="font-family:var(--mono);font-size:11px;color:var(--ink-3)">' + esc(BRIDGE.post.esaic.rec) + '</p>' +
      '<h3>Therapeutic LMWH restart</h3><p>' + esc(BRIDGE.post.lmwhResume) + '</p>' +
    '</div></details>' +

    '<div class="diverge"><b>The contradiction, clearly stated.</b> ' + esc(BRIDGE.post.divergence) + '</div>' +

    '<div class="v-flag" style="border-radius:var(--r);border:1px solid var(--wait);border-left-width:3px;margin-bottom:12px"><b>An evidence gap.</b> ' + esc(BRIDGE.post.gap) + '</div>' +

    '<details class="more"><summary>What this module does not do</summary><div class="more-body">' +
      '<p>' + esc(BRIDGE.scope) + '</p>' +
      '<h3>The table is a starting point, not a verdict</h3>' +
      '<p>ASRA describes Table 3 as an <b>empirical</b> risk stratification to be combined with clinical judgement, including patient-specific and surgery-related factors. The app calculates the category; it does not know the bleeding risk of the operation, which is the other half of the decision.</p>' +
      '<h3>Bridging is not neutral</h3>' +
      '<p>ASRA notes that enthusiasm for bridging has declined: thromboembolic risk has not consistently improved, while perioperative bleeding rates have increased. Therefore, the default in this module is <b>do not bridge</b>; bridging is shown only where supported by the cited sources.</p>' +
    '</div></details>';

  stopTick();
}

function step(when, tag, title, desc, key, soft) {
  return '<div class="tl-step' + (key ? ' key' : '') + (soft ? ' soft' : '') + '"><div class="tl-dot"></div>' +
    '<div class="tl-when">' + esc(tag) + (when ? ' · ' + esc(fmtWhen(when)) : '') + '</div>' +
    '<div class="tl-t">' + esc(title) + '</div><div class="tl-d">' + desc + '</div></div>';
}


/* ============================================================
   10b. Antiplatelet bridging — ESAIC R17/R20 + farmacologia ASRA
   ============================================================ */
function buildMode() {
  var box = $('#segMode');
  box.innerHTML =
    '<div><input type="radio" name="bmode" id="bm-vka" value="vka" checked>' +
    '<label for="bm-vka">Oral anticoagulant<span class="s">VKA → LMWH, before the block</span></label></div>' +
    '<div><input type="radio" name="bmode" id="bm-dapt" value="dapt">' +
    '<label for="bm-dapt">Dual antiplatelet therapy<span class="s">catheter in situ → tirofiban / cangrelor</span></label></div>';
  box.onchange = function (e) {
    state.bmode = e.target.value;
    $('#modeVka').hidden = state.bmode !== 'vka';
    $('#modeDapt').hidden = state.bmode !== 'dapt';
    render();
  };
}

function buildDapt() {
  var D = BRIDGE.dapt;
  var p = $('#segP2y'); p.innerHTML = '';
  Object.keys(D.p2y12).forEach(function (k) {
    var d = el('div');
    d.innerHTML = '<input type="radio" name="p2y" id="p2-' + k + '" value="' + k + '" ' + (state.p2y === k ? 'checked' : '') + '>' +
      '<label for="p2-' + k + '">' + esc(D.p2y12[k].label) + '</label>';
    p.appendChild(d);
  });
  p.onchange = function (e) { state.p2y = e.target.value; render(); };

  var g = $('#segAgent'); g.innerHTML = '';
  Object.keys(D.agents).forEach(function (k) {
    var d = el('div');
    d.innerHTML = '<input type="radio" name="agent" id="ag-' + k + '" value="' + k + '" ' + (state.agent === k ? 'checked' : '') + '>' +
      '<label for="ag-' + k + '">' + esc(D.agents[k].label) + '<span class="s">stop ' + D.agents[k].stop + ' hours before</span></label>';
    g.appendChild(d);
  });
  g.onchange = function (e) { state.agent = e.target.value; render(); };

  var s = $('#selAc'); s.innerHTML = '';
  Object.keys(D.anticoag).forEach(function (k) {
    var o = el('option'); o.value = k; o.textContent = D.anticoag[k].label; s.appendChild(o);
  });
  s.value = state.ac;
  s.onchange = function () { state.ac = s.value; render(); };
  $('#chkLoad').onchange = function () { state.load = $('#chkLoad').checked; render(); };
}

function renderDapt() {
  var D = BRIDGE.dapt, out = $('#out');
  $('#panelPt').hidden = true;
  var rv = $('#remDate').value;
  var rem = rv ? new Date(rv) : null;
  if (rem && isNaN(rem.getTime())) rem = null;

  /* --- caso a sé: dose di carico --- */
  if (state.load) {
    out.innerHTML =
      '<div class="verdict is-clear"><div class="v-head">' +
        '<div class="v-state">Window open now</div>' +
        '<div class="v-num" style="font-size:30px;letter-spacing:-.02em">Remove immediately</div>' +
        '<div class="v-line">' + esc(D.loading) + ' No bridge: this is a pharmacokinetic window that closes on its own.</div>' +
      '</div>' +
      '<div class="v-gate"><b>The countdown has already started.</b> The opportunity exists only until the clopidogrel reaches its full effect. ESAIC does not quantify this window and the app does not invent one: ASRA places steady state at 2–15 hours after a 300–600 mg loading dose. If this window has passed, clear the checkbox and use the bridging pathway.</div></div>' +
      srcDapt(D) + daptTail(D);
    stopTick(); return;
  }

  var ag = D.agents[state.agent], acK = state.ac, ac = D.anticoag[acK];
  var events = [{ h: ag.stop, t: 'Stop ' + ag.label, d: ag.text, key: true }];
  if (ac.stop) events.push({ h: ac.stop, t: 'Stop ' + ac.label, d: ac.text, key: false });
  events.sort(function (x, y) { return y.h - x.h; });
  var lead = events[0].h;

  var tl = '<div class="tl">' +
    '<div class="tl-step soft"><div class="tl-dot"></div><div class="tl-when">Throughout bridging</div>' +
    '<div class="tl-t">Aspirin 100 mg</div><div class="tl-d">' + esc(D.aspirin) + '</div></div>' +
    events.map(function (e) {
      return step(rem ? new Date(rem.getTime() - e.h * 3600e3) : null, '−' + e.h + ' h', e.t, esc(e.d), e.key);
    }).join('') +
    step(rem, 'Removal', 'Catheter removal', 'Neurological monitoring after removal. ' + esc(D.monitor), true) +
    step(rem, 'After', 'Restart oral antiplatelet therapy', esc(D.next) + ' ' + esc(D.nextDose), false, true) +
    '</div>';

  /* interazione recettoriale con the cangrelor */
  var flag = '';
  if (state.agent === 'cangrelor') {
    var blocked = D.p2y12[state.p2y].blockedByCangrelor;
    flag = '<div class="' + (blocked ? 'v-flag' : 'v-gate') + '"><b>' + esc(D.p2y12[state.p2y].label) + ' + cangrelor: receptor interaction.</b> ' +
      (blocked ? D.cangrelorInteraction.blocked : D.cangrelorInteraction.ok) +
      '<br><br>The two sources align here: cangrelor is stopped ' + ag.stop + ' hours before catheter removal (ESAIC) and ' +
      (blocked
        ? 'the ' + esc(D.p2y12[state.p2y].label.toLowerCase()) + ' should be given immediately after discontinuation (ASRA), but ESAIC requires the next dose only <b>after</b> removal. The two recommendations can be reconciled by giving ' + esc(D.p2y12[state.p2y].label.toLowerCase()) + ' <b>at the time of catheter removal</b>' + (rem ? '; that is, at <b class="mono">' + esc(fmtWhen(rem)) + '</b>' : '') + ': this is the first time that satisfies both recommendations.'
        : 'ticagrelor may be restarted during the infusion (ASRA), but ESAIC requires the next dose only after catheter removal. The more restrictive condition applies: restart after removal.') +
      '</div>';
  }
  flag += '<div class="v-gate">' + esc(ag.cross) + '</div>';

  out.innerHTML =
    '<div class="verdict is-wait"><div class="v-head">' +
      '<div class="v-state">Antiplatelet bridging</div>' +
      '<div class="v-num">' + esc(fmtDur(lead)) + '<u>lead time</u></div>' +
      '<div class="v-line">This is how far in advance you need to start withholding the relevant agents before catheter removal' +
      (rem ? ' for <b class="mono">' + esc(fmtWhen(rem)) + '</b>' : '') + '. The timing is determined by ' + esc(events[0].t.replace('Stop ', '')) + '.' +
      (rem ? ' First action: <b class="mono">' + esc(fmtWhen(new Date(rem.getTime() - lead * 3600e3))) + '</b>.' : ' Enter the removal time to calculate the schedule.') +
      '</div></div>' + tl + flag + '</div>' + srcDapt(D) + daptTail(D);
  stopTick();
}

function srcDapt(D) {
  return '<div class="guide">' +
    '<div class="src"><div class="src-head"><span class="src-name">ESAIC/ESRA · R20</span><span class="src-val">2C</span></div>' +
    '<div class="src-body"><p>' + esc(D.strategy) + '</p><p style="margin-top:8px">' + esc(D.interdisc) + '</p>' +
    '<div class="cite">' + esc(META.sources.E.full) + ' · doi:' + esc(META.sources.E.doi) + '</div></div></div>' +
    '<div class="src"><div class="src-head"><span class="src-name">ESAIC/ESRA · R17</span><span class="src-val">2C</span></div>' +
    '<div class="src-body"><p>' + esc(D.next) + '</p></div></div>' +
    '</div>';
}

function daptTail(D) {
  return '<div class="v-flag" style="border-radius:var(--r);border:1px solid var(--wait);border-left-width:3px;margin-bottom:12px">' +
    '<b>All recommendations are grade 2C.</b> ' + esc(D.gap) + '</div>' +
    '<details class="more"><summary>The scenario</summary><div class="more-body">' +
    '<p>' + esc(D.scenario) + '</p>' +
    '<h3>Restarting cangrelor</h3><p>' + esc(D.cangrelorInteraction.restart) + '</p>' +
    '<h3>High-risk deep blocks</h3><p>Lumbar plexus, parasacral sciatic and infraclavicular blocks are contraindicated with P2Y12 inhibitors. With high-dose aspirin, they should be performed only if the risk–benefit assessment remains favourable. [ESAIC]</p>' +
    '<h3>Catheter in situ with other parenteral agents</h3><p>For urgent indications involving parenteral direct thrombin inhibitors, prostaglandins or GP IIb/IIIa inhibitors while a catheter is in place, ESAIC recommends multidisciplinary management, laboratory assays and neurological monitoring. The catheter may be removed after short-acting drugs have been withheld for 4–5 half-lives (e.g. argatroban 4 hours, prostacyclin 1 hour). [E, R21, 2C]</p>' +
    '</div></details>';
}

function renderBridge() {
  if (state.bmode === 'dapt') renderDapt(); else renderVka();
}

/* ============================================================
   11. Dispatcher
   ============================================================ */
function render() {
  if (state.view === 'bridge') renderBridge(); else renderInterval();
}

/* ============================================================
   6. Ticker
   ============================================================ */
function stopTick() { if (state.tick) { clearInterval(state.tick); state.tick = null; } }
function startTick() { stopTick(); state.tick = setInterval(render, 30000); }

/* ============================================================
   7. Avvio
   ============================================================ */
if (typeof document !== 'undefined' && document.querySelector('#segBlock')) {
  buildBlocks(); buildDrugs(); buildDoses(); buildInd(); buildMode(); buildDapt();

  $('#tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.view = b.dataset.view;
    Array.prototype.forEach.call($('#tabs').children, function (x) {
      var on = x.dataset.view === state.view;
      x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#viewInterval').hidden = state.view !== 'interval';
    $('#viewBridge').hidden = state.view !== 'bridge';
    render();
  });
  $('#procDate').addEventListener('input', render);
  $('#remDate').addEventListener('input', render);
  ['#age', '#weight', '#height', '#cr', '#last'].forEach(i => $(i).addEventListener('input', render));
  $('#crUnit').addEventListener('change', render);
  $('#segSex').addEventListener('change', render);

  $('#ver').textContent = 'data version ' + META.version;
  $('#colophon').innerHTML =
    'Intervalra v' + META.version + ' · data updated ' + META.built + '<br>' +
    esc(META.sources.A.full) + ' · doi:' + esc(META.sources.A.doi) + '<br>' +
    esc(META.sources.E.full) + ' · doi:' + esc(META.sources.E.doi) + '<br>' +
    'No guideline text is reproduced verbatim; the content is paraphrased in English.';

  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

/* Motore esposto per i test (node test.cjs) */
globalThis.INTERVALLO_ENGINE = { evaluate, label, hoursOf, computeCrCl, ibwDevine, fmtDur, assessRisk, bridgeDecision, computeCHA2DS2VASc };

})();
