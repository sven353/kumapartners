// Founders offsite at L'Avenc de Tavertet, two cohorts in 2027. Edit only the numbers and dates below.
//   taken       how many founders have really been admitted per cohort (shows "n of 15 places taken" when above 0)
//   closed      set to true to close applications for everyone
//   earlyUntil  last moment to pay at the early-bird rate (Spain time, +01:00 in winter)
//   showQuote   keep false until the Jeff Weiner quotation in "Space to think differently" has a verified source and publication rights
//   closeAt     optional last moment to apply for a cohort; leave empty for no close date
window.JO = {
  max: 15,
  closed: false,
  showQuote: false,
  earlyUntil: '2026-12-31T23:59:59+01:00',
  tracks: {
    'first-time': { taken: 0, closeAt: '' },
    'experienced': { taken: 0, closeAt: '' }
  }
};
