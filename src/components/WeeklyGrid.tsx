import { useState } from 'react';
import { Calendar, Clock, CheckCircle2, Users, X, Info } from 'lucide-react';
import type { Facility } from '../types/facility';

type SlotStatus = 'AVAILABLE' | 'OCCUPIED' | 'DIDACTIC_BLOCKED';

interface GridSlot {
  id: string;
  dayIndex: number;
  hour: string;
  status: SlotStatus;
  bookedCount: number;
}

interface WeeklyGridProps {
  facilities: Facility[];
}

const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

const buildInitialSlots = (facility: Facility): GridSlot[] => {
  const slots: GridSlot[] = [];

  for (let dayIndex = 0; dayIndex < DAYS.length; dayIndex += 1) {
    for (const hour of HOURS) {
      let status: SlotStatus = 'AVAILABLE';
      let bookedCount = 0;

      // Simulare orar didactic dimineața în timpul săptămânii
      if (dayIndex < 5 && (hour === '10:00' || hour === '11:00')) {
        status = 'DIDACTIC_BLOCKED';
      } else if ((dayIndex === 1 || dayIndex === 3) && hour === '18:00') {
        status = 'OCCUPIED';
        bookedCount = facility.maxCapacity;
      } else if (!facility.isExclusive && hour === '17:00') {
        bookedCount = Math.min(4, facility.maxCapacity - 1);
      }

      slots.push({
        id: `${facility.id}-${dayIndex}-${hour}`,
        dayIndex,
        hour,
        status,
        bookedCount,
      });
    }
  }

  return slots;
};

