import { describe, expect, it } from 'vitest';

import { reservationDeadlineElapsed } from '../reservations.deadline.js';

const databaseNow = new Date('2026-11-30T00:00:00Z');

describe('reservation review deadlines', () => {
  it('permits a submitted staff booking without an expiry', () => {
    expect(reservationDeadlineElapsed({ status: 'pending_confirmation', is_online: false, hold_expires_at: null, database_now: databaseNow })).toBe(false);
  });

  it('fails closed when a storefront booking or unfinished hold lacks a deadline', () => {
    expect(reservationDeadlineElapsed({ status: 'pending_confirmation', is_online: true, hold_expires_at: null, database_now: databaseNow })).toBe(true);
    expect(reservationDeadlineElapsed({ status: 'held', is_online: false, hold_expires_at: null, database_now: databaseNow })).toBe(true);
  });

  it('compares present deadlines against database time', () => {
    const booking = { status: 'pending_confirmation' as const, is_online: true, database_now: databaseNow };
    expect(reservationDeadlineElapsed({ ...booking, hold_expires_at: new Date('2026-11-30T00:00:01Z') })).toBe(false);
    expect(reservationDeadlineElapsed({ ...booking, hold_expires_at: databaseNow })).toBe(true);
  });
});
