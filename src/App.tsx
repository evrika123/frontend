import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BarChart3, CalendarDays, RefreshCw, Settings, ShieldAlert, Ticket, X } from 'lucide-react';
import {
  getAcademicBlocks,
  getBookings,
  getMaintenanceBlocks,
  getMyNotifications,
  getPenalties,
  getWaitlistEntries,
} from './api/bookingClient';
import { getApiErrorMessage, setAuthToken } from './api/client';
import { fetchFacilities } from './api/facilitiesApi';
import { AuthBar } from './components/AuthBar';
import { CheckInAndAdminPanel } from './components/CheckInAndAdminPanel';
import { FacilityAdminPanel } from './components/FacilityAdminPanel';
import { MyBookingsPanel } from './components/MyBookingsPanel';
import { NotificationsBell } from './components/NotificationsBell';
import { StatsPanel } from './components/StatsPanel';
import { WeeklyGrid } from './components/WeeklyGrid';
import type {
  AcademicBlockRecord,
  BookingRecord,
  MaintenanceBlockRecord,
  NotificationRecord,
  PenaltyRecord,
  UserSession,
  WaitlistRecord,
} from './types/booking';
import type { Facility } from './types/facility';

type Tab = 'GRID' | 'MY_BOOKINGS' | 'CHECKIN' | 'ADMIN' | 'STATS';

