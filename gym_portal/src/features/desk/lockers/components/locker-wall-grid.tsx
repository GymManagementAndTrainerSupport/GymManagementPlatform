'use client';

import { BanIcon, ClockIcon, LockIcon, UnlockIcon } from '@/shared/ui/icons';
import { isLockerRentalExpired, isReservationExpired } from '../lib/desk-lockers-rules';
import type { DeskLockerRecord, DeskLockerStatus } from '../types/desk-lockers.types';

function LockerStatusGlyph({
  status,
  isExpiredAlert,
}: {
  status: DeskLockerStatus;
  isExpiredAlert: boolean;
}) {
  const shadow = 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]';
  switch (status) {
    case 'AVAILABLE':
      return (
        <UnlockIcon
          className={`text-brand-400 size-6 transition-transform group-hover:scale-110 ${shadow}`}
        />
      );
    case 'OCCUPIED':
      return (
        <LockIcon
          className={`size-6 transition-transform group-hover:scale-110 ${
            isExpiredAlert ? 'text-red-300' : 'text-white'
          } ${shadow}`}
        />
      );
    case 'RESERVED':
      return (
        <ClockIcon
          className={`size-6 transition-transform group-hover:scale-110 ${
            isExpiredAlert ? 'text-red-300' : 'text-amber-300'
          } ${shadow}`}
        />
      );
    case 'UNAVAILABLE':
      return (
        <BanIcon
          className={`size-6 text-white/45 transition-transform group-hover:scale-110 ${shadow}`}
        />
      );
  }
}

function getDoorOverlayStyle(status: DeskLockerStatus, isExpiredAlert: boolean): string {
  if (status === 'AVAILABLE') {
    return 'bg-black/20 hover:bg-black/10 group-hover:ring-brand-400/70';
  }
  if (status === 'OCCUPIED') {
    return isExpiredAlert
      ? 'bg-red-950/35 ring-1 ring-inset ring-red-500/60 hover:bg-red-950/25'
      : 'bg-black/45 hover:bg-black/30';
  }
  if (status === 'RESERVED') {
    return isExpiredAlert
      ? 'bg-red-950/35 ring-1 ring-inset ring-red-500/60 hover:bg-red-950/25'
      : 'bg-amber-950/25 ring-1 ring-inset ring-amber-300/45 hover:bg-amber-950/15';
  }
  return 'bg-black/70 opacity-70 hover:opacity-90';
}

function getDoorAccessibleLabel(locker: DeskLockerRecord, todayDate: string): string {
  if (locker.status === 'AVAILABLE') {
    return `Locker ${locker.lockerNumber}, ${locker.size.toLowerCase()}, Available`;
  }
  if (locker.status === 'OCCUPIED' && locker.currentAssignment) {
    const expired = isLockerRentalExpired(locker.currentAssignment, todayDate);
    return `Locker ${locker.lockerNumber}, Occupied by ${locker.currentAssignment.memberName}${expired ? ', rental expired' : ''}`;
  }
  if (locker.status === 'RESERVED' && locker.currentReservation) {
    const expired = isReservationExpired(locker.currentReservation);
    return `Locker ${locker.lockerNumber}, Reserved for ${locker.currentReservation.memberName}${expired ? ', reservation expired' : ''}`;
  }
  return `Locker ${locker.lockerNumber}, Unavailable for maintenance`;
}

/**
 * Physical gym locker cabinet wall with realistic steel locker doors, chrome key lock,
 * stamped louver vents, locker numbers, and icon-first status indicators.
 */
export function LockerWallGrid({
  lockers,
  todayDate,
  onSelectLocker,
}: {
  lockers: DeskLockerRecord[];
  todayDate: string;
  onSelectLocker: (locker: DeskLockerRecord) => void;
}) {
  return (
    <div className="border-[5px] border-zinc-700/85 bg-zinc-950 p-1.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.9),0_20px_50px_rgba(0,0,0,0.7)] ring-1 ring-white/15 sm:p-2">
      <div className="max-h-[68dvh] overflow-y-auto bg-black/80 p-1">
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-1.5 md:grid-cols-6 lg:grid-cols-8">
          {lockers.map((locker) => {
            const rentalExpired =
              locker.status === 'OCCUPIED' &&
              isLockerRentalExpired(locker.currentAssignment, todayDate);
            const reservationExpired =
              locker.status === 'RESERVED' && isReservationExpired(locker.currentReservation);
            const hasAlert = rentalExpired || reservationExpired;

            return (
              <button
                key={locker.id}
                type="button"
                onClick={() => onSelectLocker(locker)}
                aria-label={getDoorAccessibleLabel(locker, todayDate)}
                style={{ backgroundImage: "url('/images/desk/locker-door.webp')" }}
                className="group focus-visible:outline-brand-400 relative aspect-[1/1.78] w-full overflow-hidden border border-black/90 bg-zinc-800 bg-cover bg-center text-left shadow-[inset_1px_1px_0_rgba(255,255,255,0.16),inset_-1px_-1px_0_rgba(0,0,0,0.75)] transition-transform focus-visible:outline-2 active:scale-[0.98]"
              >
                {/* Status tint & crisp hover highlight over steel door texture */}
                <div
                  className={`flex h-full w-full flex-col justify-between p-2 transition-colors ${getDoorOverlayStyle(
                    locker.status,
                    hasAlert
                  )}`}
                >
                  {/* Top: Bold Locker Identification Number */}
                  <div className="flex w-full items-start justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {locker.lockerNumber}
                    </span>

                    {locker.size === 'LARGE' && (
                      <span className="font-mono text-[9px] font-semibold text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        LG
                      </span>
                    )}
                  </div>

                  {/* Expired Rental / Hold Alert Dot */}
                  {hasAlert && (
                    <span
                      aria-hidden="true"
                      title="Expired — attention needed"
                      className="absolute top-2 right-2 size-2 rounded-full bg-red-500 ring-2 ring-black/70"
                    />
                  )}

                  {/* Center: Transparent Icon Directly on Steel Door */}
                  <div className="my-auto flex items-center justify-center">
                    <LockerStatusGlyph status={locker.status} isExpiredAlert={hasAlert} />
                  </div>

                  {/* Bottom spacing leaves the door's stamped louver vents clearly visible */}
                  <div className="h-5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
