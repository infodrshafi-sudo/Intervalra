const fs = require('fs');
eval(fs.readFileSync(__dirname + '/rules.js', 'utf8'));
eval(fs.readFileSync(__dirname + '/app.js', 'utf8'));

const { DRUGS } = globalThis.INTERVALLO_RULES;
const { evaluate, label, hoursOf, computeCrCl } = globalThis.INTERVALLO_ENGINE;

let pass=0, fail=0;
const T=(name, got, want)=>{ const ok = got===want; ok?pass++:fail++;
  console.log((ok?'  ok  ':'  FAIL')+'  '+name.padEnd(56)+ (ok?got:`got "${got}" want "${want}"`)); };

const drug=id=>DRUGS.find(d=>d.id===id);
const ev=(id,dose,src,ctx)=>{ const d=drug(id); const l=d.deep?.[dose]?.[src];
  const e=evaluate(l,ctx); return e.missing?`MISSING(${e.missing[0]})`:e.absent?'ABSENT':label(e.r); };

console.log('\n— ASRA: DOAC, blocco neurassiale/profondo —');
T('apixaban high, ClCr 90',        ev('apixaban','high','A',{crcl:90,age:60}), '72 h');
T('apixaban high, ClCr 25',        ev('apixaban','high','A',{crcl:25,age:80}), '72 h');
T('apixaban low',                  ev('apixaban','low','A',{crcl:70,age:60}),  '36 h');
T('rivaroxaban high',              ev('rivaroxaban','high','A',{crcl:70,age:60}), '72 h');
T('rivaroxaban low, ClCr 60',      ev('rivaroxaban','low','A',{crcl:60,age:60}), '24 h');
T('rivaroxaban low, ClCr 25',      ev('rivaroxaban','low','A',{crcl:25,age:78}), '30 h');
T('rivaroxaban low, ClCr assente', ev('rivaroxaban','low','A',{crcl:null,age:60}), 'MISSING(creatinine clearance)');
T('edoxaban high',                 ev('edoxaban','high','A',{crcl:70,age:60}), '72 h');
T('dabigatran high, ClCr 60',      ev('dabigatran','high','A',{crcl:60,age:60}), '72 h');
T('dabigatran high, ClCr 50',      ev('dabigatran','high','A',{crcl:50,age:60}), '72 h');
T('dabigatran high, ClCr 49',      ev('dabigatran','high','A',{crcl:49,age:70}), '120 h');
T('dabigatran high, ClCr 30',      ev('dabigatran','high','A',{crcl:30,age:70}), '120 h');
T('dabigatran high, ClCr 29',      ev('dabigatran','high','A',{crcl:29,age:82}), 'block not recommended');
T('dabigatran low, ClCr 60',       ev('dabigatran','low','A',{crcl:60,age:60}), '48 h');
T('dabigatran low, ClCr 20',       ev('dabigatran','low','A',{crcl:20,age:85}), 'block not recommended');

console.log('\n— ESAIC: DOAC —');
T('apixaban high ESAIC ClCr 70',   ev('apixaban','high','E',{crcl:70,age:60}), '72 h');
T('apixaban high ESAIC ClCr 25',   ev('apixaban','high','E',{crcl:25,age:80}), 'laboratory value');
T('dabigatran high ESAIC ClCr 45', ev('dabigatran','high','E',{crcl:45,age:70}), 'laboratory value');
T('dabigatran high ESAIC ClCr 60', ev('dabigatran','high','E',{crcl:60,age:60}), '72 h');
T('rivaroxaban low ESAIC ClCr 25', ev('rivaroxaban','low','E',{crcl:25,age:80}), '30 h');

console.log('\n— Eparine —');
T('EBPM bassa ASRA',               ev('lmwh-low','std','A',{crcl:70,age:60}),  '12 h');
T('EBPM bassa ESAIC ClCr 25',      ev('lmwh-low','std','E',{crcl:25,age:80}),  '24 h');
T('EBPM bassa ESAIC ClCr 70',      ev('lmwh-low','std','E',{crcl:70,age:60}),  '12 h');
T('EBPM alta ASRA',                ev('lmwh-high','std','A',{crcl:70,age:60}), '24 h');
T('EBPM alta ESAIC ClCr 25',       ev('lmwh-high','std','E',{crcl:25,age:80}), '48 h');
T('ENF e.v. ASRA',                 ev('ufh-iv','std','A',{crcl:null,age:60}),  '4–6 h');
T('ENF s.c. bassa ASRA',           ev('ufh-sc-low','std','A',{crcl:null,age:60}), '4–6 h');
T('ENF s.c. 7500-10000 ASRA',      ev('ufh-sc-high','mid','A',{crcl:null,age:60}), '12 h');
T('ENF s.c. >10000 ASRA',          ev('ufh-sc-high','high','A',{crcl:null,age:60}), '24 h');

