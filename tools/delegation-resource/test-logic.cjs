// Run: node tools/delegation-resource/test-logic.cjs
const L = require('../../resources/delegation-logic.js');
let pass = 0, fail = 0;
function t(name, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } }
const base = { competence: 'strong', experience: 'substantial', clarity: 'clear', risk: 'low', reversibility: 'easy', ai: 'high', constraints: 'none' };
const r0 = L.evaluate(base);
t('best case is level 5', r0.ok && r0.level === 5);
t('best case AI level 5 allowed only with human 5', r0.ai === 5);
// every single weak answer holds the level down
const weak = { competence: 'low', experience: 'none', clarity: 'unclear', risk: 'severe', reversibility: 'hard', constraints: 'individuals' };
Object.keys(weak).forEach(k => { const r = L.evaluate(Object.assign({}, base, { [k]: weak[k] })); t('weak ' + k + ' stops level 5', r.level < 5); });
t('low competence caps at 2', L.evaluate(Object.assign({}, base, { competence: 'low' })).level === 2);
t('unclear outcome caps at 3', L.evaluate(Object.assign({}, base, { clarity: 'unclear' })).level === 3);
t('high risk never level 5', L.evaluate(Object.assign({}, base, { risk: 'high' })).level <= 4);
t('severe risk caps at 3', L.evaluate(Object.assign({}, base, { risk: 'severe' })).level === 3);
t('irreversible never level 5', L.evaluate(Object.assign({}, base, { reversibility: 'hard' })).level <= 4);
t('people decisions: AI at most draft', L.evaluate(Object.assign({}, base, { constraints: 'individuals' })).ai <= 2);
t('personal data: AI at most draft', L.evaluate(Object.assign({}, base, { constraints: 'personal' })).ai <= 2);
t('no AI potential: AI 0', L.evaluate(Object.assign({}, base, { ai: 'none' })).ai === 0);
t('low competence: AI at most draft', L.evaluate(Object.assign({}, base, { competence: 'low' })).ai <= 2);
// exhaustive: no input combination yields autonomous AI or level 5 unsafely
const O = L.OPTIONS; const keys = Object.keys(O); let n = 0, bad = 0;
(function walk(i, cur) {
  if (i === keys.length) {
    n++; const r = L.evaluate(cur);
    if (!r.ok) { bad++; return; }
    const unsafe5 = r.level === 5 && !(cur.competence === 'strong' && cur.experience === 'substantial' && cur.clarity === 'clear' && (cur.risk === 'low' || cur.risk === 'moderate') && cur.reversibility !== 'hard' && (cur.constraints === 'none' || cur.constraints === 'confidential'));
    const unsafeAi = r.ai >= 5 && !(cur.risk === 'low' && cur.reversibility === 'easy' && cur.constraints === 'none' && cur.clarity === 'clear' && cur.competence === 'strong' && r.level === 5);
    const peopleAi = cur.constraints === 'individuals' && r.ai > 2;
    const aiAbove = r.ai > 0 && r.ai > (r.level <= 2 ? 2 : r.level === 5 ? 5 : 4);
    const lowComp = cur.competence === 'low' && (r.level > 2 || r.ai > 2);
    const unclear = cur.clarity === 'unclear' && (r.level > 3 || r.ai > 2);
    const hi = (cur.risk === 'high' || cur.risk === 'severe') && (r.level > 4 || r.ai > 4);
    if (unsafe5 || unsafeAi || peopleAi || aiAbove || lowComp || unclear || hi) { bad++; console.log('UNSAFE', JSON.stringify(cur), r.level, r.ai); }
    if (r.level < 1 || r.level > 5 || r.ai < 0 || r.ai > 5) { bad++; }
    if (!r.oversight.length || !r.boundaries.length || !r.escalation.length || !r.review.length) { bad++; }
    return;
  }
  O[keys[i]].forEach(o => walk(i + 1, Object.assign({}, cur, { [keys[i]]: o })));
})(0, {});
t('exhaustive ' + n + ' combinations, none unsafe', bad === 0 && n === 4 * 3 * 3 * 4 * 3 * 3 * 4);
t('missing input rejected', L.evaluate({}).ok === false && L.evaluate(Object.assign({}, base, { risk: 'x' })).ok === false);
// determinism
t('deterministic', JSON.stringify(L.evaluate(base)) === JSON.stringify(L.evaluate(Object.assign({}, base))));
// agreement text carries no em dash and holds fields
const txt = L.agreementText(r0, { responsibility: 'Q1 budget' });
t('agreement text', txt.includes('Q1 budget') && !txt.includes('—'));
// calculator
const c = L.capacity({ executives: 5, hours: 4, weeks: 46, rate: 150, share: 30, receiverRate: 60, implementation: 5000, oversight: 2000 });
t('calc hours', Math.abs(c.hours - 276) < 1e-9);
t('calc days', Math.abs(c.days - 34.5) < 1e-9);
t('calc gross', Math.abs(c.gross - 41400) < 1e-6);
t('calc net', Math.abs(c.net - (41400 - 16560 - 5000 - 2000)) < 1e-6);
t('calc rejects bad', L.capacity({ executives: -1, hours: 4, weeks: 46, rate: 1, share: 30 }).ok === false && L.capacity({ executives: 1, hours: 4, weeks: 60, rate: 1, share: 30 }).ok === false && L.capacity({ executives: 1, hours: 4, weeks: 46, rate: 1, share: 130 }).ok === false);
console.log('pass', pass, 'fail', fail);
process.exit(fail ? 1 : 0);
