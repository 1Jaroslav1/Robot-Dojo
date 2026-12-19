import { mulberry32, shuffle } from "@/shared/lib/rng";

export interface PoolItem {
  id: string;
  moduleId: string;
  topicId: string | null;
}

export interface DrawSpec {
  count: number;
  randomised: boolean;
  /** relative weights per module id; omitted = uniform over questions */
  weighting?: Record<string, number>;
}

/**
 * Split `count` across modules proportionally to their weights (largest remainder),
 * capped by how many questions each module has; spare slots go to modules with room left.
 */
export function allocate(available: Record<string, number>, weights: Record<string, number>, count: number): Record<string, number> {
  const mods = Object.keys(available).filter((m) => available[m] > 0);
  const out: Record<string, number> = Object.fromEntries(mods.map((m) => [m, 0]));
  let remaining = Math.min(count, mods.reduce((a, m) => a + available[m], 0));
  const weighted = mods.some((m) => (weights[m] ?? 0) > 0);
  const w = (m: string) => (weighted ? (weights[m] ?? 0) : 1);
  let open = mods.filter((m) => w(m) > 0);
  while (remaining > 0 && open.length) {
    const W = open.reduce((a, m) => a + w(m), 0);
    const ideal = open.map((m) => ({ m, x: (remaining * w(m)) / W }));
    let given = 0;
    for (const { m, x } of ideal) {
      const take = Math.min(Math.floor(x), available[m] - out[m]);
      out[m] += take;
      given += take;
    }
    // largest remainders, one each
    const byFrac = ideal
      .filter(({ m }) => out[m] < available[m])
      .sort((a, b) => b.x - Math.floor(b.x) - (a.x - Math.floor(a.x)) || w(b.m) - w(a.m) || a.m.localeCompare(b.m));
    for (const { m } of byFrac) {
      if (given >= remaining) break;
      out[m] += 1;
      given += 1;
    }
    remaining -= given;
    open = open.filter((m) => out[m] < available[m]);
    if (given === 0) break;
  }
  // modules with zero weight fill any remainder only when weighted modules are exhausted
  if (remaining > 0)
    for (const m of mods) {
      const room = available[m] - out[m];
      const take = Math.min(room, remaining);
      out[m] += take;
      remaining -= take;
    }
  return out;
}

/** Deterministic draw: same pool + spec + seed -> same questions in the same order. */
export function drawQuestions<T extends PoolItem>(pool: T[], spec: DrawSpec, seed: number): T[] {
  if (!spec.randomised) return pool.slice(0, spec.count);
  const rand = mulberry32(seed);
  if (!spec.weighting) return shuffle(pool, rand).slice(0, spec.count);
  const byModule = new Map<string, T[]>();
  for (const q of pool) byModule.set(q.moduleId, [...(byModule.get(q.moduleId) ?? []), q]);
  const counts = allocate(Object.fromEntries([...byModule].map(([m, qs]) => [m, qs.length])), spec.weighting, spec.count);
  const picked: T[] = [];
  for (const m of [...byModule.keys()].sort()) picked.push(...shuffle(byModule.get(m)!, rand).slice(0, counts[m] ?? 0));
  return shuffle(picked, rand);
}
