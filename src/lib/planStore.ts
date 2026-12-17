import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { Person, PlanEvent, ThemeId } from '../types';
import { isValidPlanId, sanitizeText, validateEvent } from './codec';
import { isValidIsoDate, nowMinutesSince2026 } from './dates';
import { db, handleFirestoreError, OperationType } from './firebase';
import { expectedMaskByteLength, fromBase64Url } from './slots';
import {
  getOrCreateCreatorToken,
  getParticipantCredential,
  randomId,
  randomToken,
  saveParticipantCredential,
} from './storage';

export type CreatePlanInput = {
  title: string;
  start: string;
  days: number;
  a: number;
  b: number;
  theme: ThemeId;
};

export async function createPlanInDb(input: CreatePlanInput): Promise<PlanEvent> {
  const title = sanitizeText(input.title, 60);
  if (!title) {
    throw new Error('Please enter a plan title.');
  }
  if (!isValidIsoDate(input.start)) {
    throw new Error('Please pick a valid start date.');
  }
  if (!Number.isInteger(input.days) || input.days < 1 || input.days > 7) {
    throw new Error('Days must be between 1 and 7.');
  }
  if (
    !Number.isInteger(input.a) ||
    !Number.isInteger(input.b) ||
    input.a < 0 ||
    input.a > 23 ||
    input.b < 1 ||
    input.b > 24 ||
    input.a >= input.b
  ) {
    throw new Error('Hours must be between 12 am and 12 am next day.');
  }

  const planId = randomId(10);
  const creatorToken = getOrCreateCreatorToken();
  const theme: ThemeId = input.theme === 'truck' ? 'truck' : 'chai';
  const path = `plans/${planId}`;

  try {
    const batch = writeBatch(db);
    const planRef = doc(db, 'plans', planId);
    batch.set(planRef, {
      v: 1,
      id: planId,
      title,
      start: input.start,
      days: input.days,
      a: input.a,
      b: input.b,
      theme,
      creatorToken,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    v: 1,
    id: planId,
    title,
    start: input.start,
    days: input.days,
    a: input.a,
    b: input.b,
    theme,
    people: [],
  };
}

export async function fetchPlanOnce(planId: string): Promise<PlanEvent | null> {
  if (!isValidPlanId(planId)) return null;
  const path = `plans/${planId}`;
  try {
    const snap = await getDoc(doc(db, 'plans', planId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const candidate: PlanEvent = {
      v: 1,
      id: String(data.id ?? planId),
      title: String(data.title ?? ''),
      start: String(data.start ?? ''),
      days: Number(data.days),
      a: Number(data.a),
      b: Number(data.b),
      theme: data.theme === 'truck' ? 'truck' : 'chai',
      people: [],
    };
    return validateEvent(candidate) ? candidate : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export function subscribeToPlan(
  planId: string,
  callbacks: {
    onPlan: (plan: PlanEvent) => void;
    onNotFound: () => void;
    onError: (err: Error) => void;
  }
): Unsubscribe {
  if (!isValidPlanId(planId)) {
    callbacks.onNotFound();
    return () => {};
  }

  let latestPlanBase: Omit<PlanEvent, 'people'> | null = null;
  let latestPeople: Person[] = [];
  let planLoaded = false;
  let participantsLoaded = false;

  const emitIfReady = () => {
    if (!planLoaded || !latestPlanBase) return;
    const full: PlanEvent = {
      ...latestPlanBase,
      people: participantsLoaded ? latestPeople : [],
    };
    callbacks.onPlan(full);
  };

  const planPath = `plans/${planId}`;
  const unsubPlan = onSnapshot(
    doc(db, 'plans', planId),
    (snap) => {
      planLoaded = true;
      if (!snap.exists()) {
        latestPlanBase = null;
        callbacks.onNotFound();
        return;
      }
      const data = snap.data();
      const base: PlanEvent = {
        v: 1,
        id: String(data.id ?? planId),
        title: String(data.title ?? ''),
        start: String(data.start ?? ''),
        days: Number(data.days),
        a: Number(data.a),
        b: Number(data.b),
        theme: data.theme === 'truck' ? 'truck' : 'chai',
        people: [],
      };
      if (!validateEvent(base)) {
        callbacks.onNotFound();
        return;
      }
      latestPlanBase = {
        v: base.v,
        id: base.id,
        title: base.title,
        start: base.start,
        days: base.days,
        a: base.a,
        b: base.b,
        theme: base.theme,
      };
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, planPath);
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const partsPath = `plans/${planId}/participants`;
  const q = query(collection(db, 'plans', planId, 'participants'), limit(50));
  const unsubParts = onSnapshot(
    q,
    (snapshot) => {
      participantsLoaded = true;
      const expectedBytes = latestPlanBase
        ? expectedMaskByteLength(latestPlanBase.days, latestPlanBase.a, latestPlanBase.b)
        : null;

      const list: Person[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const name = sanitizeText(String(d.name ?? ''), 24);
        const mask = String(d.mask ?? '');
        const u = Number(d.u);
        if (!name || !/^[A-Za-z0-9_-]+$/.test(mask) || !Number.isInteger(u) || u < 0) {
          return;
        }
        if (expectedBytes !== null) {
          try {
            if (fromBase64Url(mask).length !== expectedBytes) return;
          } catch {
            return;
          }
        }
        list.push({ id: docSnap.id, name, mask, u });
      });

      list.sort((x, y) => x.name.localeCompare(y.name));
      latestPeople = list;
      emitIfReady();
    },
    (error) => {
      // If plan doesn't exist yet, participants list might be denied; handle gracefully if plan missing
      if (planLoaded && !latestPlanBase) return;
      try {
        handleFirestoreError(error, OperationType.LIST, partsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    unsubPlan();
    unsubParts();
  };
}

export async function saveParticipantSlotsInDb(
  plan: PlanEvent,
  rawName: string,
  mask: string,
  existingCredOverride?: { participantId: string; ownerKey: string }
): Promise<{ participantId: string; isUpdate: boolean }> {
  if (!isValidPlanId(plan.id)) {
    throw new Error('Invalid plan ID.');
  }
  const name = sanitizeText(rawName, 24);
  if (!name) {
    throw new Error('Please enter your name.');
  }
  const expectedBytes = expectedMaskByteLength(plan.days, plan.a, plan.b);
  if (!/^[A-Za-z0-9_-]+$/.test(mask) || fromBase64Url(mask).length !== expectedBytes) {
    throw new Error('Invalid availability mask.');
  }

  const u = nowMinutesSince2026();
  const savedCred = existingCredOverride ?? getParticipantCredential(plan.id);
  const existingDocMatch = savedCred
    ? plan.people.find((p) => p.id === savedCred.participantId)
    : undefined;

  const isUpdate = Boolean(savedCred && existingDocMatch);
  const participantId = isUpdate && savedCred ? savedCred.participantId : `p_${randomId(12)}`;
  const ownerKey = isUpdate && savedCred ? savedCred.ownerKey : randomToken(24);

  const partRef = doc(db, 'plans', plan.id, 'participants', participantId);
  const keyRef = doc(db, 'plans', plan.id, 'participantKeys', participantId);
  const path = `plans/${plan.id}/participants/${participantId}`;

  try {
    const batch = writeBatch(db);
    if (isUpdate) {
      batch.update(keyRef, {
        ownerKey,
        updatedAt: serverTimestamp(),
      });
      batch.update(partRef, {
        name,
        mask,
        u,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(partRef, {
        name,
        mask,
        u,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(keyRef, {
        ownerKey,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    if (!existingCredOverride) {
      saveParticipantCredential(plan.id, { participantId, ownerKey });
    }
    return { participantId, isUpdate };
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
