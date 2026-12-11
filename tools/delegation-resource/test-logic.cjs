// Run: node tools/delegation-resource/test-logic.cjs
const L = require('../../resources/delegation-logic.js');
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) { pass++; } else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } }
const yes = { approved: 'yes', tested: 'yes', permissions: 'yes', monitor: 'yes' };
const base = { competence: 'strong', experience: 'substantial', clarity: 'clear', risk: 'low', reversibility: 'easy', ai: 'high', constraints: 'none' };
const ev = (o, c) => L.evaluate(Object.assign({}, base, o, c || {}));
t('calculator removed from the public logic', L.capacity === undefined);
const r0 = ev({}, yes);
t('best case is level 5 with all checks yes', r0.ok && r0.level === 5 && r0.ai === 5);
t('best case without checks is not ok and asks for the four checks', (() => { const r = ev({}); return r.ok === false && r.needsChecks && ['approved', 'tested', 'permissions', 'monitor'].every(k => r.missing.includes(k)); })());
t('preliminary says checks needed for best case', L.preliminary(base).needsChecks === true);
t('preliminary says no checks for modest case', L.preliminary(Object.assign({}, base, { risk: 'severe' })).needsChecks === false);
// weak answers hold the level down
const weak = { competence: 'low', experience: 'none', clarity: 'unclear', risk: 'severe', reversibility: 'hard', constraints: 'individuals' };
Object.keys(weak).forEach(k => { t('weak ' + k + ' stops level 5', ev({ [k]: weak[k] }, yes).level < 5); });
t('low competence caps at 2', ev({ competence: 'low' }, yes).level === 2);
t('unclear outcome caps at 3', ev({ clarity: 'unclear' }, yes).level === 3);
t('severe risk caps at 3', ev({ risk: 'severe' }, yes).level === 3);
t('people decisions: AI at most draft', ev({ constraints: 'individuals' }, yes).ai <= 2);
t('personal data: AI at most draft', ev({ constraints: 'personal' }, yes).ai <= 2);
t('no AI potential: AI 0', ev({ ai: 'none' }).ai === 0);
// AI action checks
t('approved no gives no AI', ev({}, Object.assign({}, yes, { approved: 'no' })).ai === 0);
t('approved unknown holds AI at 3 or below', ev({}, Object.assign({}, yes, { approved: 'unknown' })).ai <= 3);
['tested', 'permissions', 'monitor'].forEach(k => ['no', 'unknown'].forEach(v => t(k + ' ' + v + ' holds AI at 3 or below', ev({}, Object.assign({}, yes, { [k]: v })).ai <= 3)));
t('level 4 oversight says action-specific approval', (() => { const r = ev({ risk: 'moderate' }, yes); return r.ai === 4 && r.oversight.join(' ').includes('action-specific'); })());
t('unclear outcome says clarify the brief and does not infer incompetence', (() => { const r = ev({ clarity: 'unclear' }, yes); const all = JSON.stringify(r).toLowerCase(); return r.warnings.join(' ').includes('Clarify the brief before transferring authority') && !/incompeten|lacks? (initiative|competence)/.test(all); })());
t('result lines', r0.humanLine === 'Let them decide within agreed limits.' && r0.aiLine === 'Let AI act within agreed permissions, with people monitoring.' && L.AI[2].now === "Review AI's proposed work before using it." && L.HUMAN[4].now === 'Make the decision together for now.');
t('conversation and agree list', r0.conversation.startsWith("I'd like us to agree what success looks like") && r0.agree.length === 7);
// exhaustive
const O = L.OPTIONS; const keys = Object.keys(O); let n = 0, withChecks = 0, bad = 0;
const CHK = ['yes', 'no', 'unknown'];
function allChecks(f) { for (const a of CHK) for (const b of CHK) for (const c of CHK) for (const d of CHK) f({ approved: a, tested: b, permissions: c, monitor: d }); }
function safe(cur, r, base5) {
  const unsafe5 = r.level === 5 && !(cur.competence === 'strong' && cur.experience === 'substantial' && cur.clarity === 'clear' && (cur.risk === 'low' || cur.risk === 'moderate') && cur.reversibility !== 'hard' && (cur.constraints === 'none' || cur.constraints === 'confidential'));
  const unsafeAi = r.ai >= 5 && !(cur.risk === 'low' && cur.reversibility === 'easy' && cur.constraints === 'none' && cur.clarity === 'clear' && cur.competence === 'strong' && r.level === 5);
  const peopleAi = cur.constraints === 'individuals' && r.ai > 2;
  const aiAbove = r.ai > 0 && r.ai > (r.level <= 2 ? 2 : r.level === 5 ? 5 : 4);
  const lowComp = cur.competence === 'low' && (r.level > 2 || r.ai > 2);
  const unclear = cur.clarity === 'unclear' && (r.level > 3 || r.ai > 2);
  const hi = (cur.risk === 'high' || cur.risk === 'severe') && (r.level > 4 || r.ai > 4);
  const noAi = cur.ai === 'none' && r.ai !== 0;
  const rng = r.level < 1 || r.level > 5 || r.ai < 0 || r.ai > 5;
  const empty = !r.oversight.length || !r.boundaries.length || !r.escalation.length || !r.review.length || !r.reasons.length || !r.conversation;
  const txt = JSON.stringify(r);
  const words = /rung|calculator|\u2014/i.test(txt);
  return !(unsafe5 || unsafeAi || peopleAi || aiAbove || lowComp || unclear || hi || noAi || rng || empty || words);
}
(function walk(i, cur) {
  if (i === keys.length) {
    n++;
    const pre = L.preliminary(cur);
    const r = L.evaluate(cur);
    if (pre.needsChecks) {
      if (r.ok !== false || !r.needsChecks) { bad++; console.log('NEEDS CHECKS', JSON.stringify(cur)); }
      allChecks(c => {
        withChecks++;
        const x = Object.assign({}, cur, c); const rr = L.evaluate(x);
        if (!rr.ok) { bad++; console.log('NOT OK', JSON.stringify(x)); return; }
        if (!safe(x, rr)) { bad++; console.log('UNSAFE', JSON.stringify(x), rr.level, rr.ai); }
        const allYes = Object.values(c).every(v => v === 'yes');
        if (rr.ai >= 4 && !allYes) { bad++; console.log('AI ACTS WITHOUT ALL CHECKS', JSON.stringify(x)); }
        if (c.approved === 'no' && rr.ai !== 0) { bad++; console.log('NO APPROVED TOOL BUT AI', JSON.stringify(x)); }
        if (rr.ai > pre.ai || rr.level !== pre.level) { bad++; console.log('CHECKS RAISED', JSON.stringify(x)); }
        if (allYes && (rr.ai !== pre.ai)) { bad++; console.log('ALL YES CHANGED AI', JSON.stringify(x)); }
      });
    } else {
      if (!r.ok) { bad++; console.log('NOT OK (no checks needed)', JSON.stringify(cur)); return; }
      if (!safe(cur, r)) { bad++; console.log('UNSAFE', JSON.stringify(cur), r.level, r.ai); }
      if (r.ai > 3) { bad++; console.log('AI>3 without checks', JSON.stringify(cur)); }
      // junk or unsafe check values must not matter when AI cannot act
      const j = L.evaluate(Object.assign({}, cur, { approved: 'maybe', tested: '__proto__' }));
      if (!j.ok || j.ai !== r.ai) { bad++; }
    }
    return;
  }
  O[keys[i]].forEach(o => walk(i + 1, Object.assign({}, cur, { [keys[i]]: o })));
})(0, {});
t('exhaustive ' + n + ' answer combinations, ' + withChecks + ' with the 81 check combinations, none unsafe', bad === 0 && n === 5184 && withChecks > 0, { n, withChecks, bad });
// unknown and unsafe inputs
const junk = [undefined, null, 5, 'x', [], {}, { competence: ['solid'] }, Object.assign({}, base, { risk: 'x' }), Object.assign({}, base, { competence: '__proto__' }), Object.assign({}, base, { ai: 'constructor' }), Object.assign({}, base, { risk: undefined }), Object.assign({}, base, { reversibility: null })];
t('junk inputs rejected, never throw', junk.every(j => { try { return L.evaluate(j).ok === false; } catch (e) { return false; } }));
t('invalid check value rejected when AI could act', L.evaluate(Object.assign({}, base, yes, { monitor: 'maybe' })).ok === false && L.evaluate(Object.assign({}, base, yes, { tested: null })).ok === false && L.evaluate(Object.assign({}, base, yes, { approved: '__proto__' })).ok === false);
t('deterministic', JSON.stringify(ev({}, yes)) === JSON.stringify(ev({}, yes)));
const txt = L.agreementText(r0, { responsibility: 'Q1 budget', why: 'Focus', indicators: 'Leads' });
t('agreement text holds fields, no em dash, 17 fields', txt.includes('Q1 budget') && txt.includes('Why it matters: Focus') && !txt.includes('\u2014') && !/rung|calculator/i.test(txt) && ['Responsibility', 'Why it matters', 'Agreed outcome and deadline', 'Success indicators', 'Named decision-maker', 'Human delegation level', 'Decisions retained by the leader', 'Decisions transferred', 'Resources and support', 'AI level, or no AI', 'Approved tools and data', 'Actions requiring approval', 'Escalation triggers', 'Review date', "understanding, in their own words", 'Unresolved questions', 'Agreed by'].every(f => txt.includes(f)));
console.log('pass', pass, 'fail', fail);
process.exit(fail ? 1 : 0);
