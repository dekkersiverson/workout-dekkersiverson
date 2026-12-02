// ─── DESCANSO ────────────────────────────────────────────────────────────────
//
// Cuánto descansar y qué viene después. Para hipertrofia basta con dos minutos
// y medio entre series de un compuesto y minuto y medio en aislamiento; más
// tiempo apenas añade nada y alarga la sesión hasta que algo se queda fuera.
//
// Entre series del mismo ejercicio: 2½ min compuestos, 1½ aislamiento, 1
// accesorios. Entre ejercicios: descanso completo solo si el siguiente vuelve
// a usar un músculo que el anterior trabajó; si no, lo que se tarde en cambiar
// de máquina.
//

import { metaFor, MUSCLES } from './exercises.js';

export const REST_SECONDS = { Compound: 150, Isolation: 90, Accessory: 60 };

// Crédito a partir del cual un músculo cuenta como trabajado: objetivo directo
// o secundario relevante. El 0,25 incidental de la sentadilla sobre los
// isquios no los cansa lo bastante como para retrasar un curl femoral.
const SHARED = 0.5;

export function restFor(exercise) {
  return REST_SECONDS[exercise.type] ?? REST_SECONDS.Isolation;
}

/** Nombres de los músculos que ambos ejercicios trabajan de verdad. */
export function sharedMuscles(a, b) {
  const ma = metaFor(a).muscles;
  const mb = metaFor(b).muscles;
  return Object.keys(ma)
    .filter((m) => ma[m] >= SHARED && (mb[m] || 0) >= SHARED)
    .map((m) => MUSCLES[m] || m);
}

/** 150 → "2:30". */
export function clock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Qué viene ahora, contado desde la última serie guardada hoy. `exercises` es
 * el plan del día con `sets` sustituido por lo que pide la prescripción de hoy.
 *
 * Devuelve null si no hay nada que cronometrar: ninguna serie guardada aún en
 * la app, o la sesión terminada. Si no, `seconds` es el descanso que toca;
 * cero para un cambio de máquina.
 */
export function nextUp(exercises, loggedToday) {
  const timed = loggedToday.filter((s) => s.loggedAt);
  if (!timed.length) return null;

  const last = timed.reduce((a, s) => (s.loggedAt > a.loggedAt ? s : a));
  const done = (name) => loggedToday.filter((s) => s.exercise === name).length;
  const current = exercises.find((e) => e.name === last.exercise);

  if (current && done(current.name) < current.sets) {
    return { exercise: current, set: done(current.name) + 1, between: false,
      shared: [], seconds: restFor(current), since: last.loggedAt };
  }

  // El primer ejercicio sin tocar en el orden del plan: uno saltado antes
  // sigue apareciendo antes que los opcionales del final.
  const next = exercises.find((e) => done(e.name) === 0);
  if (!next) return null;

  const shared = current ? sharedMuscles(current.name, next.name) : [];
  return { exercise: next, set: 1, between: true, shared,
    seconds: shared.length ? Math.max(restFor(current), restFor(next)) : 0,
    since: last.loggedAt };
}
