import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { createFacility, deleteFacility, updateFacility } from '../api/facilitiesApi';
import { getApiErrorMessage } from '../api/client';
import type { Facility, FacilityType } from '../types/facility';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';

interface FacilityAdminPanelProps {
  facilities: Facility[];
  loading: boolean;
  onDataChanged: () => Promise<void>;
}

export const FacilityAdminPanel = ({ facilities, loading, onDataChanged }: FacilityAdminPanelProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<FacilityType>('FOOTBALL');
  const [maxCapacity, setMaxCapacity] = useState(1);
  const [isExclusive, setIsExclusive] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    const capacity = isExclusive ? 1 : maxCapacity;
    try {
      setErrorMessage(null);
      if (editingId) {
        await updateFacility(editingId, { name, type, maxCapacity: capacity, isExclusive });
      } else {
        await createFacility({ name, type, maxCapacity: capacity, isExclusive });
      }
      resetForm();
      await onDataChanged();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Eroare la salvarea facilității.'));
    }
  };

  const handleEdit = (f: Facility) => {
    setEditingId(f.id);
    setName(f.name);
    setType(f.type);
    setMaxCapacity(f.isExclusive ? 1 : f.maxCapacity);
    setIsExclusive(f.isExclusive);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Sigur dorești să ștergi această facilitate?')) return;
    try {
      setErrorMessage(null);
      await deleteFacility(id);
      if (editingId === id) resetForm();
      await onDataChanged();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Eroare la ștergerea facilității.'));
    }
  };

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
          {errorMessage}
        </div>
      )}
      <Card
        title={editingId ? 'Editează Facilitate' : 'Adaugă Facilitate Nouă'}
        action={editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1 rounded-lg border border-black/[0.06] bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#6E6E73] hover:bg-[#E5E5EA] hover:text-[#1D1D1F] transition"
          >
            <X className="h-3.5 w-3.5" /> Anulează
          </button>
        )}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 items-end gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
              Denumire facilitate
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
              Tip facilitate
            </label>
            <div className="relative">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as FacilityType)}
                className="w-full appearance-none rounded-xl border border-black/[0.08] bg-[#F5F5F7] pl-3.5 pr-9 py-2.5 text-sm text-[#1D1D1F] transition hover:bg-[#EBEBED] focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none cursor-pointer"
              >
                <option value="FOOTBALL">Teren Fotbal (FOOTBALL)</option>
                <option value="TENNIS">Teren Tenis (TENNIS)</option>
                <option value="POOL">Bazin Înot (POOL)</option>
                <option value="FITNESS">Sală Fitness (FITNESS)</option>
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
              disabled={isExclusive}
              className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5 pb-2">
            <input
              type="checkbox"
              id="isExclusive"
              checked={isExclusive}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsExclusive(checked);
                if (checked) setMaxCapacity(1);
              }}
              className="h-4 w-4 rounded-md border-black/[0.15] text-[#0071E3] focus:ring-[#0071E3]/20"
            />
            <label htmlFor="isExclusive" className="cursor-pointer text-sm font-medium text-[#1D1D1F] select-none">
              Alocare Exclusivă
            </label>
          </div>

          <div className="md:col-span-4 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0071E3] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
            >
              {editingId ? (
                <>
                  <Check className="h-4 w-4" /> Actualizează Facilitatea
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> Salvează Facilitatea
                </>
              )}
            </button>
          </div>
        </form>
      </Card>

      <Card title="Catalog Baze Sportive" noPadding>
        {loading ? (
          <EmptyState message="Se încarcă facilitățile..." />
        ) : facilities.length === 0 ? (
          <EmptyState message="Nu există facilități salvate în baza de date." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-black/[0.06] bg-[#FAFAFC] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                  <th className="px-6 py-3.5">Denumire</th>
                  <th className="px-6 py-3.5">Tip</th>
                  <th className="px-6 py-3.5">Capacitate</th>
                  <th className="px-6 py-3.5">Regim</th>
                  <th className="px-6 py-3.5 text-right">Acțiuni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04]">
                {facilities.map((f) => (
                  <tr key={f.id} className="transition-colors hover:bg-[#FAFAFC]/80">
                    <td className="px-6 py-4 font-semibold text-[#1D1D1F]">{f.name}</td>
                    <td className="px-6 py-4">
                      <Badge variant="info">{f.type}</Badge>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-[#48484A]">{f.isExclusive ? 1 : f.maxCapacity} pers.</td>
                    <td className="px-6 py-4">
                      <Badge variant={f.isExclusive ? 'warning' : 'success'}>
                        {f.isExclusive ? 'Exclusiv' : 'Concurent'}
                      </Badge>
                    </td>
                    <td className="space-x-1.5 px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleEdit(f)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0071E3] hover:bg-[#0071E3]/10 transition"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Editează
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(f.id)}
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
      </Card>
    </div>
  );
};

