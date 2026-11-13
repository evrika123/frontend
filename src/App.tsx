import { useEffect, useState } from 'react';
import { fetchFacilities, createFacility, deleteFacility } from './api/facilitiesApi';
import type { Facility, FacilityType } from './types/facility';

export default function App() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [name, setName] = useState('');
  const [type, setType] = useState<FacilityType>('FOOTBALL');
  const [maxCapacity, setMaxCapacity] = useState(1);
  const [isExclusive, setIsExclusive] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchFacilities();
      setFacilities(data);
    } catch {
      alert('Eroare la conectarea cu backend-ul');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      await createFacility({
        name,
        type,
        maxCapacity,
        isExclusive,
      });
      setName('');
      setMaxCapacity(1);
      setIsExclusive(true);
      await loadData();
    } catch {
      alert('Eroare la salvare!');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Ești sigur că vrei să elimini facilitatea?')) return;
    try {
      await deleteFacility(id);
      await loadData();
    } catch {
      alert('Eroare la ștergere!');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-slate-800">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="border-b pb-4">
          <h1 className="text-3xl font-bold text-blue-900">Campus Sports Booking – USV</h1>
          <p className="text-slate-500">Modul Administrare Facilități Sportive (CRUD Inițial)</p>
        </header>

        {/* Formular Adăugare */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-semibold mb-4 text-slate-700">Adaugă Facilitate Nouă</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1">Denumire Facilitate</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex: Teren Sintetic Mini-Fotbal"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Tip Facilitate</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as FacilityType)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
              >
                <option value="FOOTBALL">Teren Fotbal</option>
                <option value="TENNIS">Teren Tenis</option>
                <option value="POOL">Bazin Înot</option>
                <option value="FITNESS">Sală Fitness</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Capacitate Max / Slot</label>
              <input
                type="number"
                min={1}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pb-3">
              <input
                type="checkbox"
                id="exclusive"
                checked={isExclusive}
                onChange={(e) => setIsExclusive(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <label htmlFor="exclusive" className="text-sm font-medium cursor-pointer">
                Alocare Exclusivă
              </label>
            </div>

            <div className="md:col-span-4">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition"
              >
                Salvează Facilitatea
              </button>
            </div>
          </form>
        </section>

        {/* Tabel Listare & Stergere */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-slate-700">Catalog Baze Sportive Existente</h2>
            <button onClick={loadData} className="text-sm text-blue-600 hover:underline">
              Reîmprospătează datele
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-400">Se încarcă datele...</div>
          ) : facilities.length === 0 ? (
            <div className="p-8 text-center text-slate-400">Nu există facilități salvate în baza de date.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="px-6 py-3 font-medium">Nume</th>
                    <th className="px-6 py-3 font-medium">Tip</th>
                    <th className="px-6 py-3 font-medium">Capacitate</th>
                    <th className="px-6 py-3 font-medium">Regim</th>
                    <th className="px-6 py-3 font-medium text-right">Acțiuni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {facilities.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 font-semibold text-slate-900">{f.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {f.type}
                        </span>
                      </td>
                      <td className="px-6 py-4">{f.maxCapacity} persoane</td>
                      <td className="px-6 py-4">
                        {f.isExclusive ? (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-xs border border-amber-200">
                            Exclusiv (Grup/Teren)
                          </span>
                        ) : (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-xs border border-emerald-200">
                            Concurent (Individual)
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDelete(f.id)}
                          className="text-red-600 hover:text-red-800 font-medium text-xs border border-red-200 px-3 py-1 rounded hover:bg-red-50"
                        >
                          Șterge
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
    </div>
  );
}
