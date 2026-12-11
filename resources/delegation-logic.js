/* Five Levels of Delegation in the Age of AI: decision logic.
 *
 * Deterministic rules, no scores and no weights. Every answer sets a ceiling on the
 * delegation level. The suggested level is the lowest ceiling, so one weak answer
 * (low readiness, unclear outcome, high risk, irreversible decision, regulated data)
 * always holds the level down. Nothing is sent or stored. The rules are documented in
 * tools/delegation-resource/DECISION-LOGIC.md and tested by tools/delegation-resource/test-logic.cjs.
 *
 * AI action checks: when the answers would allow AI to act (Level 4 or 5), four further
 * checks apply: approved tool, tested for this task, permissions defined, ability to
 * monitor and stop. A "no" on the approved tool means no AI for now. Any other answer
 * that is not "yes" (including "unknown") holds AI at Level 3 or below.
 *
 * This is a practical decision aid by Kuma Partners. It is not a validated psychological
 * or organisational assessment and not a compliance determination.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.FiveLevels = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var HUMAN = [
    null,
    { n: 1, name: 'Direct', line: 'I decide. You carry it out.', now: 'Decide, and give clear instructions for now.' },
    { n: 2, name: 'Explain', line: 'I decide and explain why.', now: 'Decide and explain your reasoning for now.' },
    { n: 3, name: 'Consult', line: 'I ask for your views, then decide.', now: 'Ask for views, then decide, for now.' },
    { n: 4, name: 'Co-decide', line: 'We decide together.', now: 'Make the decision together for now.' },
    { n: 5, name: 'Delegate', line: 'You decide within agreed limits.', now: 'Let them decide within agreed limits.' }
  ];
  var AI = [
    { n: 0, name: 'No AI', line: 'AI is not used for this responsibility.', now: 'Do not use AI for this for now.' },
    { n: 1, name: 'Assist', line: 'AI helps with part of the work. A person checks the result.', now: 'Use AI to help with part of the work and check the result.' },
    { n: 2, name: 'Draft', line: 'AI prepares a proposed deliverable. A person approves it.', now: 'Review AI\'s proposed work before using it.' },
    { n: 3, name: 'Recommend', line: 'AI compares options. A person makes the decision.', now: 'Let AI compare options and decide yourself.' },
    { n: 4, name: 'Act with approval', line: 'AI acts only after a person authorises the action.', now: 'Let AI act only after a person authorises each action.' },
    { n: 5, name: 'Act within agreed limits', line: 'AI acts independently within permissions. People monitor and intervene.', now: 'Let AI act within agreed permissions, with people monitoring.' }
  ];

  /* Allowed answers, in order. Anything else is rejected. */
  var OPTIONS = {
    competence: ['low', 'developing', 'solid', 'strong'],
    experience: ['none', 'some', 'substantial'],
    clarity: ['unclear', 'partly', 'clear'],
    risk: ['low', 'moderate', 'high', 'severe'],
    reversibility: ['easy', 'effort', 'hard'],
    ai: ['none', 'some', 'high'],
    constraints: ['none', 'confidential', 'personal', 'individuals']
  };
  /* Checks that apply only when AI could act (Level 4 or 5). */
  var CHECKS = ['approved', 'tested', 'permissions', 'monitor'];
  var CHECK_OPTIONS = ['yes', 'no', 'unknown'];
  var CHECK_LABEL = {
    approved: 'Is the AI system approved for this use in your organisation?',
    tested: 'Has it been tested for this specific task?',
    permissions: 'Are its permissions and access defined?',
    monitor: 'Can people monitor it and stop it at any time?'
  };

  /* Ceiling tables. Each value is the highest human level (H) or AI level (A) the answer allows. */
  var H_CAP = {
    competence: { low: 2, developing: 3, solid: 4, strong: 5 },
    experience: { none: 3, some: 4, substantial: 5 },
    clarity: { unclear: 3, partly: 4, clear: 5 },
    risk: { low: 5, moderate: 5, high: 4, severe: 3 },
    reversibility: { easy: 5, effort: 5, hard: 4 },
    constraints: { none: 5, confidential: 5, personal: 4, individuals: 4 }
  };
  var A_CAP = {
    competence: { low: 2, developing: 3, solid: 4, strong: 5 },
    clarity: { unclear: 2, partly: 3, clear: 5 },
    risk: { low: 5, moderate: 4, high: 4, severe: 3 },
    reversibility: { easy: 5, effort: 4, hard: 3 },
    ai: { none: 0, some: 3, high: 5 },
    constraints: { none: 5, confidential: 4, personal: 2, individuals: 2 }
  };

  var LABEL = {
    competence: 'how ready the person is to take this on',
    experience: 'their experience with this responsibility',
    clarity: 'how clear the outcome is',
    risk: 'what happens if the decision is wrong',
    reversibility: 'how easily the decision could be reversed',
    constraints: 'sensitive information or regulated decisions',
    ai: 'how useful AI could be'
  };
  var WORDS = {
    competence: { low: 'low', developing: 'still developing', solid: 'solid', strong: 'strong' },
    experience: { none: 'none yet', some: 'some', substantial: 'substantial' },
    clarity: { unclear: 'unclear', partly: 'partly clear', clear: 'clear' },
    risk: { low: 'low', moderate: 'moderate', high: 'high', severe: 'severe' },
    reversibility: { easy: 'easy to reverse', effort: 'reversible with effort', hard: 'hard or impossible to reverse' },
    constraints: { none: 'none', confidential: 'confidential business information', personal: 'personal data or a regulated activity', individuals: 'decisions about individuals (hiring, evaluation, pay, access)' }
  };

  function valid(inputs) {
    var missing = [];
    Object.keys(OPTIONS).forEach(function (k) {
      if (!inputs || OPTIONS[k].indexOf(inputs[k]) === -1) { missing.push(k); }
    });
    return missing;
  }

  function humanLevel(inputs) {
    var caps = Object.keys(H_CAP).map(function (k) { return { key: k, cap: H_CAP[k][inputs[k]] }; });
    var level = Math.min.apply(null, caps.map(function (c) { return c.cap; }));
    var binding = caps.filter(function (c) { return c.cap === level; }).map(function (c) { return c.key; });
    return { level: Math.max(1, level), binding: binding };
  }

  /* AI level before the action checks. */
  function aiBase(inputs, level) {
    var aCaps = Object.keys(A_CAP).map(function (k) { return { key: k, cap: A_CAP[k][inputs[k]] }; });
    var ai = Math.min.apply(null, aCaps.map(function (c) { return c.cap; }));
    var aiBinding = aCaps.filter(function (c) { return c.cap === ai; }).map(function (c) { return c.key; });
    var humanCapOnAi = level <= 2 ? 2 : (level === 5 ? 5 : 4);
    if (ai > humanCapOnAi) { ai = humanCapOnAi; aiBinding = ['human-level']; }
    if (ai === 5 && !(inputs.risk === 'low' && inputs.reversibility === 'easy' && inputs.constraints === 'none' &&
      inputs.clarity === 'clear' && inputs.competence === 'strong' && level === 5)) { ai = 4; aiBinding = ['conditions']; }
    if (inputs.constraints === 'individuals' && ai > 2) { ai = 2; aiBinding = ['constraints']; }
    if (inputs.ai === 'none') { ai = 0; aiBinding = ['ai']; }
    return { ai: ai, binding: aiBinding };
  }

  /* Used by the page: does the AI level reach 4, so that the action checks must be answered? */
  function preliminary(inputs) {
    var missing = valid(inputs);
    if (missing.length) { return { ok: false, missing: missing }; }
    var h = humanLevel(inputs);
    var a = aiBase(inputs, h.level);
    return { ok: true, level: h.level, ai: a.ai, needsChecks: a.ai >= 4 };
  }

  function evaluate(inputs) {
    var missing = valid(inputs);
    if (missing.length) { return { ok: false, missing: missing }; }

    var h = humanLevel(inputs);
    var level = h.level, binding = h.binding;
    var a = aiBase(inputs, level);
    var ai = a.ai, aiBinding = a.binding;
    var needsChecks = ai >= 4;
    var checks = {};
    var checkNotes = [];

    if (needsChecks) {
      var bad = CHECKS.filter(function (c) { return !inputs || CHECK_OPTIONS.indexOf(inputs[c]) === -1; });
      if (bad.length) { return { ok: false, missing: bad, needsChecks: true }; }
      CHECKS.forEach(function (c) { checks[c] = inputs[c]; });
      if (inputs.approved === 'no') {
        ai = 0; aiBinding = ['approved'];
        checkNotes.push('No approved AI system exists for this use, so the recommendation is no AI for now. Agree an approved tool and its permissions first.');
      } else {
        var notYes = CHECKS.filter(function (c) { return inputs[c] !== 'yes'; });
        if (notYes.length) {
          ai = Math.min(ai, 3); aiBinding = ['checks'];
          notYes.forEach(function (c) {
            checkNotes.push('AI acting on its own is held back until this is confirmed: ' + CHECK_LABEL[c] + ' (' + (inputs[c] === 'no' ? 'no' : 'not known') + ').');
          });
        }
      }
    }

    var lifts = liftConditions(inputs, level);
    var warnings = [];
    if (inputs.clarity === 'unclear') { warnings.push('Clarify the brief before transferring authority. An unclear outcome says nothing about the person.'); }
    if (inputs.competence === 'low' || inputs.experience === 'none') { warnings.push('Plan active support and early checks. The person needs to feel able to say when they are unsure.'); }
    if (inputs.constraints === 'personal') { warnings.push('Check data protection and sector rules with your data protection or legal contact before any AI is used. A product\'s safeguards do not replace your own legal assessment.'); }
    if (inputs.constraints === 'individuals') { warnings.push('Decisions about people stay with accountable humans. Check applicable employment, data protection and AI rules before AI touches hiring, evaluation, pay or access.'); }
    if (inputs.risk === 'severe' || inputs.reversibility === 'hard') { warnings.push('Keep the final decision with a named senior person.'); }

    return {
      ok: true,
      level: level,
      levelInfo: HUMAN[level],
      humanLine: HUMAN[level].now,
      binding: binding,
      ai: ai,
      aiInfo: AI[ai],
      aiLine: AI[ai].now,
      aiBinding: aiBinding,
      needsChecks: needsChecks,
      checks: checks,
      warnings: warnings,
      lifts: lifts,
      reasons: reasons(inputs, level, binding),
      aiReasons: aiReasons(inputs, ai, aiBinding, checkNotes),
      conversation: conversation(),
      agree: agree(),
      oversight: oversight(inputs, level, ai),
      boundaries: boundaries(inputs, level, ai),
      escalation: escalation(inputs, level, ai),
      review: review(inputs, level, ai)
    };
  }

  function reasons(inputs, level, binding) {
    var out = [];
    if (level === 5) {
      out.push('Every answer allows Level 5: strong readiness, substantial experience, a clear outcome, no more than moderate risk, a decision that can be reversed and no personal-data or people-decision constraint.');
    } else {
      binding.forEach(function (k) {
        out.push('Your answer on ' + LABEL[k] + ' (' + WORDS[k][inputs[k]] + ') limits this to ' + HUMAN[level].name + ' for now.');
      });
    }
    out.push('This is the highest level your answers support at present. Aim for the right level for the responsibility, not for the highest.');
    return out;
  }

  function aiReasons(inputs, ai, binding, checkNotes) {
    var out = [];
    if (binding[0] === 'ai') { out.push('You said AI would be of little use here, so the recommendation is no AI.'); }
    else if (binding[0] === 'human-level') { out.push('AI is held to the level the human arrangement supports, so that AI does not act with more freedom than the person has.'); }
    else if (binding[0] === 'conditions') { out.push('Acting within agreed limits needs a clear, low-risk, reversible, unconstrained task and a person with full authority. One of these is missing.'); }
    else if (binding[0] === 'constraints') { out.push('Sensitive information or decisions about individuals hold AI at Draft or below until the compliance route is agreed.'); }
    else if (binding[0] === 'approved' || binding[0] === 'checks') { /* explained by the check notes */ }
    else { binding.forEach(function (k) { if (LABEL[k]) { out.push('Your answer on ' + LABEL[k] + ' (' + (WORDS[k] ? WORDS[k][inputs[k]] : inputs[k]) + ') limits AI to ' + AI[ai].name + '.'); } }); }
    checkNotes.forEach(function (n) { out.push(n); });
    if (ai >= 4) { out.push('Level ' + ai + (ai === 4 ? ' needs approval of each specific action, not a general permission.' : ' needs named permissions, monitoring and a way to stop the system.')); }
    return out;
  }

  function conversation() {
    return 'I\'d like us to agree what success looks like, which decisions we make together, where AI may help and when we review the arrangement. What would you need from me to make this work?';
  }
  function agree() {
    return [
      'Purpose and outcome',
      'Decision authority',
      'Resources and support',
      'AI permissions and review',
      'Escalation triggers',
      'Review date',
      'Ask your colleague to describe their understanding in their own words, and invite disagreement'
    ];
  }

  function liftConditions(inputs, level) {
    var out = [];
    if (level >= 5) { return ['You are already at the highest level. Keep the limits and reviews in place.']; }
    var next = level + 1;
    Object.keys(H_CAP).forEach(function (k) {
      if (H_CAP[k][inputs[k]] < next) {
        var opts = OPTIONS[k];
        var better = opts.filter(function (o) { return H_CAP[k][o] >= next; })[0];
        var hint = {
          competence: 'Build readiness for this specific responsibility, for example through shadowing, a first supervised cycle or coaching.',
          experience: 'Let the person run a smaller version of the responsibility first and review what happened together.',
          clarity: 'Write down the expected outcome, the success indicators and the limits of authority.',
          risk: 'Reduce the consequence of an error, for example by splitting the decision or setting a spending cap.',
          reversibility: 'Make the decision reversible, for example through a pilot, a staged commitment or a cancellation window.',
          constraints: 'Agree the data protection and compliance route with the right specialist before moving up.'
        }[k];
        if (better) { out.push(hint); }
        else if (k === 'risk' || k === 'reversibility' || k === 'constraints') { out.push('Not within reach for this answer: ' + LABEL[k] + ' (' + WORDS[k][inputs[k]] + ') keeps the final decision with a senior human.'); }
      }
    });
    return out.length ? out : ['The answers allow the next level in principle. Move up one level at a time and review after each cycle.'];
  }

  function oversight(inputs, level, ai) {
    var out = [];
    var lowAi = ai <= 2;
    if (ai === 0) { out.push('No AI involved, so no AI-specific oversight is needed. The usual review of the delegated work applies.'); }
    if (ai === 1) { out.push('A named person checks every AI output before it is used.'); }
    if (ai === 2) { out.push('A named person reviews and approves every AI draft against the source material before it leaves the team. Record who reviewed it.'); }
    if (ai === 3) { out.push('A named person tests the AI recommendation against at least one alternative and the underlying data. The person decides and records the reasons, including where they disagree with the AI.'); }
    if (ai === 4) { out.push('A named person approves each specific action before it is carried out. The approval is action-specific and recorded. The approver must be able to understand and stop the action.'); }
    if (ai === 5) { out.push('A named person owns the workflow, monitors it regularly and can stop it at any time. Logs are kept and sampled.'); }
    if (inputs.competence === 'low' || inputs.competence === 'developing') { out.push('Pair the person with someone who can verify AI output in this area. AI should not stand in for experience the person is still building.'); }
    if (inputs.constraints === 'confidential' || inputs.constraints === 'personal') { out.push('Use only approved tools and approved data sources. Do not paste confidential or personal data into tools that have not been approved.'); }
    if (inputs.constraints === 'individuals') { out.push('A human reviews and owns every decision about an individual. The affected person can ask for a human explanation.'); }
    if (!lowAi && (inputs.risk === 'high' || inputs.risk === 'severe')) { out.push('Because the consequence of an error is ' + inputs.risk + ', add a second reviewer before any action is taken.'); }
    return out;
  }

  var BOUNDARY_BY_LEVEL = {
    1: ['The leader sets the instructions, the expected outcome, the method where it matters and the deadline.', 'The team member raises questions before changing the approach.'],
    2: ['The leader decides and explains the reasoning, the context and the constraints.', 'The team member can ask questions and flag concerns before work starts.'],
    3: ['The leader asks for recommendations and alternatives by an agreed date.', 'The team member advises. The leader decides and tells the person what was decided and why.'],
    4: ['Both parties agree the options and the decision. If they cannot agree by the agreed date, the tie-break rule agreed in advance applies.', 'The team member prepares the options and carries out the agreed decision.'],
    5: ['The team member decides and acts within an agreed objective, a spending or commitment limit and a time limit.', 'Anything outside the limits is escalated before action, not after.']
  };

  function boundaries(inputs, level, ai) {
    var out = BOUNDARY_BY_LEVEL[level].slice();
    out.push('Financial limit: [to be agreed, in your currency]. Operational limit: [to be agreed].');
    if (ai > 0) { out.push('Permitted AI use: ' + AI[ai].name.toLowerCase() + ' at most. ' + AI[ai].line); }
    if (ai > 0) { out.push('AI may not: send external communications, commit money, change records or decide about individuals without the human approval step above.'); }
    if (inputs.constraints === 'confidential') { out.push('Confidential material stays inside approved tools.'); }
    if (inputs.constraints === 'personal') { out.push('No personal data enters an AI tool until the data protection route is agreed.'); }
    return out;
  }

  function escalation(inputs, level, ai) {
    var out = [
      'The expected outcome or deadline is at risk.',
      'A decision would exceed the agreed financial or operational limit.',
      'Something happens that neither party expected when the limits were agreed.'
    ];
    if (level >= 4) { out.push('Another executive or a key customer or partner is materially affected.'); }
    if (ai > 0) { out.push('An AI output looks wrong, cannot be verified or conflicts with another source.'); }
    if (inputs.risk === 'high' || inputs.risk === 'severe') { out.push('Any sign that the consequence of an error is larger than expected.'); }
    if (inputs.constraints === 'personal' || inputs.constraints === 'individuals') { out.push('Any data protection, discrimination or fairness concern, however small.'); }
    return out;
  }

  function review(inputs, level, ai) {
    var out = [];
    var first = (level >= 4 && inputs.risk === 'low') ? 'every two weeks' : 'weekly';
    out.push('First 30 days: review ' + first + '. Look at the outcome and at how the decisions were made.');
    out.push('Then monthly for a quarter, then quarterly.');
    if (ai > 0) { out.push('Review AI use at each meeting: what it was used for, what it got wrong and what the person changed.'); }
    out.push('Move up one level only after a review shows the outcome was good and the escalation rules worked.');
    out.push('Set a review date now: [date].');
    return out;
  }

  /* Plain-text agreement from a result and the free-text fields. Mirrors the printable agreement. */
  function agreementText(result, fields) {
    function f(v, d) { return (v && String(v).trim()) || d; }
    var x = fields || {};
    var lines = [];
    lines.push('EXECUTIVE DELEGATION AGREEMENT');
    lines.push('Kuma Partners · www.kuma.partners/resources/five-levels-of-delegation/');
    lines.push('');
    lines.push('Responsibility: ' + f(x.responsibility, '[describe the responsibility or decision]'));
    lines.push('Why it matters: ' + f(x.why, '[explain why it matters]'));
    lines.push('Agreed outcome and deadline: ' + f(x.outcome, '[describe the outcome and the deadline]'));
    lines.push('Success indicators: ' + f(x.indicators, '[how will you both know it worked?]'));
    lines.push('Named decision-maker: ' + f(x.owner, '[name]'));
    lines.push('Delegated by: ' + f(x.leader, '[name]'));
    lines.push('Human delegation level: ' + result.level + ' ' + result.levelInfo.name + ' (' + result.levelInfo.line + ')');
    lines.push('Decisions retained by the leader: [list]');
    lines.push('Decisions transferred: [list]');
    lines.push('Resources and support: [time, budget, information, people]');
    lines.push('AI level, or no AI: ' + (result.ai === 0 ? 'No AI' : 'Level ' + result.ai + ' ' + result.aiInfo.name + ' at most (' + result.aiInfo.line + ')'));
    lines.push('Approved tools and data: [list]');
    lines.push('Actions requiring approval: ' + (result.ai >= 4 ? 'Each specific AI action, approved by a named person before it happens.' : '[list, or none]'));
    lines.push('Review date: [date]');
    lines.push('');
    lines.push('Limits');
    result.boundaries.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Human oversight');
    result.oversight.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Escalation triggers');
    result.escalation.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Review');
    result.review.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('The colleague\'s understanding, in their own words: ______________________');
    lines.push('Unresolved questions: ______________________');
    lines.push('');
    lines.push('Ultimate accountability stays with the leader who delegates. The colleague is accountable for decisions within their authority. AI supports the work and does not hold accountability.');
    lines.push('');
    lines.push('Agreed by: ______________________   ______________________');
    lines.push('Date: ______________________');
    lines.push('');
    lines.push('This is a practical starting point, not a validated assessment or compliance determination. Not legal advice. Kuma Partners.');
    return lines.join('\n');
  }

  return { HUMAN: HUMAN, AI: AI, OPTIONS: OPTIONS, CHECKS: CHECKS, CHECK_OPTIONS: CHECK_OPTIONS, CHECK_LABEL: CHECK_LABEL,
    preliminary: preliminary, evaluate: evaluate, agreementText: agreementText };
}));
