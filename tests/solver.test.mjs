import test from 'node:test';
import assert from 'node:assert/strict';
import { solveSecretSanta, buildExclusions } from '../src/solver.js';

function verifyValidDraw(participants, assignment) {
  assert.equal(assignment.size, participants.length, 'Every participant must have an assignment');

  const receivers = new Set();
  const excluded = buildExclusions(participants);

  for (const p of participants) {
    const target = assignment.get(p.id);
    assert.ok(target !== undefined, `Participant ${p.id} must be assigned a receiver`);
    assert.notEqual(target, p.id, `Participant ${p.id} must not draw themselves`);
    assert.ok(
      !excluded.get(p.id).has(target),
      `Participant ${p.id} must not draw excluded partner ${target}`
    );
    assert.ok(!receivers.has(target), `Receiver ${target} was drawn more than once`);
    receivers.add(target);
  }
}

test('solves 3-person group with 1 partner pair', () => {
  const participants = [
    { id: 1, partner_id: 2 },
    { id: 2, partner_id: 1 },
    { id: 3, partner_id: null }
  ];
  // 1<->2 excluded: 1->3, 3->2, 2->? Wait: with 3 people and 1<->2 excluded,
  // 1 can only draw 3, 2 can only draw 3! Both 1 and 2 need 3, so 3 people with a partner pair is impossible!
  assert.throws(() => solveSecretSanta(participants));
});

test('solves 4-person group with 2 partner pairs', () => {
  const participants = [
    { id: 1, partner_id: 2 },
    { id: 2, partner_id: 1 },
    { id: 3, partner_id: 4 },
    { id: 4, partner_id: 3 }
  ];
  for (let i = 0; i < 30; i++) {
    const result = solveSecretSanta(participants);
    verifyValidDraw(participants, result);
  }
});

test('solves asymmetric partner designation (only A designates B)', () => {
  const participants = [
    { id: 1, partner_id: 2 },
    { id: 2, partner_id: null },
    { id: 3, partner_id: null },
    { id: 4, partner_id: null }
  ];
  for (let i = 0; i < 50; i++) {
    const result = solveSecretSanta(participants);
    verifyValidDraw(participants, result);
    // Neither 2->1 nor 1->2 should ever occur
    assert.notEqual(result.get(2), 1);
    assert.notEqual(result.get(1), 2);
  }
});

test('solves larger 10-person group with 4 couples and 2 solos', () => {
  const participants = [
    { id: 1, partner_id: 2 },
    { id: 2, partner_id: 1 },
    { id: 3, partner_id: 4 },
    { id: 4, partner_id: 3 },
    { id: 5, partner_id: 6 },
    { id: 6, partner_id: 5 },
    { id: 7, partner_id: 8 },
    { id: 8, partner_id: 7 },
    { id: 9, partner_id: null },
    { id: 10, partner_id: null }
  ];
  for (let i = 0; i < 50; i++) {
    const result = solveSecretSanta(participants);
    verifyValidDraw(participants, result);
  }
});

test('rejects 2-person group with partner exclusion', () => {
  const participants = [
    { id: 1, partner_id: 2 },
    { id: 2, partner_id: 1 }
  ];
  assert.throws(() => solveSecretSanta(participants));
});
