interface SlotCellProps {
  isDidactic: boolean;
  didacticTitle?: string;
  isFull: boolean;
  isExclusive: boolean;
  remaining: number;
  capacity: number;
  waitlistCount: number;
  onClick: () => void;
}

export const SlotCell = ({
  isDidactic,
  didacticTitle,
  isFull,
  isExclusive,
  remaining,
  capacity,
  waitlistCount,
  onClick,
}: SlotCellProps) => {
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
