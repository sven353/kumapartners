// Impact Pulse and constellr debrief: alert email for Sven.
//
// Pure functions, no network and no environment access, so they can be tested on their own.
//   PULSE_FORMS                      form names this alert covers
//   buildPulseAlert(formName, fields) -> { subject, html, text } or { error }

import { esc, oneLine } from './scan-emails.mjs';

export const PULSE_FORMS = {
  'impact-pulse-v1': 'Impact Pulse',
  'constellr-debrief-v6': 'constellr debrief',
  'norrsken-offsite-2027': 'Founders offsite application',
  'norrsken-future-interest-2027': 'Founders offsite future dates',
  'norrsken-community-v1': 'Founders offsite (old January form)',
  'norrsken-community-worksheet-v1': 'Founders worksheet',
  'norrsken-community-call-v1': 'Founders call request'
};

export const OFFSITE_FORM = 'norrsken-offsite-2027';
export const FUTURE_FORM = 'norrsken-future-interest-2027';
export const WORKSHEET_FORM = 'norrsken-community-worksheet-v1';
export const CALL_FORM = 'norrsken-community-call-v1';

// Never shown in the alert: plumbing and honeypots.
const HIDDEN = new Set(['form-name', 'bot-field', 'company_tax_id', 'Submission Timestamp', 'Price tier shown', 'Rate shown', 'Consent timestamp', 'ip', 'user_agent', 'referrer']);

const PUBLISH_WORDS = 'Permission: publish my words';
const PUBLISH_NAME = 'Permission: use my name and company';

function clip(v, n) { return oneLine(v).slice(0, n); }
function yes(v) { return oneLine(v) !== ''; }

function npsBand(raw) {
  const n = Number(oneLine(raw));
  if (!Number.isFinite(n) || oneLine(raw) === '') return '';
  return n >= 9 ? 'promoter' : n >= 7 ? 'passive' : 'detractor';
}

export function buildPulseAlert(formName, fields, opts = {}) {
  const label = PULSE_FORMS[formName];
  if (!label) return { error: 'unknown form' };
  const f = fields || {};

  const isOffsite = formName === OFFSITE_FORM;
  const tier = isOffsite ? (opts.tier || '') : '';
  const company = clip(f['Company'] || f['Client Account'], 80) || 'Unknown company';
  const person = clip(f['Executive Name'] || f['Full name'], 80);
  const role = clip(f['Role or Domain'] || f['Role'], 80);
  const engagement = clip(f['Engagement'], 60);
  const subject = clip(label + ': ' + company + (person ? ', ' + person : '') + (role ? ' (' + role + ')' : '') + (engagement ? ', ' + engagement : '') + (tier ? ', ' + tier : ''), 200);

  const publishWords = yes(f[PUBLISH_WORDS]);
  const publishName = yes(f[PUBLISH_NAME]);
  const permission = publishWords
    ? 'You may publish the words from question 7' + (publishName ? ', with name and company.' : ', without a name.')
    : 'No permission to publish. Keep question 7 private.';
  const isWorksheet = formName === WORKSHEET_FORM;
  const isCall = formName === CALL_FORM;
  const isFuture = formName === FUTURE_FORM;
  const topLine = isFuture
    ? 'Future dates interest. Opt-in to hear about new offsite dates only. No application, no admission conversation, no general marketing. Consent recorded: ' + (oneLine(f['Consent timestamp']) || 'time not stated') + '.'
    : isCall
    ? 'Call request, 30 minutes with Sven or Farid. Reply with a time or your booking link.'
    : isWorksheet
    ? 'Copy sent for information. Match it to the registration by email address.'
    : isOffsite
    ? 'Application. Cohort: ' + (oneLine(f['Cohort']) || 'not stated') + '. Topics: ' + (oneLine(f['Priorities']) || 'none') + '. Rate: ' + (tier || 'unknown') + (oneLine(f['Rate shown']) ? ' (the page showed: ' + oneLine(f['Rate shown']) + ')' : '') + '. Next step: write within 48 hours to schedule the one-hour conversation. No invoice before it.'
    : 'Publishing: ' + permission;

  // Order: whatever Netlify stored, minus plumbing and the two permission fields (shown on top).
  const rows = [];
  for (const key of Object.keys(f)) {
    if (HIDDEN.has(key) || key === 'Company' || key === 'Client Account' || key === PUBLISH_WORDS || key === PUBLISH_NAME) continue;
    let value = String(f[key] === null || f[key] === undefined ? '' : f[key]).trim();
    if (value === '') continue;
    if (/NPS/.test(key)) { const band = npsBand(value); if (band) value += ' (' + band + ')'; }
    rows.push([key, value.slice(0, 4000)]);
  }

  const submitted = oneLine(f['Submission Timestamp']);

  const text = [
    label + ' received',
    'Company: ' + company,
    engagement ? 'Engagement: ' + engagement : null,
    '',
    topLine,
    '',
    ...rows.map(([k, v]) => k + ': ' + v),
    submitted ? '' : null,
    submitted ? 'Submitted: ' + submitted : null,
    '',
    'All entries: https://app.netlify.com (Forms, ' + formName + ')'
  ].filter((x) => x !== null).join('\n');

  const tr = ([k, v]) =>
    '<tr><td style="padding:8px 12px 8px 0;vertical-align:top;color:#64748b;font-size:13px;width:38%">' + esc(k) + '</td>' +
    '<td style="padding:8px 0;vertical-align:top;color:#1e293b;font-size:14px;white-space:pre-wrap">' + esc(v) + '</td></tr>';

  const html =
    '<!doctype html><html><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px 28px">' +
    '<p style="margin:0 0 4px;color:#64748b;font-size:12px;letter-spacing:.06em;text-transform:uppercase">' + esc(label) + ' received</p>' +
    '<h1 style="margin:0 0 4px;color:#0B1523;font-size:22px">' + esc(company) + '</h1>' +
    (engagement ? '<p style="margin:0 0 16px;color:#17677B;font-size:14px">' + esc(engagement) + '</p>' : '<p style="margin:0 0 12px"></p>') +
    '<p style="margin:0 0 18px;padding:10px 14px;border-radius:8px;background:' + ((publishWords || isOffsite || isWorksheet || isCall || isFuture) ? '#ecfdf5' : '#f8fafc') + ';color:#1e293b;font-size:14px">' + esc(topLine) + '</p>' +
    '<table role="presentation" style="width:100%;border-collapse:collapse">' + rows.map(tr).join('') + '</table>' +
    (submitted ? '<p style="margin:18px 0 0;color:#94a3b8;font-size:12px">Submitted ' + esc(submitted) + '</p>' : '') +
    '</div></body></html>';

  return { subject, html, text };
}

