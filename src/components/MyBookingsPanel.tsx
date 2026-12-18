import { useState } from 'react';
import { Ban, KeyRound, ListOrdered } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { cancelBooking, leaveWaitlist } from '../api/bookingClient';
import { getApiErrorMessage } from '../api/client';
import { DAYS } from '../constants/schedule';
import type {
  BookingRecord,
  BookingStatus,
  PenaltyRecord,
  UserSession,
  WaitlistRecord,
} from '../types/booking';

interface MyBookingsPanelProps {
  currentUser: UserSession | null;
  bookings: BookingRecord[];
  waitlist: WaitlistRecord[];
  penalties: PenaltyRecord[];
  onDataChanged: () => Promise<void>;
}

const STATUS_LABEL: Record<BookingStatus, string> = {
  CONFIRMED: 'Confirmată',
  CHECKED_IN: 'Check-in efectuat',
  COMPLETED: 'Finalizată',
  NO_SHOW: 'No-show',
  CANCELLED_STUDENT: 'Anulată',
  CANCELLED_ADMIN: 'Anulată de administrator',
};

const STATUS_CLASS: Record<BookingStatus, string> = {
  CONFIRMED: 'bg-[#34C759]/10 text-[#1B8738]',
  CHECKED_IN: 'bg-[#0071E3]/10 text-[#0071E3]',
  COMPLETED: 'bg-[#86868B]/10 text-[#6E6E73]',
  NO_SHOW: 'bg-[#FF3B30]/10 text-[#C92A20]',
  CANCELLED_STUDENT: 'bg-[#86868B]/10 text-[#6E6E73]',
  CANCELLED_ADMIN: 'bg-[#86868B]/10 text-[#6E6E73]',
};

