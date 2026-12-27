// Settings of this device. Kept apart from the characters, so a broken setting can never touch a save.
const BASE = Object.freeze({ motion: 'auto', contrast: false, captions: false, big: false, volume: 1, coach: 0 });
export function cleanPrefs(raw) {
  let q = {}; try { q = typeof raw === 'string' ? JSON.parse(raw) : raw || {}; } catch { q = {}; } if (!q || typeof q !== 'object') q = {};
  return { motion: ['auto', 'less', 'full'].includes(q.motion) ? q.motion : BASE.motion, contrast: q.contrast === true, captions: q.captions === true, big: q.big === true,
    volume: Number.isFinite(q.volume) ? Math.max(0, Math.min(1, q.volume)) : 1, coach: Number.isSafeInteger(q.coach) && q.coach >= 0 ? q.coach : 0 };
}
export const isCalm = (prefs, system) => prefs.motion === 'less' || prefs.motion === 'auto' && system;