// Price tier from the time Netlify stored the submission (Spain winter time, UTC+1).
// Early-bird until the end of 31 December 2026, standard afterwards. Payment itself only opens after the one-hour conversation.
export function offsiteTier(createdAt) {
  const t = Date.parse(createdAt || '');
  if (!Number.isFinite(t)) return '';
  if (t <= Date.parse('2026-12-31T23:59:59+01:00')) return 'Early-bird, EUR 2,700 + VAT if paid by 31 December 2026';
  return 'Standard, EUR 3,000 + VAT';
}

// Confirmation for the registrant. Plain and short, no promises beyond the page.
export function buildOffsiteConfirmation(fields, tier) {
  const f = fields || {};
  const first = clip(f['Full name'], 80).split(' ')[0] || 'there';
  const picked = oneLine(f['Cohort']);
  const when = picked.includes('26 to 28 January') ? 'Tuesday 26 to Thursday 28 January 2027 (experienced founders cohort)'
    : picked.includes('9 to 11 February') ? 'Tuesday 9 to Thursday 11 February 2027 (first-time founders cohort)'
    : 'your chosen cohort in January or February 2027';
  const subject = 'Your application for the founders offsite in Tavertet';
  const worksheet = 'https://www.kuma.partners/offsite/norrsken-community/worksheet';
  const lines = [
    'Hello ' + first + ',',
    '',
    'We have your application for the founders offsite at L\'Avenc de Tavertet, ' + when + '. Nothing is charged today.',
    '',
    'We review every application within 48 hours. If it is a fit, we write to you to schedule a one-hour 1:1 conversation with Sven and Farid. It works both ways: you get to see whether the room is right for you. Payment is only possible after that conversation, and we send the invoice then.',
    'Price: EUR 3,000 + VAT, including your private suite for two nights, meals and both days of facilitated work. Early-bird EUR 2,700 + VAT for payment by 31 December 2026.',
    'Each cohort needs at least 10 confirmed founders. If the organisers cancel the offsite, you receive a full refund of any payment made.',
    '',
    'While you wait, start your year review. Nine private questions about where you are and where you want to go: ' + worksheet,
    '',
    'Sven Mulfinger and Farid Chaouki'
  ];
  const text = lines.join('\n');
  const p = (x) => '<p style="margin:0 0 14px">' + x + '</p>';
  const html = '<!doctype html><html><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:26px 28px;color:#1e293b;font-size:15px;line-height:1.6">' +
    p('Hello ' + esc(first) + ',') +
    p('We have your application for the founders offsite at L\'Avenc de Tavertet, ' + esc(when) + '. Nothing is charged today.') +
    p('We review every application within 48 hours. If it is a fit, we write to you to schedule a one-hour 1:1 conversation with Sven and Farid. It works both ways: you get to see whether the room is right for you. Payment is only possible after that conversation, and we send the invoice then.') +
    p('Price: EUR 3,000 + VAT, including your private suite for two nights, meals and both days of facilitated work. Early-bird EUR 2,700 + VAT for payment by 31 December 2026.<br>Each cohort needs at least 10 confirmed founders. If the organisers cancel the offsite, you receive a full refund of any payment made.') +
    p('While you wait, start your year review. Nine private questions about where you are and where you want to go: <a href="' + worksheet + '" style="color:#17677B">open the worksheet</a>.') +
    '<p style="margin:0">Sven Mulfinger and Farid Chaouki</p></div></body></html>';
  return { subject, html, text };
}