console.log('\n— Fondaparinux —');
T('fonda low, ClCr 90, 60 aa',     ev('fondaparinux','low','A',{crcl:90,age:60}), '36 h');
T('fonda low, ClCr 90, 80 aa',     ev('fondaparinux','low','A',{crcl:90,age:80}), '42 h');
T('fonda low, ClCr 40',            ev('fondaparinux','low','A',{crcl:40,age:70}), '58 h');
T('fonda low, ClCr 25',            ev('fondaparinux','low','A',{crcl:25,age:80}), 'block not recommended');
T('fonda low ESAIC, ClCr 40',      ev('fondaparinux','low','E',{crcl:40,age:70}), '72 h');
T('fonda high, ClCr 90, 60 aa',    ev('fondaparinux','high','A',{crcl:90,age:60}), '70 h');
T('fonda high, ClCr 90, 80 aa',    ev('fondaparinux','high','A',{crcl:90,age:80}), '105 h');
T('fonda high ESAIC',              ev('fondaparinux','high','E',{crcl:90,age:60}), 'block not recommended');
T('fonda low, ClCr assente 80 aa', ev('fondaparinux','low','A',{crcl:null,age:80}), 'MISSING(creatinine clearance)');

console.log('\n— AVK e antiaggreganti —');
T('warfarin ASRA',                 ev('warfarin','std','A',{crcl:null,age:70}), '5 days');
T('aspirina bassa ASRA',           ev('aspirin','low','A',{crcl:null,age:70}),  'no interval');
T('aspirina alta ASRA',            ev('aspirin','high','A',{crcl:null,age:70}), 'no interval');
T('aspirina alta ESAIC',           ev('aspirin','high','E',{crcl:null,age:70}), '3–7 days');
T('clopidogrel ASRA',              ev('clopidogrel','std','A',{crcl:null,age:70}), '5–7 days');
T('prasugrel ASRA',                ev('prasugrel','std','A',{crcl:null,age:70}), '7–10 days');
T('prasugrel ESAIC',               ev('prasugrel','std','E',{crcl:null,age:70}), '7 days');
T('ticagrelor ASRA',               ev('ticagrelor','std','A',{crcl:null,age:70}), '5 days');
T('cangrelor ASRA',                ev('cangrelor','std','A',{crcl:null,age:70}), '3 h');
T('cangrelor ESAIC',               ev('cangrelor','std','E',{crcl:null,age:70}), 'ABSENT');
T('cilostazolo ASRA',              ev('cilostazol','std','A',{crcl:null,age:70}), '2 days');
T('abciximab ASRA',                ev('gp2b3a','abciximab','A',{crcl:null,age:70}), '24–48 h');
T('eptifibatide ASRA',             ev('gp2b3a','eptifibatide','A',{crcl:null,age:70}), '4–8 h');
T('DTI parenterali ASRA',          ev('dti-parenteral','std','A',{crcl:null,age:70}), 'block not recommended');
T('trombolitici ASRA',             ev('thrombolytic','std','A',{crcl:null,age:70}), '48 h');

console.log('\n— Ore convertite (per il countdown) —');
const H=(id,dose,src,ctx)=>{const e=evaluate(drug(id).deep[dose][src],ctx);return hoursOf(e.r);};
T('clopidogrel = 168 h',           H('clopidogrel','std','A',{crcl:null,age:70}), 168);
T('warfarin = 120 h',              H('warfarin','std','A',{crcl:null,age:70}), 120);
T('ticagrelor = 120 h',            H('ticagrelor','std','A',{crcl:null,age:70}), 120);

console.log('\n— Cockcroft-Gault —');
const r1=computeCrCl({age:70,sex:'M',weight:80,height:null,cr:1.2,unit:'mgdl'});
T('uomo 70aa 80kg Cr 1,2 -> 64,8', r1.crcl, 64.8);
const r2=computeCrCl({age:70,sex:'F',weight:80,height:null,cr:1.2,unit:'mgdl'});
T('donna stessa -> 55,1',          r2.crcl, 55.1);
const r3=computeCrCl({age:70,sex:'M',weight:80,height:null,cr:106.08,unit:'umol'});
T('umol/L equivalente a 1,2 mg/dL',r3.crcl, 64.8);
const r4=computeCrCl({age:60,sex:'M',weight:120,height:170,cr:1.0,unit:'mgdl'});
T('obeso BMI 41,5 -> peso corretto',r4.adjusted, true);
T("  ClCr con peso corretto (AdjBW 87,6 kg)", r4.crcl, 97.3);
const r5=computeCrCl({age:60,sex:'M',weight:120,height:null,cr:1.0,unit:'mgdl'});
T('  stesso senza altezza (TBW)',   r5.crcl, 133.3);

