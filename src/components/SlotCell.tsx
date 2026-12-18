interface SlotCellProps {
  isDidactic: boolean;
  didacticTitle?: string;
  isMaintenance?: boolean;
  maintenanceTitle?: string;
  isPast: boolean;
  isFull: boolean;
  isExclusive: boolean;
  remaining: number;
  capacity: number;
  waitlistCount: number;
  userBooked?: boolean;
  userWaitlistPosition?: number;
  onClick: () => void;
}

export const SlotCell = ({
  isDidactic,
  didacticTitle,
  isMaintenance = false,
  maintenanceTitle,
  isPast,
  isFull,
  isExclusive,
  remaining,
  capacity,
  waitlistCount,
  userBooked = false,
  userWaitlistPosition,
  onClick,
}: SlotCellProps) => {
  if (isMaintenance) {
    return (
      <div
        title={maintenanceTitle}
        className="rounded-xl border border-[#E9D5FF] bg-[#FAF5FF] py-2 text-[11px] font-medium text-[#7E22CE]"
      >
        Mentenanță
      </div>
    );
  }

  if (isDidactic) {
    return (
      <div
        title={didacticTitle}
        className="rounded-xl border border-[#FFE7A3]/70 bg-[#FFF8E6] py-2 text-[11px] font-medium text-[#9A6700]"
      >
        Curs USV
      </div>
    );
  }

  if (isPast) {
    return (
      <div className="rounded-xl border border-black/[0.03] bg-[#FAFAFC] py-2 text-[11px] font-medium text-[#C7C7CC]">
        Trecut
      </div>
    );
  }

  if (userBooked) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-xl border border-[#0071E3]/30 bg-[#0071E3]/[0.08] px-1 py-2 text-[11px] font-semibold text-[#0071E3] transition hover:bg-[#0071E3]/[0.14]"
      >
        {isExclusive ? 'Rezervat' : `Rezervat (${remaining}/${capacity})`}
      </button>
    );
  }

  if (userWaitlistPosition !== undefined) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/10 px-1 py-2 text-[11px] font-medium text-[#9A6700] transition hover:bg-[#FF9500]/20"
      >
        Așteptare #{userWaitlistPosition}
      </button>
    );
  }

  if (isFull) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-xl border border-black/[0.03] bg-[#F5F5F7] py-2 text-[11px] font-medium text-[#86868B] transition hover:bg-[#EBEBED]"
      >
        Ocupat {waitlistCount > 0 ? `(+${waitlistCount})` : ''}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border border-black/[0.06] bg-white px-1 py-2 text-[11px] font-medium text-[#1D1D1F] transition hover:border-[#0071E3]/40 hover:bg-[#0071E3]/[0.05] hover:text-[#0071E3]"
    >
      {isExclusive ? 'Rezervă' : `${remaining}/${capacity} libere`}
    </button>
  );
};
