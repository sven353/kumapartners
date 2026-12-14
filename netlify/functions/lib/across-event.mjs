// Across Legal, Jungle Sessions, 17 December 2026. Event definition for the engagement poll.
// This file is the only place that names the event. The browser never sends an event id: the function
// across.mjs always uses this store, so this event cannot read or write the PPI poll (store "ppi-poll").
// The questions below are only the starting data. The facilitator edits them on the admin page and the saved
// version lives in the store, so nothing here is hardcoded into the pages.

export const EVENT_ID = 'across-legal-jungle-2026-12-17';
export const STORE_NAME = 'across-legal-2026-12-17';
export const EVENT_TITLE = 'Across Legal · Jungle Sessions · 17 Dec 2026';
// Responses are deleted by the hourly function across-cleanup.mjs from this moment (18 Dec 2026, 10:00 Madrid time).
export const PURGE_AFTER = Date.parse('2026-12-18T09:00:00Z');

const o = (n, label) => ({ id: 'o' + n, label });

export const QUESTIONS = [
  {
    id: 'q1', type: 'single', secs: 25,
    text: 'Si tu energía fuera la batería de tu móvil, ¿en qué nivel estaría ahora mismo?',
    options: [
      o(1, '0–20 % · Necesito recargar'),
      o(2, '21–40 % · Voy justo/a'),
      o(3, '41–60 % · Tengo energía suficiente'),
      o(4, '61–80 % · Estoy en buena forma'),
      o(5, '81–100 % · A tope')
    ]
  },
  {
    id: 'q2', type: 'cloud', words: 1, phrases: true, maxlen: 40, secs: 40,
    text: '¿Qué palabra asocias con la neurodivergencia?',
    hint: 'Escribe una palabra o una expresión breve.'
  },
  {
    id: 'q3', type: 'cloud', words: 1, phrases: true, maxlen: 60, secs: 45,
    text: '¿Qué actividad profesional te aporta más energía?',
    hint: 'Piensa en tu semana habitual y escribe una actividad o una situación concreta.'
  },
  {
    id: 'q4', type: 'multiple', max: 3, secs: 40,
    text: '¿Qué consume más energía en tu día a día profesional?',
    hint: 'Selecciona hasta tres opciones.',
    options: [
      o(1, 'Las interrupciones constantes'),
      o(2, 'Las reuniones consecutivas'),
      o(3, 'Las tareas administrativas o repetitivas'),
      o(4, 'Los conflictos y las conversaciones difíciles'),
      o(5, 'La falta de claridad sobre las prioridades'),
      o(6, 'Tener demasiados temas abiertos'),
      o(7, 'La presión por estar siempre disponible'),
      o(8, 'El exceso de ruido o estímulos'),
      o(9, 'La falta de autonomía'),
      o(10, 'Otra situación')
    ]
  },
  {
    id: 'q5', type: 'multiple', max: 3, secs: 40,
    text: '¿Qué suele ocurrir antes de que tu mente empiece a dispersarse?',
    hint: 'Selecciona hasta tres situaciones que reconozcas en ti.',
    options: [
      o(1, 'Tengo demasiadas cosas pendientes'),
      o(2, 'No tengo claro por dónde empezar'),
      o(3, 'Me interrumpen constantemente'),
      o(4, 'Llevo demasiado tiempo sin descansar'),
      o(5, 'La actividad no me resulta estimulante'),
      o(6, 'Tengo demasiadas decisiones que tomar'),
      o(7, 'Hay alguna preocupación o tensión emocional'),
      o(8, 'Aparecen nuevas ideas y oportunidades'),
      o(9, 'Estoy en un entorno con demasiados estímulos'),
      o(10, 'No identifico un patrón claro')
    ]
  },
  {
    id: 'q6', type: 'qa', maxlen: 250, secs: 120,
    text: '¿Qué preguntas te gustaría plantearnos?',
    hint: 'Puedes preguntar sobre neurodivergencia, emprendimiento, energía, liderazgo o condiciones de trabajo.'
  },
  {
    // optional closing question: open text, reviewed by the facilitator before it shows, never pushed to the phones
    id: 'q7', type: 'text', maxlen: 150, secs: 45, moderate: true,
    text: '¿Qué pequeño cambio vas a introducir en tu forma de trabajar para proteger mejor tu energía?'
  }
];

export const STOP_ES = new Set(['a', 'al', 'algo', 'con', 'como', 'de', 'del', 'el', 'en', 'es', 'la', 'las', 'lo', 'los', 'me', 'mi', 'mis', 'muy', 'ni', 'no', 'nos', 'o', 'para', 'pero', 'por', 'que', 'se', 'si', 'su', 'sus', 'te', 'tu', 'tus', 'un', 'una', 'unos', 'unas', 'y', 'u', 'ya']);

// Options handed to the shared poll logic (lib/poll-core.mjs).
export const OPTIONS = {
  defaults: QUESTIONS,
  stop: STOP_ES,
  moderate: true,   // live questions stay hidden until the facilitator or moderator shows them
  quietFeed: true,  // live questions and open text are never pushed to the phones automatically
  file: 'across-legal',
  meta: { id: EVENT_ID, title: EVENT_TITLE }
};
