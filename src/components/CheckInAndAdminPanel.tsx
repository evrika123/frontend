import { useState } from 'react';
import { CalendarOff, CheckCircle2, KeyRound, Plus, TimerOff, Trash2 } from 'lucide-react';
import {
  checkInWithPin,
  createAcademicBlock,
  deleteAcademicBlock,
  triggerNoShowPenalty,
} from '../api/bookingClient';
import { DAYS, HOURS } from '../constants/schedule';
import type { AcademicBlockRecord, BookingRecord, UserSession } from '../types/booking';
import type { Facility } from '../types/facility';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';

interface CheckInAndAdminPanelProps {
  currentUser: UserSession | null;
  facilities: Facility[];
  bookings: BookingRecord[];
  academicBlocks: AcademicBlockRecord[];
  onDataChanged: () => Promise<void>;
}

export const CheckInAndAdminPanel = ({
  currentUser,
  facilities,
  bookings,
  academicBlocks,
  onDataChanged,
}: CheckInAndAdminPanelProps) => {
  const [pinInput, setPinInput] = useState('');
  const [pinFeedback, setPinFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [facilityId, setFacilityId] = useState(facilities[0]?.id || '');
  const [dayIndex, setDayIndex] = useState(0);
  const [hour, setHour] = useState('10:00');
  const [courseName, setCourseName] = useState('Educație Fizică - FIESC Anul II');
  const [startDate, setStartDate] = useState('2026-10-01');
  const [endDate, setEndDate] = useState('2027-01-31');

  const activeFacilityId = facilityId || facilities[0]?.id || '';
  const pending = bookings.filter((b) => b.status === 'CONFIRMED');

  const handlePinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await checkInWithPin(pinInput);
      setPinFeedback({ ok: true, text: `Validat: ${res.userName} (${res.facilityName}, ${res.hour})` });
      setPinInput('');
      await onDataChanged();
    } catch (err) {
      setPinFeedback({ ok: false, text: err instanceof Error ? err.message : 'PIN invalid.' });
    }
  };

  const handleNoShow = async (id: string) => {
    await triggerNoShowPenalty(id);
    await onDataChanged();
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeFacilityId) return alert('Autentifică-te ca profesor/admin.');
    try {
      await createAcademicBlock(currentUser, activeFacilityId, dayIndex, hour, courseName, startDate, endDate);
      await onDataChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Eroare la blocare.');
    }
  };

  return (
    <div className="space-y-6">
      <Card title="Recepție: Validare Prezență Check-in (PIN)" icon={<KeyRound className="h-4 w-4 text-[#0071E3]" />}>
        <form onSubmit={handlePinVerify} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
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
                    <strong className="font-semibold text-[#1D1D1F]">{b.userName}</strong> — {b.facilityName} ({DAYS[b.dayIndex]}, {b.hour}) | PIN:{' '}
                    <strong className="font-mono text-[#0071E3] font-semibold">{b.pinCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNoShow(b.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/10 px-3 py-1.5 text-xs font-medium text-[#B25E00] hover:bg-[#FF9500]/20 transition"
                  >
                    <TimerOff className="h-3.5 w-3.5" /> Simulează No-Show (15m)
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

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
              {DAYS.slice(0, 5).map((d, idx) => (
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
              {HOURS.map((h) => (
                <option key={h} value={h}>{h}</option>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" /> Blochează Slot Semestrial
            </button>
          </div>
        </form>

        {academicBlocks.length > 0 && (
          <div className="mt-5 divide-y divide-black/[0.04] rounded-2xl border border-black/[0.06] bg-white overflow-hidden">
            {academicBlocks.map((b) => (
              <div key={b.id} className="flex items-center justify-between px-4 py-3 text-xs transition hover:bg-[#F5F5F7]/80">
                <span className="text-[#1D1D1F]">
                  <strong className="text-[#9A6700] font-semibold">{b.courseName}</strong> ({DAYS[b.dayIndex]}, {b.hour} • {b.startDate} → {b.endDate})
                </span>
                <button
                  type="button"
                  onClick={async () => { await deleteAcademicBlock(b.id); await onDataChanged(); }}
                  className="rounded-lg p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
                  title="Șterge blocajul"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

