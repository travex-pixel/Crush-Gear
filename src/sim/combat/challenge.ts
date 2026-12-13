import type { GearState, World } from '../types.ts';
import { CLASH_WINDOW } from './choreography.ts';
import { signatureCost, signatureWear } from './signatures.ts';
import { mechanics } from './state.ts';

// A normal cast may knowingly sacrifice the chassis. A duel invitation
// requires both machines to survive activation and actually take flight.
export function signatureCanDuel(f: GearState) {
  return (
    !f.ko &&
    !f.phase &&
    !f.clash &&
    !f.inverted &&
    !f.rim &&
    f.spirit >= 100 &&
    f.battery > signatureCost(f) &&
    f.damage + signatureWear(f) < 100
  );
}

export function challengeRemaining(w: World, player: GearState) {
  if (!signatureCanDuel(player)) return 0;
  for (const rival of w.fighters) {
    if (
      rival === player ||
      rival.ko ||
      !rival.phase ||
      rival.clash ||
      rival.damage >= 100 ||
      rival.battery <= 0
    )
      continue;
    const age = w.time - mechanics(rival).lastSignature;
    if (age >= 0 && age < CLASH_WINDOW) return CLASH_WINDOW - age;
  }
  return 0;
}