console.log('\n— Coerenza dei dati —');
let ok=true;
for(const d of DRUGS){
  for(const dose of d.doses){
    if(dose.unavailable) continue;
    if(!d.deep?.[dose.id]?.A?.length){ console.log('  FAIL  '+d.id+'/'+dose.id+' senza regole ASRA'); ok=false; fail++; }
    if(!d.resume?.[dose.id]){ console.log('  FAIL  '+d.id+'/'+dose.id+' senza sezione ripresa'); ok=false; fail++; }
  }
}
if(ok){ pass++; console.log('  ok    ogni coppia farmaco/dose ha regole ASRA e sezione ripresa'); }



/* ============================================================
   Embricazione — ASRA Tabella 3
   ============================================================ */
const { assessRisk, bridgeDecision } = globalThis.INTERVALLO_ENGINE;
const RK = (ind,v)=>{const r=assessRisk(ind,v); return r.gap?'GAP':r.missing?'MISSING':r.level;};
const BD = (ind,v)=>{const r=assessRisk(ind,v); if(r.gap||r.missing) return '—';
  const d=bridgeDecision(ind,v,r.level); return (d.specific||d.generic);};

console.log('\n— Tab. 3: protesi valvolare meccanica —');
T('aortica bileaflet, no FR',        RK('valve',{vtype:'avr',vrf:false,vstroke:false}), 'low');
T('aortica bileaflet, con FR',       RK('valve',{vtype:'avr',vrf:true, vstroke:false}), 'moderate');
T('mitralica, no FR',                RK('valve',{vtype:'mvr',vrf:false,vstroke:false}), 'moderate');
T('mitralica, con FR',               RK('valve',{vtype:'mvr',vrf:true, vstroke:false}), 'high');
T('caged ball / tilting disc',       RK('valve',{vtype:'cage',vrf:false,vstroke:false}),'high');
T('aortica bileaflet + ictus <3 mesi',RK('valve',{vtype:'avr',vrf:false,vstroke:true}), 'high');
T('  -> bridging aortica no FR',     BD('valve',{vtype:'avr',vrf:false,vstroke:false}), 'no');
T('  -> bridging aortica con FR',    BD('valve',{vtype:'avr',vrf:true, vstroke:false}), 'yes');
T('  -> bridging mitralica',         BD('valve',{vtype:'mvr',vrf:false,vstroke:false}), 'yes');

console.log('\n— Tab. 3: fibrillazione atriale —');
const af=(c,o={})=>Object.assign({chads:c,astroke:false,aprior:false,arheum:false},o);
T('CHA2DS2-VASc 7',                  RK('af',af(7)), 'high');
T('CHA2DS2-VASc 9',                  RK('af',af(9)), 'high');
T('CHA2DS2-VASc 6',                  RK('af',af(6)), 'moderate');
T('CHA2DS2-VASc 5',                  RK('af',af(5)), 'moderate');
T('CHA2DS2-VASc 4',                  RK('af',af(4)), 'low');
T('CHA2DS2-VASc 1',                  RK('af',af(1)), 'low');
T('CHA2DS2-VASc 3 + ictus <3 mesi',  RK('af',af(3,{astroke:true})), 'high');
T('CHA2DS2-VASc 3 + reumatica',      RK('af',af(3,{arheum:true})),  'high');
T('CHA2DS2-VASc 0 -> fuori tabella', RK('af',af(0)), 'GAP');
T('CHA2DS2-VASc 3 + ictus pregresso -> fuori tabella', RK('af',af(3,{aprior:true})), 'GAP');
T('CHA2DS2-VASc assente',            RK('af',af(null)), 'MISSING');
T('  -> bridging FA alto',           BD('af',af(7)), 'yes');
T('  -> bridging FA moderato',       BD('af',af(6)), 'no');
T('  -> bridging FA basso',          BD('af',af(2)), 'no');

console.log('\n— Tab. 3: tromboembolismo venoso —');
const vte=(w,o={})=>Object.assign({when:w,recur:false,thromb:'no',apl:false,cancer:'no'},o);
T('TEV < 1 mese',                    RK('vte',vte('m1')),  'high');
T('TEV 1-3 mesi',                    RK('vte',vte('m3')),  'high');
T('TEV 3-12 mesi',                   RK('vte',vte('m12')), 'moderate');
T('TEV > 12 mesi',                   RK('vte',vte('old')), 'low');
T('TEV vecchio + trombofilia severa',RK('vte',vte('old',{thromb:'severe'})), 'high');
T('TEV vecchio + antifosfolipidi',   RK('vte',vte('old',{apl:true})), 'high');
T('TEV vecchio + neoplasia alto rischio', RK('vte',vte('old',{cancer:'high'})), 'high');
T('TEV vecchio + neoplasia recente', RK('vte',vte('old',{cancer:'recent'})), 'moderate');
T('TEV vecchio + ricorrente',        RK('vte',vte('old',{recur:true})), 'moderate');
T('TEV vecchio + trombofilia lieve', RK('vte',vte('old',{thromb:'mild'})), 'moderate');
T('  -> bridging TEV recente',       BD('vte',vte('m1')), 'consider');
T('  -> bridging TEV vecchio nudo',  BD('vte',vte('old')), 'no');
T('  -> bridging TEV + neoplasia',   BD('vte',vte('old',{cancer:'recent'})), 'consider');

