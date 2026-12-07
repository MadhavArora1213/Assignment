import crypto from 'node:crypto';

/**
 * Unambiguous alphabet — no 0/O/1/I look-alikes — for human-typed IDs.
 * Nomination ID format: OCAI-26-XXXXXX (e.g. OCAI-26-K7M4QA).
 * ~1e9 combinations; the unique DB index is the collision backstop.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID_LENGTH = 6;

export function generateNominationId() {
  const bytes = crypto.randomBytes(ID_LENGTH);
  let id = '';
  for (let i = 0; i < ID_LENGTH; i += 1) {
    id += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `OCAI-26-${id}`;
}