export default function App() {
  const [tab, setTab] = useState<Tab>('GRID');
  const [user, setUser] = useState<UserSession | null>(null);

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRecord[]>([]);
  const [penalties, setPenalties] = useState<PenaltyRecord[]>([]);
  const [blocks, setBlocks] = useState<AcademicBlockRecord[]>([]);
  const [maintenanceBlocks, setMaintenanceBlocks] = useState<MaintenanceBlockRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const notificationRequestId = useRef(0);

  const loadNotifications = useCallback(async (session: UserSession | null) => {
    if (!session) {
      notificationRequestId.current += 1;
      setNotifications([]);
      setUnreadNotificationCount(0);
      return;
    }

    const requestId = notificationRequestId.current + 1;
    notificationRequestId.current = requestId;
    try {
      const result = await getMyNotifications();
      if (notificationRequestId.current !== requestId) return;
      setNotifications(result.items);
      setUnreadNotificationCount(result.unreadCount);
    } catch (error) {
      if (notificationRequestId.current === requestId) {
        console.error('Nu s-au putut încărca notificările.', error);
      }
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoadError(null);
    try {
      const [f, ab, mb] = await Promise.all([
        fetchFacilities(),
        getAcademicBlocks(),
        user?.role === 'ADMIN' ? getMaintenanceBlocks() : Promise.resolve([]),
      ]);
      const [b, w, p] = user
        ? await Promise.all([getBookings(), getWaitlistEntries(), getPenalties()])
        : [[], [], []];
      setFacilities(f);
      setBookings(b);
      setWaitlist(w);
      setPenalties(p);
      setBlocks(ab);
      setMaintenanceBlocks(mb);
      await loadNotifications(user);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Eroare la conectarea cu backend-ul (port 5000).'));
    } finally {
      setLoading(false);
    }
  }, [loadNotifications, user]);

  useEffect(() => {
    let ignore = false;
    const fetchData = async () => {
      setLoadError(null);
      try {
        const [f, ab, mb] = await Promise.all([
          fetchFacilities(),
          getAcademicBlocks(),
          user?.role === 'ADMIN' ? getMaintenanceBlocks() : Promise.resolve([]),
        ]);
        const [b, w, p] = user
          ? await Promise.all([getBookings(), getWaitlistEntries(), getPenalties()])
          : [[], [], []];
        if (!ignore) {
          setFacilities(f);
          setBookings(b);
          setWaitlist(w);
          setPenalties(p);
          setBlocks(ab);
          setMaintenanceBlocks(mb);
        }
      } catch (error) {
        if (!ignore) setLoadError(getApiErrorMessage(error, 'Eroare la conectarea cu backend-ul.'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void fetchData();
    return () => {
      ignore = true;
    };
  }, [user]);

  const handleLogin = (session: UserSession) => {
    setAuthToken(session.token);
    setUser(session);
    void loadNotifications(session);
  };

  const handleLogout = () => {
    notificationRequestId.current += 1;
    setNotifications([]);
    setUnreadNotificationCount(0);
    setAuthToken(null);
    setUser(null);
    setTab('GRID');
    setBookings([]);
    setWaitlist([]);
    setPenalties([]);
    setMaintenanceBlocks([]);
  };

  const navItems: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'GRID', label: 'Calendar Orar', icon: <CalendarDays className="h-4 w-4" /> },
    ...(user ? [{ id: 'MY_BOOKINGS' as const, label: 'Rezervările Mele', icon: <Ticket className="h-4 w-4" /> }] : []),
    ...(user && user.role !== 'STUDENT'
      ? [{ id: 'CHECKIN' as const, label: 'Recepție & Didactic', icon: <ShieldAlert className="h-4 w-4" /> }]
      : []),
    ...(user?.role === 'ADMIN'
      ? [{ id: 'ADMIN' as const, label: 'Facilități', icon: <Settings className="h-4 w-4" /> }]
      : []),
    ...(user?.role === 'ADMIN'
      ? [{ id: 'STATS' as const, label: 'Statistici', icon: <BarChart3 className="h-4 w-4" /> }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F7] p-4 text-[#1D1D1F] sm:p-6 md:p-10 font-sans">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-5 border-b border-black/[0.06] pb-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E6E73] border border-black/[0.04]">
                USV Suceava
              </span>
              <span className="text-xs text-[#86868B]">• Serviciu Campus</span>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
              Campus Sports Booking – USV
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#86868B]">
              Platformă universitară pentru gestiunea și rezervarea bazelor sportive
            </p>
          </div>

          <div className="flex items-center gap-3">
            <nav className="inline-flex flex-wrap gap-1 rounded-xl bg-[#E5E5EA]/70 p-1 border border-black/[0.04]">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-xs font-medium transition-all ${
                    tab === item.id
                      ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] font-semibold'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </nav>
            {user && (
              <NotificationsBell
                items={notifications}
                unreadCount={unreadNotificationCount}
                onRefresh={() => loadNotifications(user)}
              />
            )}
          </div>
        </header>

        <AuthBar currentUser={user} onLogin={handleLogin} onLogout={handleLogout} />

        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]"
          >
            <span>{loadError}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FF3B30]/20 px-2.5 py-1.5 text-xs font-medium hover:bg-[#FF3B30]/10"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Reîncearcă
              </button>
              <button
                type="button"
                aria-label="Închide mesajul de eroare"
                onClick={() => setLoadError(null)}
                className="rounded-lg p-1.5 hover:bg-[#FF3B30]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'GRID' && (
          <WeeklyGrid
            facilities={facilities}
            currentUser={user}
            bookings={bookings}
            waitlist={waitlist}
            onDataChanged={loadAll}
          />
        )}
        {tab === 'MY_BOOKINGS' && user && (
          <MyBookingsPanel
            currentUser={user}
            bookings={bookings}
            waitlist={waitlist}
            penalties={penalties}
            onDataChanged={loadAll}
          />
        )}
        {tab === 'CHECKIN' && user && user.role !== 'STUDENT' && (
          <CheckInAndAdminPanel
            currentUser={user}
            facilities={facilities}
            bookings={bookings}
            academicBlocks={blocks}
            maintenanceBlocks={maintenanceBlocks}
            onDataChanged={loadAll}
          />
        )}
        {tab === 'ADMIN' && user?.role === 'ADMIN' && (
          <FacilityAdminPanel facilities={facilities} loading={loading} onDataChanged={loadAll} />
        )}
        {tab === 'STATS' && user?.role === 'ADMIN' && <StatsPanel />}
      </div>
    </div>
  );
}
