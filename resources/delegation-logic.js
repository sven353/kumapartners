/* Five Levels of Delegation in the Age of AI: decision logic.
 *
 * Deterministic rules, no scores and no weights. Every answer sets a ceiling on the
 * delegation level. The suggested level is the lowest ceiling, so one weak answer
 * (low competence, unclear outcome, high risk, irreversible decision, regulated data)
 * always holds the level down. Nothing is sent or stored. The rules are documented in
 * tools/delegation-resource/DECISION-LOGIC.md and tested by tools/delegation-resource/test-logic.cjs.
 *
 * This is a practical decision aid by Kuma Partners. It is not a validated psychological
 * or organisational assessment.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.FiveLevels = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var HUMAN = [
    null,
    { n: 1, name: 'Direct', line: 'I decide. You execute.' },
    { n: 2, name: 'Explain', line: 'I decide and explain why.' },
    { n: 3, name: 'Consult', line: 'You advise. I decide.' },
    { n: 4, name: 'Co-decide', line: 'We decide together.' },
    { n: 5, name: 'Delegate', line: 'You decide and act within agreed boundaries.' }
  ];
  var AI = [
    { n: 0, name: 'No AI', line: 'AI is not used for this responsibility.' },
    { n: 1, name: 'Assist', line: 'AI performs a clearly defined task.' },
    { n: 2, name: 'Draft', line: 'AI prepares an output for human review.' },
    { n: 3, name: 'Recommend', line: 'AI evaluates alternatives and recommends a course of action.' },
    { n: 4, name: 'Execute with approval', line: 'AI prepares or executes an action after human authorisation.' },
    { n: 5, name: 'Execute within boundaries', line: 'AI runs authorised workflows within defined permissions, monitoring and escalation rules.' }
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
    competence: 'competence for this responsibility',
    experience: 'experience with this responsibility',
    clarity: 'clarity of the expected outcome',
    risk: 'consequence of a wrong decision',
    reversibility: 'reversibility',
    constraints: 'confidentiality or regulatory constraints',
    ai: 'potential for AI assistance'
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

  function evaluate(inputs) {
    var missing = valid(inputs);
    if (missing.length) { return { ok: false, missing: missing }; }

    /* Human delegation level: the lowest ceiling wins. */
    var caps = Object.keys(H_CAP).map(function (k) { return { key: k, cap: H_CAP[k][inputs[k]] }; });
    var level = Math.min.apply(null, caps.map(function (c) { return c.cap; }));
    var binding = caps.filter(function (c) { return c.cap === level; }).map(function (c) { return c.key; });

    level = Math.max(1, level);

    /* AI delegation level: the lowest ceiling wins, then it cannot outrun the human level. */
    var aCaps = Object.keys(A_CAP).map(function (k) { return { key: k, cap: A_CAP[k][inputs[k]] }; });
    var ai = Math.min.apply(null, aCaps.map(function (c) { return c.cap; }));
    var aiBinding = aCaps.filter(function (c) { return c.cap === ai; }).map(function (c) { return c.key; });
    var humanCapOnAi = level <= 2 ? 2 : (level === 5 ? 5 : 4);
    if (ai > humanCapOnAi) { ai = humanCapOnAi; aiBinding = ['human-level']; }
    /* Level 5 AI also needs a clear, low-risk, reversible, unconstrained task and a Level 5 human owner. */
    if (ai === 5 && !(inputs.risk === 'low' && inputs.reversibility === 'easy' && inputs.constraints === 'none' &&
      inputs.clarity === 'clear' && inputs.competence === 'strong' && level === 5)) { ai = 4; aiBinding = ['conditions']; }
    /* Decisions about individuals are never fully automated. */
    if (inputs.constraints === 'individuals' && ai > 2) { ai = 2; aiBinding = ['constraints']; }
    if (inputs.ai === 'none') { ai = 0; aiBinding = ['ai']; }

    var lifts = liftConditions(inputs, level);
    var warnings = [];
    if (inputs.clarity === 'unclear') { warnings.push('Clarify the expected outcome before anything is delegated.'); }
    if (inputs.competence === 'low' || inputs.experience === 'none') { warnings.push('Plan active support and early checks. The person needs to be able to say when they are unsure.'); }
    if (inputs.constraints === 'personal') { warnings.push('Check data protection and sector rules with your data protection or legal contact before any AI is used.'); }
    if (inputs.constraints === 'individuals') { warnings.push('Decisions about people stay with accountable humans. Do not let AI make or rank decisions on hiring, evaluation, pay or access without human review and a compliance check.'); }
    if (inputs.risk === 'severe' || inputs.reversibility === 'hard') { warnings.push('Keep the final decision with a named senior person.'); }

    return {
      ok: true,
      level: level,
      levelInfo: HUMAN[level],
      binding: binding,
      ai: ai,
      aiInfo: AI[ai],
      aiBinding: aiBinding,
      warnings: warnings,
      lifts: lifts,
      reasons: reasons(inputs, level, binding),
      oversight: oversight(inputs, level, ai),
      boundaries: boundaries(inputs, level, ai),
      escalation: escalation(inputs, level, ai),
      review: review(inputs, level, ai)
    };
  }

  function reasons(inputs, level, binding) {
    var out = [];
    if (level === 5) {
      out.push('Every answer allows Level 5: strong competence, substantial experience, a clear outcome, no more than moderate risk, a decision that can be reversed and no personal-data or people-decision constraint.');
    } else {
      binding.forEach(function (k) {
        out.push('Your answer on ' + LABEL[k] + ' (' + WORDS[k][inputs[k]] + ') limits this to ' + HUMAN[level].name + '.');
      });
    }
    out.push('This is the highest level your answers support, not a target. Appropriate autonomy is the aim, not maximum autonomy.');
    return out;
  }

  function liftConditions(inputs, level) {
    var out = [];
    if (level >= 5) { return ['You are already at the highest level. Keep the boundaries and reviews in place.']; }
    var next = level + 1;
    Object.keys(H_CAP).forEach(function (k) {
      if (H_CAP[k][inputs[k]] < next) {
        var opts = OPTIONS[k];
        var better = opts.filter(function (o) { return H_CAP[k][o] >= next; })[0];
        var hint = {
          competence: 'Build competence for this specific responsibility, for example through shadowing, a first supervised cycle or coaching.',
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
    if (ai === 2) { out.push('A named person reviews every AI draft against the source material before it leaves the team. Record who reviewed it.'); }
    if (ai === 3) { out.push('A named person tests the AI recommendation against at least one alternative and the underlying data. The person decides and records the reasons, including where they disagree with the AI.'); }
    if (ai === 4) { out.push('A named person approves each action before it is executed. Approval is recorded. The approver must be able to understand and stop the action.'); }
    if (ai === 5) { out.push('A named person owns the workflow, monitors it on a fixed cycle and can stop it at any time. Logs are kept and sampled.'); }
    if (inputs.competence === 'low' || inputs.competence === 'developing') { out.push('Pair the person with someone who can verify AI output in this area. AI should not stand in for competence the person does not yet have.'); }
    if (inputs.constraints === 'confidential' || inputs.constraints === 'personal') { out.push('Use only approved tools and approved data sources. Do not paste confidential or personal data into tools that have not been approved.'); }
    if (inputs.constraints === 'individuals') { out.push('A human reviews and owns every decision about an individual. The affected person can ask for a human explanation.'); }
    if (!lowAi && (inputs.risk === 'high' || inputs.risk === 'severe')) { out.push('Because the consequence of an error is ' + inputs.risk + ', add a second reviewer before any action is taken.'); }
    return out;
  }

  var BOUNDARY_BY_LEVEL = {
    1: ['The leader sets the instructions, the expected outcome, the method where it matters and the deadline.', 'The team member does not change the approach without asking.'],
    2: ['The leader sets the decision and explains the reasoning, the context and the constraints.', 'The team member can ask questions and flag concerns before work starts.'],
    3: ['The leader asks for recommendations and alternatives by an agreed date.', 'The team member advises. The leader decides and tells the person what was decided and why.'],
    4: ['Both parties agree the options and the decision. If they cannot agree by the agreed date, the leader decides.', 'The team member owns preparing the options and executing the agreed decision.'],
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
      'Something happens that neither party expected when the boundaries were agreed.'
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

  /* Plain-text agreement from a result and the free-text fields. */
  function agreementText(result, fields) {
    function f(v, d) { return (v && String(v).trim()) || d; }
    var lines = [];
    lines.push('EXECUTIVE DELEGATION AGREEMENT');
    lines.push('Kuma Partners · www.kuma.partners/resources/five-levels-of-delegation/');
    lines.push('');
    lines.push('Responsibility: ' + f(fields && fields.responsibility, '[describe the responsibility or decision]'));
    lines.push('Expected outcome: ' + f(fields && fields.outcome, '[describe the outcome and success indicators]'));
    lines.push('Decision owner: ' + f(fields && fields.owner, '[name]'));
    lines.push('Delegated by: ' + f(fields && fields.leader, '[name]'));
    lines.push('Delegation level: ' + result.level + ' ' + result.levelInfo.name + ' (' + result.levelInfo.line + ')');
    lines.push('Permitted AI use: ' + (result.ai === 0 ? 'None' : 'Level ' + result.ai + ' ' + result.aiInfo.name + ' at most (' + result.aiInfo.line + ')'));
    lines.push('');
    lines.push('Boundaries');
    result.boundaries.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Human oversight');
    result.oversight.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Escalate when');
    result.escalation.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Review');
    result.review.forEach(function (b) { lines.push('- ' + b); });
    lines.push('');
    lines.push('Ultimate accountability stays with the leader who delegates. AI supports the work and does not hold accountability.');
    lines.push('');
    lines.push('Agreed by: ______________________   ______________________');
    lines.push('Date: ______________________');
    lines.push('');
    lines.push('Practical decision aid by Kuma Partners. Not a validated psychological or organisational assessment. Not legal advice.');
    return lines.join('\n');
  }

  /* Calculator. All inputs are the user's own assumptions. Returns numbers, never promises. */
  function capacity(i) {
    function num(v) { v = Number(v); return isFinite(v) && v >= 0 ? v : NaN; }
    var n = num(i.executives), h = num(i.hours), w = num(i.weeks), r = num(i.rate), p = num(i.share);
    var recv = num(i.receiverRate), impl = num(i.implementation), ongoing = num(i.oversight);
    if (isNaN(n) || isNaN(h) || isNaN(w) || isNaN(r) || isNaN(p)) { return { ok: false }; }
    if (p > 100 || w > 52 || h > 80) { return { ok: false, range: true }; }
    if (isNaN(recv)) { recv = 0; } if (isNaN(impl)) { impl = 0; } if (isNaN(ongoing)) { ongoing = 0; }
    var hours = n * h * w * (p / 100);
    var gross = hours * r;
    var transfer = hours * recv;
    var net = gross - transfer - impl - ongoing;
    return { ok: true, hours: hours, days: hours / 8, gross: gross, transfer: transfer, implementation: impl, oversight: ongoing, net: net };
  }

  return { HUMAN: HUMAN, AI: AI, OPTIONS: OPTIONS, evaluate: evaluate, agreementText: agreementText, capacity: capacity };
}));
