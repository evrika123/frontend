import { useEffect, useState } from 'react';
import { Pencil, Trash2, Plus, X, Check, CalendarDays, Settings } from 'lucide-react';
import {
  fetchFacilities,
  createFacility,
  updateFacility,
  deleteFacility,
} from './api/facilitiesApi';
import { WeeklyGrid } from './components/WeeklyGrid';
import type { Facility, FacilityType } from './types/facility';

type ActiveTab = 'GRID' | 'ADMIN';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('GRID');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState<string>('');
  const [type, setType] = useState<FacilityType>('FOOTBALL');
  const [maxCapacity, setMaxCapacity] = useState<number>(1);
  const [isExclusive, setIsExclusive] = useState<boolean>(true);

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

    return () => {
      ignore = true;
    };
  }, []);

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
    <div className="min-h-screen bg-slate-950 p-6 md:p-10 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Campus Sports Booking – USV
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Platformă rezervări baze sportive universitare
            </p>
          </div>

          <nav className="flex gap-2 rounded-lg border border-slate-800 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('GRID')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition ${
                activeTab === 'GRID'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarDays className="h-4 w-4" /> Calendar Săptămânal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ADMIN')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition ${
                activeTab === 'ADMIN'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" /> Administrare Facilități
            </button>
          </nav>
        </header>

        {activeTab === 'GRID' ? (
          <WeeklyGrid facilities={facilities} />
        ) : (
          <>
            {/* Formular Create / Update */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">
                  {editingId ? 'Editează Facilitate' : 'Adaugă Facilitate Nouă'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" /> Anulează editarea
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 items-end gap-4 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Denumire Facilitate
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ex: Teren Sintetic Fotbal"
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Tip</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as FacilityType)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="FOOTBALL">FOOTBALL (Fotbal)</option>
                    <option value="TENNIS">TENNIS (Tenis)</option>
                    <option value="POOL">POOL (Bazin Înot)</option>
                    <option value="FITNESS">FITNESS (Sală Forță)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Capacitate Max / Slot
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxCapacity}
                    onChange={(e) => setMaxCapacity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pb-2.5">
                  <input
                    type="checkbox"
                    id="isExclusive"
                    checked={isExclusive}
                    onChange={(e) => setIsExclusive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-blue-600"
                  />
                  <label htmlFor="isExclusive" className="cursor-pointer text-sm text-slate-300">
                    Alocare Exclusivă
                  </label>
                </div>

                <div className="md:col-span-4">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
                  >
                    {editingId ? (
                      <>
                        <Check className="h-4 w-4" /> Actualizează Facilitatea
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Adaugă Facilitatea
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            {/* Tabel Read / Actions */}
            <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                <h2 className="text-lg font-semibold text-white">Catalog Baze Sportive</h2>
                <button
                  type="button"
                  onClick={loadData}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  Reîncarcă lista
                </button>
              </div>

              {loading ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  Se încarcă facilitățile...
                </div>
              ) : facilities.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  Nu există facilități în baza de date.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900 text-xs uppercase text-slate-400">
                        <th className="px-6 py-3">Denumire</th>
                        <th className="px-6 py-3">Categorie</th>
                        <th className="px-6 py-3">Capacitate</th>
                        <th className="px-6 py-3">Regim</th>
                        <th className="px-6 py-3 text-right">Acțiuni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {facilities.map((facility) => (
                        <tr key={facility.id} className="transition hover:bg-slate-800/50">
                          <td className="px-6 py-4 font-medium text-white">{facility.name}</td>
                          <td className="px-6 py-4">
                            <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                              {facility.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-300">{facility.maxCapacity} pers.</td>
                          <td className="px-6 py-4">
                            {facility.isExclusive ? (
                              <span className="rounded border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-400">
                                Exclusiv
                              </span>
                            ) : (
                              <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                                Concurent
                              </span>
                            )}
                          </td>
                          <td className="space-x-2 px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleEditClick(facility)}
                              className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Editează
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(facility.id)}
                              className="inline-flex items-center gap-1 rounded border border-red-500/30 px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/10"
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
          </>
        )}
      </div>
    </div>
  );
}