export const WeeklyGrid = ({ facilities }: WeeklyGridProps) => {
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>(
    () => facilities[0]?.id || '',
  );
  const [prevFacilityId, setPrevFacilityId] = useState<string>(
    () => facilities[0]?.id || '',
  );
  const [slots, setSlots] = useState<GridSlot[]>(() =>
    facilities[0] ? buildInitialSlots(facilities[0]) : [],
  );
  const [activeSlot, setActiveSlot] = useState<GridSlot | null>(null);
  const [generatedPin, setGeneratedPin] = useState<string | null>(null);

  const selectedFacility =
    facilities.find((item) => item.id === (selectedFacilityId || facilities[0]?.id)) ||
    facilities[0] ||
    null;

  if (selectedFacility && selectedFacility.id !== prevFacilityId) {
    setPrevFacilityId(selectedFacility.id);
    setSlots(buildInitialSlots(selectedFacility));
    setActiveSlot(null);
    setGeneratedPin(null);
  }

  const handleConfirmBooking = () => {
    if (!activeSlot || !selectedFacility) return;

    const pin = String(Math.floor(1000 + Math.random() * 9000));

    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== activeSlot.id) return slot;
        const nextBooked = slot.bookedCount + 1;
        const isFull = selectedFacility.isExclusive || nextBooked >= selectedFacility.maxCapacity;

        return {
          ...slot,
          bookedCount: nextBooked,
          status: isFull ? 'OCCUPIED' : 'AVAILABLE',
        };
      }),
    );

    setGeneratedPin(pin);
  };

  if (facilities.length === 0) {
    return (
      <div className="rounded-2xl border border-black/[0.06] bg-white p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] mb-3">
          <Calendar className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-[#1D1D1F]">Nicio facilitate disponibilă</h3>
        <p className="mt-1 text-sm text-[#86868B] max-w-md mx-auto">
          Adaugă cel puțin o bază sportivă din tab-ul „Administrare Facilități” pentru a afișa și programa calendarul săptămânal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Selector Facilitate & Legendă */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="facilitySelect" className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Bază Sportivă
          </label>
          <div className="relative">
            <select
              id="facilitySelect"
              value={selectedFacility?.id || ''}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
              className="appearance-none rounded-xl border border-black/[0.08] bg-[#F5F5F7] pl-3.5 pr-9 py-2 text-sm font-medium text-[#1D1D1F] transition hover:bg-[#EBEBED] focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none cursor-pointer"
            >
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.name} ({facility.type})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-[#86868B]">
              <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>

          {selectedFacility && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.04] px-3 py-1 text-xs font-medium text-[#48484A]">
              <Users className="h-3.5 w-3.5 text-[#0071E3]" />
              Capacitate max: {selectedFacility.maxCapacity} {selectedFacility.maxCapacity === 1 ? 'persoană' : 'persoane'}
            </div>
          )}
        </div>

        {/* Legendă Stări Minimalistă */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#6E6E73]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#34C759]" />
            Disponibil
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C7C7CC]" />
            Ocupat
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF9500]" />
            Orar Didactic (USV)
          </span>
        </div>
      </div>

      {/* Grid Săptămânal */}
      <div className="overflow-x-auto rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <table className="w-full min-w-[820px] border-collapse text-center">
          <thead>
            <tr className="border-b border-black/[0.06] bg-[#FAFAFC]">
              <th className="w-24 border-r border-black/[0.06] px-3 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Ora
                </div>
              </th>
              {DAYS.map((day) => (
                <th
                  key={day}
                  className="border-r border-black/[0.06] last:border-r-0 px-3 py-3.5 text-[12px] font-semibold text-[#1D1D1F] tracking-tight"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.04]">
            {HOURS.map((hour) => (
              <tr key={hour} className="hover:bg-[#FAFAFC]/50 transition-colors">
                <td className="border-r border-black/[0.06] bg-[#FAFAFC]/70 py-2.5 font-mono text-[11px] font-medium text-[#86868B]">
                  {hour}
                </td>
                {DAYS.map((_, dayIndex) => {
                  const slot = slots.find((s) => s.dayIndex === dayIndex && s.hour === hour);
                  if (!slot || !selectedFacility) return <td key={dayIndex} className="border-r border-black/[0.04]" />;

                  const remaining = selectedFacility.maxCapacity - slot.bookedCount;

                  if (slot.status === 'DIDACTIC_BLOCKED') {
                    return (
                      <td key={dayIndex} className="border-r border-black/[0.04] p-1.5">
                        <div className="flex items-center justify-center rounded-xl bg-[#FFF8E6] border border-[#FFE7A3]/70 py-2 text-[11px] font-medium text-[#9A6700]">
                          Curs USV
                        </div>
                      </td>
                    );
                  }

                  if (slot.status === 'OCCUPIED') {
                    return (
                      <td key={dayIndex} className="border-r border-black/[0.04] p-1.5">
                        <div className="flex items-center justify-center rounded-xl bg-[#F5F5F7] border border-black/[0.03] py-2 text-[11px] font-medium text-[#86868B]">
                          Ocupat
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={dayIndex} className="border-r border-black/[0.04] p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSlot(slot);
                          setGeneratedPin(null);
                        }}
                        className="group w-full rounded-xl border border-black/[0.06] bg-white py-2 px-1 text-[11px] font-medium text-[#1D1D1F] transition-all hover:border-[#0071E3]/40 hover:bg-[#0071E3]/[0.05] hover:text-[#0071E3] hover:shadow-sm"
                      >
                        {selectedFacility.isExclusive ? (
                          <span className="text-[#0071E3] font-semibold">Rezervă</span>
                        ) : (
                          <span>
                            <strong className="text-[#34C759] font-semibold">{remaining}</strong>
                            <span className="text-[#86868B]">/{selectedFacility.maxCapacity} libere</span>
                          </span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Rezervare Apple Sheet Style */}
      {activeSlot && selectedFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4 transition-all">
          <div className="w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.15)] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.06]">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-[#1D1D1F]">
                  {generatedPin ? 'Rezervare Confirmată' : 'Confirmare Rezervare'}
                </h3>
                <p className="text-xs text-[#86868B] mt-0.5">Campus Sports Booking – USV</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlot(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] transition hover:bg-[#E5E5EA] hover:text-[#1D1D1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {generatedPin ? (
              <div className="mt-6 space-y-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#34C759]/10 text-[#34C759]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h4 className="text-base font-semibold text-[#1D1D1F]">Locul tău este rezervat!</h4>
                  <p className="mt-1 text-xs text-[#6E6E73] leading-relaxed">
                    Te așteptăm la <strong className="text-[#1D1D1F]">{selectedFacility.name}</strong> în ziua de{' '}
                    <strong className="text-[#1D1D1F]">{DAYS[activeSlot.dayIndex]}</strong>, la ora{' '}
                    <strong className="text-[#1D1D1F]">{activeSlot.hour}</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                    Cod PIN Acces Recepție
                  </span>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-[#0071E3]">
                    {generatedPin}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSlot(null)}
                  className="w-full rounded-xl bg-[#0071E3] py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
                >
                  Gata
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-5 text-sm text-[#1D1D1F]">
                <div className="rounded-2xl border border-black/[0.04] bg-[#F5F5F7] p-4 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#86868B]">Facilitate</span>
                    <span className="font-semibold text-[#1D1D1F]">{selectedFacility.name}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#86868B]">Ziua</span>
                    <span className="font-semibold text-[#1D1D1F]">{DAYS[activeSlot.dayIndex]}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#86868B]">Interval orar</span>
                    <span className="font-semibold text-[#1D1D1F]">{activeSlot.hour} – +1 oră</span>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-black/[0.04] pt-2">
                    <span className="text-[#86868B]">Regim alocare</span>
                    <span className="font-medium text-[#1D1D1F]">
                      {selectedFacility.isExclusive ? 'Exclusiv (teren întreg)' : 'Concurent (individual)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs text-[#86868B] leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 text-[#0071E3] mt-0.5" />
                  <span>
                    Validarea codului PIN se face la terminalul recepției în primele 15 minute ale intervalului orar rezervat.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-black/[0.06]">
                  <button
                    type="button"
                    onClick={() => setActiveSlot(null)}
                    className="rounded-xl border border-black/[0.08] bg-white px-4 py-2 text-xs font-medium text-[#48484A] transition hover:bg-[#F5F5F7]"
                  >
                    Anulează
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    className="rounded-xl bg-[#0071E3] px-5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
                  >
                    Confirmă Slotul
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