export const MyBookingsPanel = ({
  currentUser,
  bookings,
  waitlist,
  penalties,
  onDataChanged,
}: MyBookingsPanelProps) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [visibleQrBookingId, setVisibleQrBookingId] = useState<string | null>(null);
  const [copiedQrBookingId, setCopiedQrBookingId] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <section className="rounded-2xl border border-black/[0.06] bg-white p-8 text-center text-sm text-[#86868B]">
        Autentifică-te pentru a vedea rezervările și codurile PIN.
      </section>
    );
  }

  const isAdmin = currentUser.role === 'ADMIN';
  const myBookings = isAdmin
    ? bookings
    : bookings.filter((booking) => booking.userId === currentUser.id);
  const myWaitlist = waitlist.filter(
    (entry) => (isAdmin || entry.userId === currentUser.id) && entry.status === 'WAITING',
  );
  const myStrikes = penalties.filter(
    (penalty) => isAdmin || penalty.userId === currentUser.id,
  ).length;
  const activeCount = myBookings.filter(
    (booking) => booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN',
  ).length;

  const handleCancel = async (id: string) => {
    if (!window.confirm('Anulezi rezervarea? Locul va fi eliberat imediat.')) return;
    try {
      setErrorMessage(null);
      await cancelBooking(id);
      await onDataChanged();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Eroare la anularea rezervării.'));
    }
  };

  const handleCopyQrPayload = async (bookingId: string, payload: string) => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedQrBookingId(bookingId);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Nu s-a putut copia codul QR.'));
    }
  };

  const handleLeaveWaitlist = async (id: string) => {
    if (!window.confirm('Părăsești această listă de așteptare?')) return;
    try {
      setErrorMessage(null);
      await leaveWaitlist(id);
      await onDataChanged();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Eroare la părăsirea listei de așteptare.'));
    }
  };

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
          {errorMessage}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-[#86868B]">{isAdmin ? 'Rezervări active în campus' : 'Cotă rezervări active'}</p>
          <p className="mt-1 text-2xl font-semibold text-[#1D1D1F]">
            {isAdmin ? activeCount : `${activeCount} / 2`}
          </p>
        </section>
        <section className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-[#86868B]">Listă de așteptare</p>
          <p className="mt-1 text-2xl font-semibold text-[#0071E3]">{myWaitlist.length}</p>
        </section>
        <section className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-[#86868B]">{isAdmin ? 'Penalizări active în campus' : 'Penalizări (No-Show)'}</p>
          <p className={`mt-1 text-2xl font-semibold ${!isAdmin && myStrikes >= 2 ? 'text-[#FF3B30]' : 'text-[#1B8738]'}`}>
            {isAdmin ? myStrikes : `${myStrikes} / 2`}
          </p>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <div className="border-b border-black/[0.06] px-6 py-4">
          <h2 className="text-base font-semibold text-[#1D1D1F]">
            {isAdmin ? 'Toate rezervările & coduri PIN' : 'Rezervările mele & coduri PIN'}
          </h2>
        </div>
        {myBookings.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#86868B]">Nu există rezervări înregistrate.</p>
        ) : (
          <div className="divide-y divide-black/[0.04]">
            {myBookings.map((booking) => {
              const qrPayload = booking.qrPayload ?? `CSB-USV:${booking.id}:${booking.pinCode}`;
              const isQrVisible = visibleQrBookingId === booking.id;
              return (
                <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1D1D1F]">
                      {booking.facilityName}
                      {isAdmin && <span className="ml-2 text-xs font-normal text-[#6E6E73]">· {booking.userName}</span>}
                    </p>
                    <p className="text-xs text-[#86868B]">
                      {booking.bookingDate} · {DAYS[booking.dayIndex]}, ora {booking.hour}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {booking.status === 'CONFIRMED' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0071E3]/10 px-2.5 py-1 text-xs font-medium text-[#0071E3]">
                        <KeyRound className="h-3 w-3" /> PIN: {booking.pinCode}
                      </span>
                    )}
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_CLASS[booking.status]}`}>
                      {STATUS_LABEL[booking.status]}
                    </span>
                    {booking.status === 'CONFIRMED' && (
                      <>
                        <button
                          type="button"
                          aria-expanded={isQrVisible}
                          onClick={() => setVisibleQrBookingId(isQrVisible ? null : booking.id)}
                          className="rounded-lg border border-[#0071E3]/20 px-2.5 py-1 text-xs font-medium text-[#0071E3] hover:bg-[#0071E3]/[0.06]"
                        >
                          {isQrVisible ? 'Ascunde QR' : 'Arată QR'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCancel(booking.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FF3B30]/20 px-2.5 py-1 text-xs text-[#C92A20] hover:bg-[#FF3B30]/[0.06]"
                        >
                          <Ban className="h-3.5 w-3.5" /> Anulează
                        </button>
                      </>
                    )}
                  </div>
                  {booking.status === 'CONFIRMED' && isQrVisible && (
                    <div className="flex w-full flex-col items-center gap-3 rounded-xl border border-black/[0.06] bg-[#FAFAFC] p-4 sm:flex-row">
                      <QRCodeSVG value={qrPayload} size={120} />
                      <div className="min-w-0 flex-1 text-center sm:text-left">
                        <p className="break-all font-mono text-xs text-[#48484A]">{qrPayload}</p>
                        <button
                          type="button"
                          onClick={() => void handleCopyQrPayload(booking.id, qrPayload)}
                          className="mt-2 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1 text-xs font-medium text-[#48484A] hover:bg-[#F5F5F7]"
                        >
                          {copiedQrBookingId === booking.id ? 'Copiat' : 'Copiază'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {myWaitlist.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-2 border-b border-black/[0.06] px-6 py-4">
            <ListOrdered className="h-4 w-4 text-[#FF9500]" />
            <h2 className="text-base font-semibold text-[#1D1D1F]">Poziția pe lista de așteptare</h2>
          </div>
          <div className="divide-y divide-black/[0.04]">
            {myWaitlist.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs">
                <span className="text-[#1D1D1F]">
                  {entry.facilityName} ({entry.bookingDate}, {DAYS[entry.dayIndex]}, {entry.hour})
                  {isAdmin && <span className="ml-2 text-[#86868B]">· {entry.userName}</span>}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#FF9500]/10 px-2.5 py-1 font-medium text-[#9A6700]">Poziția #{entry.position}</span>
                  <button
                    type="button"
                    onClick={() => void handleLeaveWaitlist(entry.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FF3B30]/20 px-2.5 py-1 text-xs text-[#C92A20] hover:bg-[#FF3B30]/[0.06]"
                  >
                    <Ban className="h-3.5 w-3.5" /> Părăsește lista
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