console.log('\n— Divergenza fra regola generica ACCP e testo indicazione-specifico —');
const perm=x=>x==='yes'||x==='consider';
const DIV=(ind,v)=>{const r=assessRisk(ind,v); const d=bridgeDecision(ind,v,r.level);
  return d.specific? (perm(d.specific)!==perm(d.generic)?'DIVERGE':'concorda') : 'n/d';};
T('aortica con FR: generica no, specifica si',  DIV('valve',{vtype:'avr',vrf:true,vstroke:false}), 'DIVERGE');
T('mitralica no FR: generica no, specifica si', DIV('valve',{vtype:'mvr',vrf:false,vstroke:false}),'DIVERGE');
T('mitralica con FR: entrambe si',              DIV('valve',{vtype:'mvr',vrf:true,vstroke:false}), 'concorda');
T('TEV alto: "si puo" vs "considerare" = accordo', DIV('vte',vte('m1')), 'concorda');
T('TEV vecchio + antifosfolipidi: generica si, specifica no', DIV('vte',vte('old',{apl:true})), 'DIVERGE');
T('FA: nessuna regola specifica',               DIV('af',af(7)), 'n/d');


console.log('\n— CHA₂DS₂-VASc automatic calculator —');
const SCORE = (age, sex, factors={}) => {
  const r = globalThis.INTERVALLO_ENGINE.computeCHA2DS2VASc(age, sex, factors);
  return r ? r.score : null;
};
T('CHA₂DS₂-VASc male <65, no risk factors', SCORE(54,'M'), 0);
T('CHA₂DS₂-VASc female <65, sex category', SCORE(54,'F'), 1);
T('CHA₂DS₂-VASc age 65–74 male', SCORE(70,'M'), 1);
T('CHA₂DS₂-VASc age ≥75 male', SCORE(80,'M'), 2);
T('CHA₂DS₂-VASc heart failure + hypertension + diabetes', SCORE(60,'M',{af_hf:true,af_htn:true,af_dm:true}), 3);
T('CHA₂DS₂-VASc previous stroke counts 2 points', SCORE(60,'M',{aprior:true}), 2);
T('CHA₂DS₂-VASc recent stroke included once', SCORE(60,'M',{astroke:true}), 2);
T('CHA₂DS₂-VASc vascular disease', SCORE(60,'M',{af_vascular:true}), 1);
T('CHA₂DS₂-VASc maximum female score', SCORE(80,'F',{af_hf:true,af_htn:true,af_dm:true,aprior:true,af_vascular:true}), 9);
T('CHA₂DS₂-VASc missing age', SCORE(null,'M'), null);
T('CHA₂DS₂-VASc missing sex', SCORE(60,null), null);


console.log('\n— CHA₂DS₂-VASc → existing ASRA Table 3 screen —');
const AUTO_RISK = (age, sex, factors={}) => {
  const c = globalThis.INTERVALLO_ENGINE.computeCHA2DS2VASc(age, sex, factors);
  if (!c) return 'MISSING';
  const r = globalThis.INTERVALLO_ENGINE.assessRisk('af', Object.assign({}, factors, {
    chads: c.score,
    aprior: !!factors.aprior
  }));
  return r.gap ? 'GAP' : r.missing ? 'MISSING' : r.level;
};
T('automatic score 7 maps to high', AUTO_RISK(75,'M',{aprior:true,af_hf:true,af_htn:true,af_dm:true}), 'high');
T('automatic score 6 maps to moderate', AUTO_RISK(70,'M',{aprior:true,af_hf:true,af_htn:true,af_dm:true}), 'moderate');
T('automatic score 1 maps to low without prior stroke', AUTO_RISK(70,'M'), 'low');
T('recent stroke remains high-risk override', AUTO_RISK(60,'M',{astroke:true}), 'high');
T('prior stroke with score 1–4 remains unclassified by existing table', AUTO_RISK(60,'M',{aprior:true}), 'GAP');

console.log(`\nTOTALE: ${pass} passati, ${fail} falliti\n`);
process.exit(fail?1:0);
