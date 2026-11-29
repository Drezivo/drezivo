import type { LockedReservationReviewRow } from './reservations.review.repository.js';

/** Staff-submitted bookings have no deadline; held and online bookings fail closed. */
export function reservationDeadlineElapsed(
  reservation: Pick<LockedReservationReviewRow, 'status' | 'is_online' | 'hold_expires_at' | 'database_now'>,
): boolean {
  if (reservation.hold_expires_at === null) {
    return reservation.status !== 'pending_confirmation' || reservation.is_online;
  }
  return reservation.hold_expires_at.getTime() <= reservation.database_now.getTime();
}
