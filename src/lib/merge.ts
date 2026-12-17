import type { Person, PlanEvent } from '../types';
import { MAX_LEGACY_PEOPLE } from './codec';

export function mergeEvents(
  a: PlanEvent,
  b: PlanEvent,
  maxPeople = MAX_LEGACY_PEOPLE
): PlanEvent | { error: 'different_plan' } {
  if (
    a.id !== b.id ||
    a.start !== b.start ||
    a.days !== b.days ||
    a.a !== b.a ||
    a.b !== b.b
  ) {
    return { error: 'different_plan' };
  }

  const byName = new Map<string, Person>();
  const addPerson = (p: Person) => {
    const key = p.name.trim().toLowerCase();
    const existing = byName.get(key);
    if (!existing || p.u > existing.u) {
      byName.set(key, { ...p, name: p.name.trim() });
    }
  };

  for (const p of a.people) addPerson(p);
  for (const p of b.people) addPerson(p);

  let merged = Array.from(byName.values());
  if (merged.length > maxPeople) {
    merged.sort((x, y) => y.u - x.u);
    merged = merged.slice(0, maxPeople);
  }
  merged.sort((x, y) => x.name.localeCompare(y.name));

  return {
    ...a,
    people: merged,
  };
}
