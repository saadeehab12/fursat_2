import type { PlanEvent } from '../types';
import { slotsToMask } from './slots';

function makeSlots(
  days: number,
  a: number,
  b: number,
  entries: Array<[number, number[]]>
): string {
  const H = b - a;
  const slots = new Array<boolean>(days * H).fill(false);
  for (const [d, hours] of entries) {
    for (const h of hours) {
      if (h >= a && h < b) {
        slots[d * H + (h - a)] = true;
      }
    }
  }
  return slotsToMask(slots);
}

// Reference 5-person fixture from proposal:
// Thu (day 3) 17-19 -> 5 of 5
// Sat (day 5) 15-17 -> 4 of 5 (Hira busy)
// Fri (day 4) 16-17 -> 4 of 5 (Zain busy)
export const DEMO_EVENT: PlanEvent = {
  v: 1,
  id: 'demo01',
  title: 'Quiz prep',
  start: '2026-12-14',
  days: 6,
  a: 14,
  b: 20,
  theme: 'chai',
  people: [
    {
      name: 'Ali',
      u: 500001,
      mask: makeSlots(6, 14, 20, [
        [1, [18]],
        [3, [17, 18]],
        [4, [16]],
        [5, [15, 16]],
      ]),
    },
    {
      name: 'Maryam',
      u: 500002,
      mask: makeSlots(6, 14, 20, [
        [0, [14]],
        [3, [17, 18, 19]],
        [4, [16]],
        [5, [15, 16]],
      ]),
    },
    {
      name: 'Saad',
      u: 500003,
      mask: makeSlots(6, 14, 20, [
        [1, [18]],
        [3, [17, 18]],
        [4, [16]],
        [5, [15, 16]],
      ]),
    },
    {
      name: 'Hira',
      u: 500004,
      mask: makeSlots(6, 14, 20, [
        [1, [18]],
        [3, [17, 18]],
        [4, [16]],
      ]),
    },
    {
      name: 'Zain',
      u: 500005,
      mask: makeSlots(6, 14, 20, [
        [3, [17, 18]],
        [5, [15, 16]],
      ]),
    },
  ],
};

// 24/7 Chai & Midnight Dhabha demo fixture
export const DEMO_247_EVENT: PlanEvent = {
  v: 1,
  id: 'chai24',
  title: 'Late night Quetta chai',
  start: '2026-12-18',
  days: 4,
  a: 0,
  b: 24,
  theme: 'truck',
  people: [
    {
      name: 'Bilal',
      u: 500010,
      mask: makeSlots(4, 0, 24, [
        [0, [22, 23]],
        [1, [0, 1, 22, 23]],
        [2, [1, 2, 19, 20]],
      ]),
    },
    {
      name: 'Ayesha',
      u: 500011,
      mask: makeSlots(4, 0, 24, [
        [1, [0, 1, 2, 23]],
        [2, [1, 2, 3, 20]],
      ]),
    },
    {
      name: 'Hamza',
      u: 500012,
      mask: makeSlots(4, 0, 24, [
        [1, [0, 1]],
        [2, [1, 2]],
        [3, [14, 15]],
      ]),
    },
  ],
};
