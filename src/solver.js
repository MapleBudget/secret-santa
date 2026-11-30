/**
 * Constrained Secret Santa derangement solver.
 *
 * Rules:
 * 1. Nobody can draw themselves (giver !== receiver).
 * 2. If participant A designates participant B as their partner, B is excluded
 *    from drawing A (and symmetrically A is excluded from drawing B, so partners
 *    never draw each other).
 * 3. Every participant gives exactly 1 gift and receives exactly 1 gift.
 */

function shuffle(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Build an exclusion map: giverId -> Set of excluded receiverIds.
 * Enforces self-exclusion and bidirectional partner exclusion.
 */
export function buildExclusions(participants) {
  const excluded = new Map();
  for (const p of participants) {
    excluded.set(p.id, new Set([p.id]));
  }

  for (const p of participants) {
    if (p.partner_id != null && excluded.has(p.partner_id)) {
      // Partner cannot draw p, and p cannot draw partner
      excluded.get(p.partner_id).add(p.id);
      excluded.get(p.id).add(p.partner_id);
    }
  }

  return excluded;
}

/**
 * Solve for a valid 1-to-1 Secret Santa assignment.
 * Uses Minimum Remaining Values (MRV) ordering + randomized backtracking.
 *
 * @param {Array<{id: number|string, partner_id?: number|string|null}>} participants
 * @param {() => number} [rng]
 * @returns {Map<number|string, number|string>} giverId -> receiverId
 */
export function solveSecretSanta(participants, rng = Math.random) {
  if (!Array.isArray(participants) || participants.length < 2) {
    throw new Error('At least 2 participants are required for a Secret Santa draw.');
  }

  const excluded = buildExclusions(participants);
  const allIds = participants.map((p) => p.id);

  // Build candidate lists per giver
  const candidates = new Map();
  for (const giverId of allIds) {
    const excl = excluded.get(giverId);
    const allowed = allIds.filter((id) => !excl.has(id));
    if (allowed.length === 0) {
      throw new Error(
        'Impossible constraints: at least one participant has no valid people they can draw.'
      );
    }
    candidates.set(giverId, shuffle(allowed, rng));
  }

  const assignment = new Map();
  const usedReceivers = new Set();

  // Order givers by fewest remaining candidates (MRV), breaking ties randomly
  const orderedGivers = shuffle(allIds, rng).sort(
    (a, b) => candidates.get(a).length - candidates.get(b).length
  );

  function backtrack(index) {
    if (index === orderedGivers.length) {
      return true;
    }

    // Dynamic MRV: pick the unassigned giver from index..end with fewest available receivers
    let bestIdx = index;
    let bestCount = Infinity;
    for (let i = index; i < orderedGivers.length; i++) {
      const g = orderedGivers[i];
      let avail = 0;
      for (const r of candidates.get(g)) {
        if (!usedReceivers.has(r)) avail++;
      }
      if (avail === 0) return false;
      if (avail < bestCount) {
        bestCount = avail;
        bestIdx = i;
      }
    }

    [orderedGivers[index], orderedGivers[bestIdx]] = [
      orderedGivers[bestIdx],
      orderedGivers[index]
    ];

    const giver = orderedGivers[index];
    const choices = shuffle(
      candidates.get(giver).filter((r) => !usedReceivers.has(r)),
      rng
    );

    for (const receiver of choices) {
      assignment.set(giver, receiver);
      usedReceivers.add(receiver);

      if (backtrack(index + 1)) {
        return true;
      }

      assignment.delete(giver);
      usedReceivers.delete(receiver);
    }

    return false;
  }

  if (!backtrack(0)) {
    throw new Error(
      'No valid Secret Santa draw exists with the current partner exclusions. Try adding another participant or adjusting partner pairings.'
    );
  }

  return assignment;
}
