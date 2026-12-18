import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListPlus,
  Users,
  X,
} from 'lucide-react';
import { createBooking, joinWaitlist } from '../api/bookingClient';
import { fetchFacilityWeeklySlots, type FacilitySlot } from '../api/facilitiesApi';
import { getApiErrorMessage } from '../api/client';
import { DAYS, getDateForWeekday } from '../constants/schedule';
import type { BookingRecord, UserSession, WaitlistRecord } from '../types/booking';
import type { Facility } from '../types/facility';
import { SlotCell } from './SlotCell';

interface WeeklyGridProps {
  facilities: Facility[];
  currentUser: UserSession | null;
  bookings: BookingRecord[];
  waitlist: WaitlistRecord[];
  onDataChanged: () => Promise<void>;
}

interface SlotModal {
  dayIndex: number;
  hour: string;
  bookingDate: string;
  isFull: boolean;
  existingBooking?: BookingRecord;
  existingWaitlist?: WaitlistRecord;
}

const MIN_WEEK_OFFSET = -1;
const MAX_WEEK_OFFSET = 4;

export const WeeklyGrid = ({
  facilities,
  currentUser,
  bookings,
  waitlist,
  onDataChanged,
}: WeeklyGridProps) => {
  const [facilityId, setFacilityId] = useState('');
  const [slotModal, setSlotModal] = useState<SlotModal | null>(null);
  const [pinResult, setPinResult] = useState<string | null>(null);
  const [waitlistPos, setWaitlistPos] = useState<number | null>(null);
  const [errorState, setErrorState] = useState<{ message: string; userId: string | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [slots, setSlots] = useState<FacilitySlot[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const facility = facilities.find((item) => item.id === facilityId) || facilities[0] || null;
  const facilityIdForSlots = facility?.id;
  const expectedKey = facilityIdForSlots ? `${facilityIdForSlots}|${weekOffset}` : null;
  const currentUserId = currentUser?.id ?? null;
  const errorMsg = errorState && errorState.userId === currentUserId ? errorState.message : null;

  const setErrorMsg = (message: string | null) => {
    setErrorState(message ? { message, userId: currentUserId } : null);
  };

  useEffect(() => {
    if (!facilityIdForSlots || !expectedKey) return;

    let ignore = false;
    const weekDates = DAYS.map((_, dayIndex) => getDateForWeekday(dayIndex, weekOffset));
    fetchFacilityWeeklySlots(facilityIdForSlots, weekDates)
      .then((weeklySlots) => {
        if (!ignore) {
          setSlots(weeklySlots);
          setLoadedKey(expectedKey);
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setSlots([]);
          setErrorState({
            message: getApiErrorMessage(error, 'Nu s-a putut prelua orarul.'),
            userId: currentUserId,
          });
          setLoadedKey(expectedKey);
        }
      });

    return () => {
      ignore = true;
    };
  }, [facilityIdForSlots, expectedKey, weekOffset, refreshVersion, currentUserId]);

  const closeModal = () => {
    setSlotModal(null);
    setPinResult(null);
    setWaitlistPos(null);
    setErrorMsg(null);
  };

  const handleBook = async () => {
    if (!currentUser || currentUser.role !== 'STUDENT' || !facility || !slotModal || saving) return;
    try {
      setSaving(true);
      setErrorMsg(null);
      const booking = await createBooking(
        currentUser,
        facility,
        slotModal.dayIndex,
        slotModal.hour,
        slotModal.bookingDate,
      );
      await onDataChanged();
      setRefreshVersion((version) => version + 1);
      setPinResult(booking.pinCode);
    } catch (error) {
      setErrorMsg(getApiErrorMessage(error, 'Eroare la rezervare.'));
    } finally {
      setSaving(false);
    }
  };

  const handleWaitlist = async () => {
    if (!currentUser || currentUser.role !== 'STUDENT' || !facility || !slotModal || saving) return;
    try {
      setSaving(true);
      setErrorMsg(null);
      const entry = await joinWaitlist(
        currentUser,
        facility,
        slotModal.dayIndex,
        slotModal.hour,
        slotModal.bookingDate,
      );
      await onDataChanged();
      setRefreshVersion((version) => version + 1);
      setWaitlistPos(entry.position);
    } catch (error) {
      setErrorMsg(getApiErrorMessage(error, 'Eroare la înscriere.'));
    } finally {
      setSaving(false);
    }
  };

  if (!facility) {
    return (
      <div className="rounded-2xl border border-black/[0.06] bg-white p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <CalendarDays className="mx-auto mb-3 h-8 w-8 text-[#86868B]" />
        <p className="text-sm text-[#86868B]">Nu există facilități sportive în baza de date.</p>
      </div>
    );
  }

  const capacity = facility.isExclusive ? 1 : facility.maxCapacity;
  const slotHours = [...new Set(slots.map((slot) => slot.startTime))].sort();
  const slotsLoading = loadedKey !== expectedKey;
  const weekDates = DAYS.map((_, dayIndex) => getDateForWeekday(dayIndex, weekOffset));
  const weekRangeLabel =
    weekOffset === 0 ? 'Săpt. curentă' : `${weekDates[0].slice(5)} – ${weekDates[6].slice(5)}`;

  const userActiveBookings = currentUser?.role === 'STUDENT'
    ? bookings.filter(
        (b) =>
          b.userId === currentUser.id &&
          b.facilityId === facility.id &&
          (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN'),
      )
    : [];

  const userActiveWaitlist = currentUser?.role === 'STUDENT'
    ? waitlist.filter(
        (w) =>
          w.userId === currentUser.id &&
          w.facilityId === facility.id &&
          w.status === 'WAITING',
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <CalendarDays className="h-5 w-5 text-[#0071E3]" />
          <label htmlFor="facilitySelect" className="sr-only">Bază sportivă</label>
          <select
            id="facilitySelect"
            value={facility.id}
            onChange={(event) => {
              setFacilityId(event.target.value);
              closeModal();
            }}
            className="rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 text-sm text-[#1D1D1F]"
          >
            {facilities.map((item) => (
              <option key={item.id} value={item.id}>{item.name} ({item.type})</option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.04] bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#48484A]">
            <Users className="h-3.5 w-3.5 text-[#0071E3]" />
            {capacity} pers. ({facility.isExclusive ? 'Exclusiv' : 'Concurent'})
          </span>
          <div className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1">
            <button
              type="button"
              aria-label="Săptămâna anterioară"
              disabled={weekOffset <= MIN_WEEK_OFFSET}
              onClick={() => {
                setWeekOffset((prev) => Math.max(MIN_WEEK_OFFSET, prev - 1));
                closeModal();
              }}
              className="rounded-lg p-1 text-[#48484A] transition hover:bg-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Revino la săptămâna curentă"
              onClick={() => {
                setWeekOffset(0);
                closeModal();
              }}
              className="min-w-[104px] rounded-lg px-2 py-1 text-xs font-medium text-[#1D1D1F] transition hover:bg-white"
            >
              {weekRangeLabel}
            </button>
            <button
              type="button"
              aria-label="Săptămâna următoare"
              disabled={weekOffset >= MAX_WEEK_OFFSET}
              onClick={() => {
                setWeekOffset((prev) => Math.min(MAX_WEEK_OFFSET, prev + 1));
                closeModal();
              }}
              className="rounded-lg p-1 text-[#48484A] transition hover:bg-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#6E6E73]">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#34C759]" />Disponibil</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#0071E3]" />Rezervat de tine</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#C7C7CC]" />Ocupat</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#FF9500]" />Curs USV</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#C084FC]" />Mentenanță</span>
        </div>
      </div>

      {errorMsg && !slotModal && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
          {errorMsg}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <table className="w-full min-w-[820px] border-collapse text-center text-xs">
          <thead>
            <tr className="border-b border-black/[0.06] bg-[#FAFAFC] text-[#6E6E73]">
              <th className="w-24 border-r border-black/[0.06] px-3 py-3.5">
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Ora</span>
              </th>
              {DAYS.map((day, dayIndex) => (
                <th key={day} className="border-r border-black/[0.06] px-3 py-3.5">
                  {day}<span className="mt-1 block text-[10px] font-normal">{weekDates[dayIndex]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.04]">
            {slotsLoading ? (
              <tr><td colSpan={8} className="p-8 text-center text-[#86868B]">Se încarcă orarul din baza de date…</td></tr>
            ) : slotHours.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-[#86868B]">Nu există sloturi configurate în baza de date.</td></tr>
            ) : slotHours.map((hour) => (
              <tr key={hour} className="transition-colors hover:bg-[#FAFAFC]/50">
                <td className="border-r border-black/[0.06] bg-[#FAFAFC]/70 py-2.5 font-mono text-[#86868B]">{hour}</td>
                {DAYS.map((_, dayIndex) => {
                  const slot = slots.find((item) => item.dayIndex === dayIndex && item.startTime === hour);
                  if (!slot) {
                    return <td key={dayIndex} className="border-r border-black/[0.04] p-1.5 text-[#C7C7CC]">—</td>;
                  }
                  const isFull = slot.status === 'OCCUPIED';
                  const isDidactic = slot.status === 'DIDACTIC_BLOCKED';
                  const isPast = slot.status === 'PAST';
                  const existingBooking = userActiveBookings.find(
                    (b) => b.bookingDate === slot.bookingDate && b.hour === hour,
                  );
                  const existingWaitlist = userActiveWaitlist.find(
                    (w) => w.bookingDate === slot.bookingDate && w.hour === hour,
                  );

                  return (
                    <td key={dayIndex} className="border-r border-black/[0.04] p-1.5">
                      <SlotCell
                        isDidactic={isDidactic}
                        didacticTitle={slot.academicBlock?.courseName}
                        isMaintenance={slot.status === 'MAINTENANCE'}
                        maintenanceTitle={slot.maintenanceBlock?.reason}
                        isPast={isPast}
                        isFull={isFull}
                        isExclusive={facility.isExclusive}
                        remaining={slot.remaining}
                        capacity={slot.capacity}
                        waitlistCount={slot.waitlistCount}
                        userBooked={Boolean(existingBooking)}
                        userWaitlistPosition={existingWaitlist?.position}
                        onClick={() => {
                          if (!currentUser) {
                            setErrorMsg('Autentifică-te mai întâi cu contul USV.');
                            return;
                          }
                          if (currentUser.role !== 'STUDENT') {
                            setErrorMsg('Doar studenții pot crea rezervări sau intra în lista de așteptare.');
                            return;
                          }
                          setErrorMsg(null);
                          setPinResult(null);
                          setWaitlistPos(null);
                          setSlotModal({
                            dayIndex,
                            hour,
                            bookingDate: slot.bookingDate,
                            isFull,
                            existingBooking,
                            existingWaitlist,
                          });
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {slotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-dialog-title"
            className="w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
          >
            <div className="flex items-start justify-between border-b border-black/[0.06] pb-4">
              <div>
                <h2 id="booking-dialog-title" className="text-lg font-semibold text-[#1D1D1F]">
                  {pinResult || slotModal.existingBooking
                    ? 'Rezervare confirmată'
                    : waitlistPos || slotModal.existingWaitlist
                      ? 'Lista de așteptare'
                      : slotModal.isFull
                        ? 'Slot ocupat'
                        : 'Confirmă rezervarea'}
                </h2>
                <p className="mt-0.5 text-xs text-[#86868B]">
                  {facility.name} · {slotModal.bookingDate} · {DAYS[slotModal.dayIndex]}, {slotModal.hour}
                </p>
              </div>
              <button
                type="button"
                aria-label="Închide"
                onClick={closeModal}
                className="rounded-full bg-[#F5F5F7] p-1.5 text-[#6E6E73] hover:bg-[#E5E5EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pinResult ? (
              <div className="space-y-4 pt-5 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#34C759]" />
                <div className="rounded-2xl border border-[#0071E3]/15 bg-[#0071E3]/[0.05] p-4">
                  <p className="text-xs text-[#6E6E73]">Cod PIN Check-in</p>
                  <p className="font-mono text-3xl font-bold tracking-[0.2em] text-[#0071E3]">{pinResult}</p>
                </div>
                <button type="button" onClick={closeModal} className="w-full rounded-xl bg-[#0071E3] py-2.5 text-sm font-medium text-white hover:bg-[#0077ED]">Închide</button>
              </div>
            ) : slotModal.existingBooking ? (
              <div className="space-y-4 pt-5 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#0071E3]" />
                <p className="text-sm text-[#48484A]">
                  Ai deja o rezervare activă ({slotModal.existingBooking.status === 'CHECKED_IN' ? 'Check-in efectuat' : 'Confirmată'}) pentru acest interval.
                </p>
                {slotModal.existingBooking.status === 'CONFIRMED' && (
                  <div className="rounded-2xl border border-[#0071E3]/15 bg-[#0071E3]/[0.05] p-4">
                    <p className="text-xs text-[#6E6E73]">Cod PIN Check-in</p>
                    <p className="font-mono text-3xl font-bold tracking-[0.2em] text-[#0071E3]">{slotModal.existingBooking.pinCode}</p>
                  </div>
                )}
                <button type="button" onClick={closeModal} className="w-full rounded-xl bg-[#0071E3] py-2.5 text-sm font-medium text-white hover:bg-[#0077ED]">Închide</button>
              </div>
            ) : waitlistPos || slotModal.existingWaitlist ? (
              <div className="space-y-4 pt-5 text-center">
                <ListPlus className="mx-auto h-10 w-10 text-[#FF9500]" />
                <p className="text-sm text-[#6E6E73]">
                  Ești pe poziția <strong className="text-[#1D1D1F]">#{waitlistPos ?? slotModal.existingWaitlist?.position}</strong> în coada de așteptare.
                </p>
                <button type="button" onClick={closeModal} className="w-full rounded-xl bg-[#0071E3] py-2.5 text-sm font-medium text-white hover:bg-[#0077ED]">Închide</button>
              </div>
            ) : (
              <div className="space-y-4 pt-5">
                {errorMsg && (
                  <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-xs text-[#C92A20]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />{errorMsg}
                  </div>
                )}
                <p className="text-sm text-[#48484A]">
                  {slotModal.isFull
                    ? 'Acest interval este ocupat. Te poți înscrie pe lista de așteptare.'
                    : `Confirmi rezervarea pentru ${DAYS[slotModal.dayIndex]}, ora ${slotModal.hour}?`}
                </p>
                <div className="flex justify-end gap-2 border-t border-black/[0.06] pt-4">
                  <button type="button" onClick={closeModal} className="rounded-xl border border-black/[0.08] px-4 py-2 text-xs font-medium text-[#48484A] hover:bg-[#F5F5F7]">Anulează</button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={slotModal.isFull ? handleWaitlist : handleBook}
                    className="rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#0077ED] disabled:cursor-wait disabled:opacity-60"
                  >
                    {saving ? 'Se procesează…' : slotModal.isFull ? 'Intră pe lista de așteptare' : 'Confirmă'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
