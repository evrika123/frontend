import { useEffect, useState } from 'react';
import { Pencil, Trash2, Plus, X, Check, CalendarDays, Settings, RefreshCw, ListChecks } from 'lucide-react';
import {
  fetchFacilities,
  createFacility,
  updateFacility,
  deleteFacility,
} from './api/facilitiesApi';
import {
  getAcademicBlocks,
  getBookings,
  getPenalties,
  getWaitlistEntries,
} from './api/bookingClient';
import { MyBookingsPanel } from './components/MyBookingsPanel';
import { WeeklyGrid } from './components/WeeklyGrid';
import { AuthBar } from './components/AuthBar';
import { fetchUsersFromDb } from './api/authApi';
import type {
  AcademicBlockRecord,
  BookingRecord,
  PenaltyRecord,
  UserSession,
  WaitlistRecord,
} from './types/booking';
import type { Facility, FacilityType } from './types/facility';

type ActiveTab = 'GRID' | 'BOOKINGS' | 'ADMIN';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    const saved = localStorage.getItem('csb_user_session');
    if (saved) {
      try {
        return JSON.parse(saved) as UserSession;
      } catch {
        return null;
      }
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('GRID');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRecord[]>([]);
  const [penalties, setPenalties] = useState<PenaltyRecord[]>([]);
  const [academicBlocks, setAcademicBlocks] = useState<AcademicBlockRecord[]>([]);

  const [name, setName] = useState<string>('');
  const [type, setType] = useState<FacilityType>('FOOTBALL');
  const [maxCapacity, setMaxCapacity] = useState<number>(1);
  const [isExclusive, setIsExclusive] = useState<boolean>(true);

  const refreshBookingData = async () => {
    const [bookingData, waitlistData, penaltyData, blockData] = await Promise.all([
      getBookings(),
      getWaitlistEntries(),
      getPenalties(),
      getAcademicBlocks(),
    ]);
    setBookings(bookingData);
    setWaitlist(waitlistData);
    setPenalties(penaltyData);
    setAcademicBlocks(blockData);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchFacilities();
      setFacilities(data);
    } catch {
      alert('Eroare la conectarea cu serverul backend (port 5000).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    Promise.all([getBookings(), getWaitlistEntries(), getPenalties(), getAcademicBlocks()])
      .then(([bookingData, waitlistData, penaltyData, blockData]) => {
        if (ignore) return;
        setBookings(bookingData);
        setWaitlist(waitlistData);
        setPenalties(penaltyData);
        setAcademicBlocks(blockData);
      })
      .catch((error: unknown) => {
        if (!ignore) {
          alert(error instanceof Error ? error.message : 'Eroare la încărcarea rezervărilor.');
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchFacilities()
      .then((data) => {
        if (!ignore) {
          setFacilities(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          alert('Eroare la conectarea cu serverul backend (port 5000).');
          setLoading(false);
        }
      });

    // Inițializare sesiune din baza de date dacă nu există salvată
    if (!localStorage.getItem('csb_user_session')) {
      fetchUsersFromDb()
        .then((users) => {
          if (!ignore && users.length > 0) {
            setCurrentUser(users[0]);
            localStorage.setItem('csb_user_session', JSON.stringify(users[0]));
          }
        })
        .catch(() => {});
    }

    return () => {
      ignore = true;
    };
  }, []);

  const handleUserChange = (user: UserSession | null) => {
    setCurrentUser(user);
    if (user) {
      localStorage.setItem('csb_user_session', JSON.stringify(user));
    } else {
      localStorage.removeItem('csb_user_session');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setType('FOOTBALL');
    setMaxCapacity(1);
    setIsExclusive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      if (editingId) {
        await updateFacility(editingId, { name, type, maxCapacity, isExclusive });
      } else {
        await createFacility({ name, type, maxCapacity, isExclusive });
      }
      resetForm();
      await loadData();
    } catch {
      alert('Eroare la salvarea modificărilor.');
    }
  };

  const handleEditClick = (facility: Facility) => {
    setEditingId(facility.id);
    setName(facility.name);
    setType(facility.type);
    setMaxCapacity(facility.maxCapacity);
    setIsExclusive(facility.isExclusive);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Sigur dorești să ștergi această facilitate?')) return;
    try {
      await deleteFacility(id);
      if (editingId === id) resetForm();
      await loadData();
    } catch {
      alert('Eroare la ștergerea facilității.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] p-4 sm:p-6 md:p-10 font-sans">
      <div className="mx-auto max-w-6xl space-y-7">
        {/* Apple Style Header */}
        <header className="flex flex-col justify-between gap-5 border-b border-black/[0.06] pb-6 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E6E73] border border-black/[0.04]">
                USV Suceava
              </span>
              <span className="text-xs text-[#86868B]">• Serviciu Campus</span>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
              Campus Sports Booking
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#86868B]">
              Platformă universitară pentru gestiunea și rezervarea bazelor sportive
            </p>
          </div>

          {/* Segmented Control Navigation */}
          <nav className="inline-flex rounded-xl bg-[#E5E5EA]/70 p-1 border border-black/[0.04]">
            <button
              type="button"
              onClick={() => setActiveTab('GRID')}
              className={`inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium transition-all ${
                activeTab === 'GRID'
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] font-semibold'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Calendar Săptămânal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('BOOKINGS')}
              className={`inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium transition-all ${
                activeTab === 'BOOKINGS'
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] font-semibold'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" /> Rezervările mele
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ADMIN')}
              className={`inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium transition-all ${
                activeTab === 'ADMIN'
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] font-semibold'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Settings className="h-3.5 w-3.5" /> Administrare Facilități
            </button>
          </nav>
        </header>

        {/* Bara de Autentificare și Comutare Roluri */}
        <AuthBar
          currentUser={currentUser}
          onLogin={handleUserChange}
          onLogout={() => handleUserChange(null)}
        />

        {activeTab === 'GRID' ? (
          <WeeklyGrid
            facilities={facilities}
            currentUser={currentUser}
            bookings={bookings}
            waitlist={waitlist}
            academicBlocks={academicBlocks}
            onDataChanged={refreshBookingData}
          />
        ) : activeTab === 'BOOKINGS' ? (
          <MyBookingsPanel
            currentUser={currentUser}
            bookings={bookings}
            waitlist={waitlist}
            penalties={penalties}
            onDataChanged={refreshBookingData}
          />
        ) : (
          <div className="space-y-6">
            {/* Formular Create / Update */}
            <section className="rounded-2xl border border-black/[0.06] bg-white p-6 md:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="mb-5 flex items-center justify-between pb-4 border-b border-black/[0.04]">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                    {editingId ? 'Editare Facilitate' : 'Adăugare Facilitate Nouă'}
                  </h2>
                  <p className="text-xs text-[#86868B] mt-0.5">
                    {editingId
                      ? 'Modifică parametrii facilității selectate din catalog.'
                      : 'Introdu detaliile specifice bazei sportive pentru orar și capacitate.'}
                  </p>
                </div>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 rounded-lg border border-black/[0.06] bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#6E6E73] hover:bg-[#E5E5EA] hover:text-[#1D1D1F] transition"
                  >
                    <X className="h-3.5 w-3.5" /> Anulează
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 items-end gap-5 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
                    Denumire Facilitate
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ex: Teren Sintetic Mini-Fotbal"
                    className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#86868B] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
                    Tip Facilitate
                  </label>
                  <div className="relative">
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as FacilityType)}
                      className="w-full appearance-none rounded-xl border border-black/[0.08] bg-[#F5F5F7] pl-3.5 pr-9 py-2.5 text-sm text-[#1D1D1F] transition hover:bg-[#EBEBED] focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none cursor-pointer"
                    >
                      <option value="FOOTBALL">Teren Fotbal</option>
                      <option value="TENNIS">Teren Tenis</option>
                      <option value="POOL">Bazin Înot</option>
                      <option value="FITNESS">Sală Fitness</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-[#86868B]">
                      <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                        <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
                    Capacitate Max / Slot
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxCapacity}
                    onChange={(e) => setMaxCapacity(Number(e.target.value))}
                    className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2.5 pb-2">
                  <input
                    type="checkbox"
                    id="isExclusive"
                    checked={isExclusive}
                    onChange={(e) => setIsExclusive(e.target.checked)}
                    className="h-4 w-4 rounded-md border-black/[0.15] text-[#0071E3] focus:ring-[#0071E3]/20"
                  />
                  <label htmlFor="isExclusive" className="cursor-pointer text-sm font-medium text-[#1D1D1F] select-none">
                    Alocare Exclusivă
                  </label>
                </div>

                <div className="md:col-span-4 pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0071E3] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
                  >
                    {editingId ? (
                      <>
                        <Check className="h-4 w-4" /> Salvează Modificările
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Adaugă Facilitate
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            {/* Tabel Read / Actions */}
            <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4 bg-white">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">Catalog Baze Sportive</h2>
                  <p className="text-xs text-[#86868B]">{facilities.length} facilități configurate</p>
                </div>
                <button
                  type="button"
                  onClick={loadData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.06] bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-medium text-[#48484A] transition hover:bg-[#E5E5EA] hover:text-[#1D1D1F]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reîmprospătează
                </button>
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm text-[#86868B]">
                  Se încarcă catalogul bazelor sportive...
                </div>
              ) : facilities.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#86868B]">
                  Nu există facilități înregistrate în baza de date.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-black/[0.06] bg-[#FAFAFC] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                        <th className="px-6 py-3.5">Denumire</th>
                        <th className="px-6 py-3.5">Categorie</th>
                        <th className="px-6 py-3.5">Capacitate</th>
                        <th className="px-6 py-3.5">Regim</th>
                        <th className="px-6 py-3.5 text-right">Acțiuni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04]">
                      {facilities.map((facility) => (
                        <tr key={facility.id} className="transition-colors hover:bg-[#FAFAFC]/80">
                          <td className="px-6 py-4 font-semibold text-[#1D1D1F]">{facility.name}</td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center rounded-full bg-[#0071E3]/10 px-2.5 py-0.5 text-xs font-medium text-[#0071E3]">
                              {facility.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-[#48484A]">
                            {facility.maxCapacity} {facility.maxCapacity === 1 ? 'persoană' : 'persoane'}
                          </td>
                          <td className="px-6 py-4">
                            {facility.isExclusive ? (
                              <span className="inline-flex items-center rounded-full bg-[#FF9500]/10 px-2.5 py-0.5 text-xs font-medium text-[#B25E00]">
                                Exclusiv (grup/teren)
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-[#34C759]/10 px-2.5 py-0.5 text-xs font-medium text-[#1B8738]">
                                Concurent (individual)
                              </span>
                            )}
                          </td>
                          <td className="space-x-1.5 px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleEditClick(facility)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0071E3] hover:bg-[#0071E3]/10 transition"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Editează
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(facility.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Șterge
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
