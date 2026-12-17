export function expectedMaskByteLength(days: number, a: number, b: number): number {
  const total = days * (b - a);
  return Math.ceil(total / 8);
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) {
    throw new Error('Invalid base64url character');
  }
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function slotsToMask(slots: boolean[]): string {
  const byteLen = Math.ceil(slots.length / 8);
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < slots.length; i++) {
    if (slots[i]) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  }
  return toBase64Url(bytes);
}

export function maskToSlots(mask: string, total: number): boolean[] {
  const out = new Array<boolean>(total).fill(false);
  if (!mask || total <= 0) return out;
  try {
    const bytes = fromBase64Url(mask);
    for (let i = 0; i < total; i++) {
      const byteIdx = i >> 3;
      if (byteIdx < bytes.length) {
        out[i] = (bytes[byteIdx] & (1 << (i & 7))) !== 0;
      }
    }
  } catch {
    return out;
  }
  return out;
}
