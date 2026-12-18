import { useEffect, useState } from 'react';
import { CalendarOff, CheckCircle2, KeyRound, Plus, TimerOff, Trash2, Wrench } from 'lucide-react';
import {
  checkInWithQr,
  checkInWithPin,
  createAcademicBlock,
  deleteAcademicBlock,
  createMaintenanceBlock,
  deleteMaintenanceBlock,
  triggerNoShowPenalty,
} from '../api/bookingClient';
import { fetchFacilitySlots } from '../api/facilitiesApi';
import { getApiErrorMessage } from '../api/client';
import { DAYS, getNextDateForWeekday } from '../constants/schedule';
import type {
  AcademicBlockRecord,
  BookingRecord,
  MaintenanceBlockRecord,
  UserSession,
} from '../types/booking';
import type { Facility } from '../types/facility';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';

interface CheckInAndAdminPanelProps {
  currentUser: UserSession | null;
  facilities: Facility[];
  bookings: BookingRecord[];
  academicBlocks: AcademicBlockRecord[];
  maintenanceBlocks: MaintenanceBlockRecord[];
  onDataChanged: () => Promise<void>;
}

export const CheckInAndAdminPanel = ({
  currentUser,
  facilities,
  bookings,
  academicBlocks,
  maintenanceBlocks,
  onDataChanged,
}: CheckInAndAdminPanelProps) => {
  const [pinInput, setPinInput] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [pinFeedback, setPinFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [facilityId, setFacilityId] = useState(facilities[0]?.id || '');
  const [dayIndex, setDayIndex] = useState(0);
  const [hour, setHour] = useState('');
  const [courseName, setCourseName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [slotOptions, setSlotOptions] = useState<string[]>([]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [blockFeedback, setBlockFeedback] = useState<string | null>(null);
  const [maintenanceFacilityId, setMaintenanceFacilityId] = useState(facilities[0]?.id || '');
  const [maintenanceReason, setMaintenanceReason] = useState('');
  const [maintenanceStartDate, setMaintenanceStartDate] = useState('');
  const [maintenanceEndDate, setMaintenanceEndDate] = useState('');
  const [maintenanceStartTime, setMaintenanceStartTime] = useState('08:00');
  const [maintenanceEndTime, setMaintenanceEndTime] = useState('21:00');
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);
  const [maintenanceFeedback, setMaintenanceFeedback] = useState<string | null>(null);

  const activeFacilityId = facilities.some((f) => f.id === facilityId)
    ? facilityId
    : facilities[0]?.id || '';
  const activeMaintenanceFacilityId = facilities.some((f) => f.id === maintenanceFacilityId)
    ? maintenanceFacilityId
    : facilities[0]?.id || '';
  const pending = bookings.filter((b) => b.status === 'CONFIRMED');

  useEffect(() => {
    if (!activeFacilityId) return;

    let ignore = false;
    fetchFacilitySlots(activeFacilityId, getNextDateForWeekday(dayIndex))
      .then((slots) => {
        if (ignore) return;
        const hours = slots.map((slot) => slot.startTime);
        setSlotOptions(hours);
        setHour((current) => (hours.includes(current) ? current : hours[0] || ''));
        setScheduleError(null);
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setScheduleError(getApiErrorMessage(error, 'Nu s-a putut prelua orarul facilității.'));
        }
      });

    return () => {
      ignore = true;
    };
  }, [activeFacilityId, dayIndex]);

  const handlePinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await checkInWithPin(pinInput);
      setPinFeedback({ ok: true, text: `Validat: ${res.userName} (${res.facilityName}, ${res.hour})` });
      setPinInput('');
      await onDataChanged();
    } catch (err) {
      setPinFeedback({ ok: false, text: getApiErrorMessage(err, 'PIN invalid.') });
    }
  };

  const handleQrVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await checkInWithQr(qrInput);
      setPinFeedback({ ok: true, text: `Validat: ${res.userName} (${res.facilityName}, ${res.hour})` });
      setQrInput('');
      await onDataChanged();
    } catch (error) {
      setPinFeedback({ ok: false, text: getApiErrorMessage(error, 'Codul QR nu a putut fi validat.') });
    }
  };

  const handleNoShow = async (id: string) => {
    try {
      setOperationError(null);
      await triggerNoShowPenalty(id);
      await onDataChanged();
    } catch (error) {
      setOperationError(getApiErrorMessage(error, 'Eroare la marcarea rezervării ca no-show.'));
    }
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeFacilityId || !hour) {
      setOperationError('Autentifică-te și alege un slot valid.');
      return;
    }
    try {
      setOperationError(null);
      setBlockFeedback(null);
      await createAcademicBlock(currentUser, activeFacilityId, dayIndex, hour, courseName, startDate, endDate);
      setCourseName('');
      setBlockFeedback(`Blocaj didactic adăugat pentru ${DAYS[dayIndex]}, ora ${hour}.`);
      await onDataChanged();
    } catch (err) {
      setOperationError(getApiErrorMessage(err, 'Eroare la blocare.'));
    }
  };

  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMaintenanceFacilityId) {
      setMaintenanceError('Alege o facilitate validă.');
      return;
    }

    try {
      setMaintenanceError(null);
      setMaintenanceFeedback(null);
      const result = await createMaintenanceBlock({
        facilityId: activeMaintenanceFacilityId,
        reason: maintenanceReason.trim(),
        startDate: maintenanceStartDate,
        endDate: maintenanceEndDate,
        startTime: maintenanceStartTime,
        endTime: maintenanceEndTime,
      });
      setMaintenanceFeedback(
        `Mentenanța a fost programată. Rezervări anulate automat: ${result.cancelledBookingsCount}.`,
      );
      setMaintenanceReason('');
      await onDataChanged();
    } catch (error) {
      setMaintenanceError(getApiErrorMessage(error, 'Eroare la programarea mentenanței.'));
    }
  };

  const handleMaintenanceDelete = async (id: string) => {
    try {
      setMaintenanceError(null);
      setMaintenanceFeedback(null);
      await deleteMaintenanceBlock(id);
      setMaintenanceFeedback('Blocajul de mentenanță a fost șters.');
      await onDataChanged();
    } catch (error) {
      setMaintenanceError(getApiErrorMessage(error, 'Eroare la ștergerea mentenanței.'));
    }
  };

  return (
    <div className="space-y-6">
      {operationError && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
          {operationError}
        </div>
      )}
      {currentUser?.role === 'ADMIN' && (
      <Card title="Recepție: Validare Prezență Check-in (PIN)" icon={<KeyRound className="h-4 w-4 text-[#0071E3]" />}>
        <form onSubmit={handlePinVerify} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Cod PIN 4 cifre"
            className="w-48 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 font-mono text-sm tracking-widest text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
            required
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4" /> Validează PIN
          </button>
        </form>
        {pinFeedback && (
          <p className={`mt-2 text-xs font-medium ${pinFeedback.ok ? 'text-[#1B8738]' : 'text-[#FF3B30]'}`}>
            {pinFeedback.text}
          </p>
        )}

        <form onSubmit={handleQrVerify} className="mt-4 border-t border-black/[0.06] pt-4">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Validare rapidă cod QR (paste/scanner)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Scanează sau lipește codul QR"
              className="min-w-64 flex-1 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 font-mono text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
              required
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0071E3]/20 bg-[#0071E3]/[0.06] px-4 py-2 text-xs font-medium text-[#0071E3] transition hover:bg-[#0071E3]/[0.12]"
            >
              Validează cod QR
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-black/[0.06] pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Rezervări în așteptare ({pending.length}):
          </p>
          {pending.length === 0 ? (
            <EmptyState message="Nicio rezervare activă în fereastra de check-in." />
          ) : (
            <div className="divide-y divide-black/[0.04] rounded-2xl border border-black/[0.06] bg-white overflow-hidden">
              {pending.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs transition hover:bg-[#F5F5F7]/80">
                  <span className="text-[#1D1D1F]">
                    <strong className="font-semibold text-[#1D1D1F]">{b.userName}</strong> — {b.facilityName} ({b.bookingDate}, {DAYS[b.dayIndex]}, {b.hour}) | PIN:{' '}
                    <strong className="font-mono text-[#0071E3] font-semibold">{b.pinCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNoShow(b.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/10 px-3 py-1.5 text-xs font-medium text-[#B25E00] hover:bg-[#FF9500]/20 transition"
                  >
                    <TimerOff className="h-3.5 w-3.5" /> Marchează No-Show
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
      )}

      {currentUser && currentUser.role !== 'STUDENT' && (
      <Card title="Blocare Orar Didactic Recurent" icon={<CalendarOff className="h-4 w-4 text-[#FF9500]" />}>
        <form onSubmit={handleBlockSubmit} className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Facilitate</label>
            <select
              value={activeFacilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Ziua săptămânii</label>
            <select
              value={dayIndex}
              onChange={(e) => setDayIndex(Number(e.target.value))}
              className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
            >
              {DAYS.map((d, idx) => (
                <option key={d} value={idx}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Interval orar</label>
            <select
              value={hour}
              onChange={(e) => setHour(e.target.value)}
              className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
            >
              {slotOptions.map((slotHour) => (
                <option key={slotHour} value={slotHour}>{slotHour}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Denumire curs / grupă</label>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Data început semestru</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Data sfârșit semestru</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
          </div>
          <div className="md:col-span-3 pt-1">
            <button
              type="submit"
              disabled={!hour}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Blochează Slot Semestrial
            </button>
          </div>
        </form>
        {blockFeedback && <p className="mt-3 text-xs font-medium text-[#1B8738]">{blockFeedback}</p>}
        {scheduleError && <p role="alert" className="mt-3 text-xs text-[#C92A20]">{scheduleError}</p>}

        {academicBlocks.length > 0 && (
          <div className="mt-5 divide-y divide-black/[0.04] rounded-2xl border border-black/[0.06] bg-white overflow-hidden">
            {academicBlocks.map((b) => {
              const canDelete = currentUser.role === 'ADMIN' || !b.professorId || b.professorId === currentUser.id;
              return (
                <div key={b.id} className="flex items-center justify-between gap-2 px-4 py-3 text-xs transition hover:bg-[#F5F5F7]/80">
                  <span className="text-[#1D1D1F]">
                    <strong className="text-[#9A6700] font-semibold">{b.courseName}</strong>
                    {b.facilityName ? ` · ${b.facilityName}` : ''} ({DAYS[b.dayIndex]}, {b.hour} • {b.startDate} → {b.endDate}) — <span className="text-[#86868B]">{b.professorName}</span>
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          setOperationError(null);
                          setBlockFeedback(null);
                          await deleteAcademicBlock(b.id);
                          await onDataChanged();
                        } catch (error) {
                          setOperationError(getApiErrorMessage(error, 'Eroare la ștergerea blocajului.'));
                        }
                      }}
                      className="rounded-lg p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
                      title="Șterge blocajul"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
      )}

      {currentUser?.role === 'ADMIN' && (
        <Card title="Programare Mentenanță Facilități" icon={<Wrench className="h-4 w-4 text-[#A855F7]" />}>
          <form onSubmit={handleMaintenanceSubmit} className="grid grid-cols-1 items-end gap-3.5 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Facilitate</label>
              <select
                value={activeMaintenanceFacilityId}
                onChange={(e) => setMaintenanceFacilityId(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              >
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>{facility.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Motiv</label>
              <input
                type="text"
                value={maintenanceReason}
                onChange={(e) => setMaintenanceReason(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Data început</label>
              <input
                type="date"
                value={maintenanceStartDate}
                onChange={(e) => setMaintenanceStartDate(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Data sfârșit</label>
              <input
                type="date"
                value={maintenanceEndDate}
                onChange={(e) => setMaintenanceEndDate(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Ora început</label>
                <input
                  type="time"
                  value={maintenanceStartTime}
                  onChange={(e) => setMaintenanceStartTime(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">Ora sfârșit</label>
                <input
                  type="time"
                  value={maintenanceEndTime}
                  onChange={(e) => setMaintenanceEndTime(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
                  required
                />
              </div>
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#9333EA] active:scale-[0.99]"
              >
                <Plus className="h-4 w-4" /> Programează mentenanța
              </button>
            </div>
          </form>

          {maintenanceError && (
            <p role="alert" className="mt-3 rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
              {maintenanceError}
            </p>
          )}
          {maintenanceFeedback && <p className="mt-3 text-xs font-medium text-[#1B8738]">{maintenanceFeedback}</p>}

          <div className="mt-5 border-t border-black/[0.06] pt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#86868B]">Blocaje de mentenanță existente</h3>
            {maintenanceBlocks.length === 0 ? (
              <EmptyState message="Nu există mentenanțe programate." />
            ) : (
              <div className="divide-y divide-black/[0.04] rounded-2xl border border-black/[0.06] bg-white">
                {maintenanceBlocks.map((block) => (
                  <div key={block.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs transition hover:bg-[#F5F5F7]/80">
                    <span className="text-[#1D1D1F]">
                      <strong className="font-semibold text-[#7E22CE]">{block.facilityName}</strong>
                      {' · '}{block.reason} ({block.startDate} {block.startTime} → {block.endDate} {block.endTime})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleMaintenanceDelete(block.id)}
                      className="rounded-lg p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
                      title="Șterge blocajul de mentenanță"
                      aria-label="Șterge blocajul de mentenanță"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
