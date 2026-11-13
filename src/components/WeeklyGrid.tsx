import { useState } from 'react';
import { Calendar, Clock, CheckCircle2, Users, X } from 'lucide-react';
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
    () => facilities[0]?.id || ''
  );
  const [prevFacilityId, setPrevFacilityId] = useState<string>(
    () => facilities[0]?.id || ''
  );
  const [slots, setSlots] = useState<GridSlot[]>(() =>
    facilities[0] ? buildInitialSlots(facilities[0]) : []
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
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
        Adaugă mai întâi cel puțin o facilitate în tab-ul „Administrare Facilități” pentru a
        vizualiza calendarul.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector Facilitate & Legendă */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <Calendar className="h-5 w-5 text-blue-400" />
          <label htmlFor="facilitySelect" className="text-sm font-medium text-slate-300">
            Bază sportivă:
          </label>
          <select
            id="facilitySelect"
            value={selectedFacility?.id || ''}
            onChange={(e) => setSelectedFacilityId(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-white focus:border-blue-500 focus:outline-none"
          >
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>
                {facility.name} ({facility.type})
              </option>
            ))}
          </select>
          {selectedFacility && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs text-slate-300">
              <Users className="h-3.5 w-3.5 text-blue-400" />
              Capacitate: {selectedFacility.maxCapacity} pers.
            </span>
          )}
        </div>

        {/* Legendă stări */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald-500/30 border border-emerald-500" />
            Disponibil
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-rose-500/30 border border-rose-500" />
            Ocupat
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber-500/30 border border-amber-500" />
            Orar Didactic
          </span>
        </div>
      </div>

      {/* Tabel Grid Săptămânal */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg">
        <table className="w-full min-w-[780px] border-collapse text-center text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900 text-slate-300">
              <th className="w-24 border-r border-slate-800 px-3 py-3 font-semibold">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" /> Ora
                </div>
              </th>
              {DAYS.map((day) => (
                <th key={day} className="border-r border-slate-800 px-2 py-3 font-semibold">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {HOURS.map((hour) => (
              <tr key={hour}>
                <td className="border-r border-slate-800 bg-slate-900/50 py-2.5 font-mono font-medium text-slate-400">
                  {hour}
                </td>
                {DAYS.map((_, dayIndex) => {
                  const slot = slots.find((s) => s.dayIndex === dayIndex && s.hour === hour);
                  if (!slot || !selectedFacility) return <td key={dayIndex} />;

                  const remaining = selectedFacility.maxCapacity - slot.bookedCount;

                  if (slot.status === 'DIDACTIC_BLOCKED') {
                    return (
                      <td key={dayIndex} className="border-r border-slate-800/60 p-1">
                        <div className="rounded bg-amber-500/10 py-2 text-[11px] font-medium text-amber-400 border border-amber-500/20">
                          Curs USV
                        </div>
                      </td>
                    );
                  }

                  if (slot.status === 'OCCUPIED') {
                    return (
                      <td key={dayIndex} className="border-r border-slate-800/60 p-1">
                        <div className="rounded bg-rose-500/10 py-2 text-[11px] font-medium text-rose-400 border border-rose-500/20">
                          Ocupat
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={dayIndex} className="border-r border-slate-800/60 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSlot(slot);
                          setGeneratedPin(null);
                        }}
                        className="w-full rounded border border-emerald-500/30 bg-emerald-500/10 py-2 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/25 hover:text-white"
                      >
                        {selectedFacility.isExclusive
                          ? 'Rezervă'
                          : `${remaining}/${selectedFacility.maxCapacity} libere`}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Confirmare Rezervare */}
      {activeSlot && selectedFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-semibold text-white">
                {generatedPin ? 'Rezervare Confirmată' : 'Confirmă Rezervarea'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSlot(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {generatedPin ? (
              <div className="mt-5 space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <p className="text-sm text-slate-300">
                  Slotul a fost rezervat pentru{' '}
                  <span className="font-semibold text-white">{selectedFacility.name}</span> (
                  {DAYS[activeSlot.dayIndex]}, ora {activeSlot.hour}).
                </p>
                <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4">
                  <p className="text-xs uppercase tracking-wider text-blue-300">
                    Cod PIN Check-in Recepție
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-white">
                    {generatedPin}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSlot(null)}
                  className="w-full rounded-lg bg-slate-800 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Închide
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-sm text-slate-300">
                <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-4">
                  <p>
                    <span className="text-slate-400">Facilitate:</span>{' '}
                    <strong className="text-white">{selectedFacility.name}</strong>
                  </p>
                  <p>
                    <span className="text-slate-400">Ziua:</span>{' '}
                    <strong className="text-white">{DAYS[activeSlot.dayIndex]}</strong>
                  </p>
                  <p>
                    <span className="text-slate-400">Interval orar:</span>{' '}
                    <strong className="text-white">{activeSlot.hour} – +1h</strong>
                  </p>
                </div>
                <p className="text-xs text-slate-400">
                  Notă: Check-in-ul la recepție este obligatoriu în primele 15 minute de la
                  începerea intervalului.
                </p>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveSlot(null)}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Anulează
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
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
