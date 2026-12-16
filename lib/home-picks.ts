import type {Camera} from './catalog';

export type ShowcaseSelection = {
  picks: Camera[];
  healthyCount: number;
  degraded: boolean;
  allUnavailable: boolean;
};

/**
 * Always preserves up to `slots` (default 3) camera cards on the homepage.
 * - While >= `slots` healthy candidates exist, failed cameras rotate out cleanly.
 * - When the upstream source fails broadly (< `slots` healthy left), backfills
 *   from the top candidates (and locks to the first `slots` when all fail) so
 *   the 3-column showcase NEVER collapses, flickers, or disappears.
 */
export function selectShowcaseCameras(
  candidates: Camera[],
  unavailableIds: readonly number[],
  slots = 3,
): ShowcaseSelection {
  const target = Math.min(slots, candidates.length);
  if (target === 0) {
    return {picks: [], healthyCount: 0, degraded: false, allUnavailable: false};
  }
  const unavailable = new Set(unavailableIds);
  const healthy = candidates.filter(camera => !unavailable.has(camera.id));

  if (healthy.length >= target) {
    return {
      picks: healthy.slice(0, target),
      healthyCount: healthy.length,
      degraded: false,
      allUnavailable: false,
    };
  }

  if (healthy.length === 0) {
    return {
      picks: candidates.slice(0, target),
      healthyCount: 0,
      degraded: true,
      allUnavailable: true,
    };
  }

  const healthySet = new Set(healthy.map(camera => camera.id));
  const fallback = candidates.filter(camera => !healthySet.has(camera.id));
  return {
    picks: [...healthy, ...fallback].slice(0, target),
    healthyCount: healthy.length,
    degraded: true,
    allUnavailable: false,
  };
}
