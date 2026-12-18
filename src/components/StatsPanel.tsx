import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { downloadStatsCsv, getStatsOverview } from '../api/bookingClient';
import { getApiErrorMessage } from '../api/client';
import type { StatsOverview } from '../types/booking';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';

export const StatsPanel = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [appliedRange, setAppliedRange] = useState<{ from?: string; to?: string }>({});
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    getStatsOverview(appliedRange.from, appliedRange.to)
      .then((result) => {
        if (ignore) return;
        setStats(result);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setStats(null);
          setErrorMessage(getApiErrorMessage(error, 'Nu s-au putut încărca statisticile.'));
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [appliedRange]);

  const handleFilterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setStats(null);
    setAppliedRange({
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    });
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      setExportError(null);
      await downloadStatsCsv(appliedRange.from, appliedRange.to);
    } catch (error) {
      setExportError(getApiErrorMessage(error, 'Nu s-a putut exporta raportul CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const hourlyDistribution = stats?.hourlyDistribution ?? [];
  const maxHourlyCount = Math.max(1, ...hourlyDistribution.map((item) => item.count));

  return (
    <div className="space-y-6">
      <Card title="Statistici campus">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label htmlFor="statsFrom" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
                De la
              </label>
              <input
                id="statsFrom"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="statsTo" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#86868B]">
                Până la
              </label>
              <input
                id="statsTo"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs text-[#1D1D1F] transition focus:bg-white focus:border-[#0071E3] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="self-end rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED]"
            >
              Aplică
            </button>
          </form>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-medium text-[#48484A] transition hover:bg-[#F5F5F7] disabled:opacity-60"
            >
              <Download className="h-4 w-4" /> {exporting ? 'Se exportă…' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-medium text-[#48484A] transition hover:bg-[#F5F5F7]"
            >
              <Printer className="h-4 w-4" /> Tipărește / PDF
            </button>
          </div>
        </div>
        {exportError && <p role="alert" className="mt-3 text-xs font-medium text-[#C92A20]">{exportError}</p>}
      </Card>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-[#FF3B30]/20 bg-[#FF3B30]/[0.06] p-3 text-sm text-[#C92A20]">
          {errorMessage}
        </div>
      )}
      {loading ? (
        <EmptyState message="Se încarcă statisticile..." />
      ) : stats ? (
        <>
          <p className="text-xs text-[#86868B]">
            Perioada {stats.period.from} – {stats.period.to} ({stats.period.days} zile)
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <p className="text-xs text-[#86868B]">Total rezervări</p>
              <p className="mt-1 text-2xl font-semibold text-[#1D1D1F]">{stats.totals.totalBookings}</p>
            </Card>
            <Card>
              <p className="text-xs text-[#86868B]">Rată No-Show %</p>
              <p className="mt-1 text-2xl font-semibold text-[#FF3B30]">{stats.noShowRatePercent.toFixed(1)}%</p>
            </Card>
            <Card>
              <p className="text-xs text-[#86868B]">Penalizări active</p>
              <p className="mt-1 text-2xl font-semibold text-[#1D1D1F]">{stats.totals.activePenalties}</p>
            </Card>
            <Card>
              <p className="text-xs text-[#86868B]">Conturi suspendate</p>
              <p className="mt-1 text-2xl font-semibold text-[#1D1D1F]">{stats.totals.suspendedUsers}</p>
            </Card>
          </div>

          <Card title="Ocupare per facilitate" noPadding>
            {stats.byFacility.length === 0 ? (
              <EmptyState message="Nu există date de ocupare pentru această perioadă." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/[0.06] bg-[#FAFAFC] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                      <th className="px-5 py-3">Facilitate</th>
                      <th className="px-5 py-3">Rezervări utilizate</th>
                      <th className="px-5 py-3">No-Show</th>
                      <th className="min-w-56 px-5 py-3">Grad ocupare</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.04]">
                    {stats.byFacility.map((facility) => (
                      <tr key={facility.facilityId}>
                        <td className="px-5 py-3">
                          <span className="font-medium text-[#1D1D1F]">{facility.name}</span>
                          <span className="ml-2 text-xs text-[#86868B]">{facility.type}</span>
                        </td>
                        <td className="px-5 py-3 text-xs text-[#48484A]">
                          {facility.utilizedBookings} / {facility.totalCapacitySlots}
                        </td>
                        <td className="px-5 py-3 text-xs text-[#48484A]">{facility.noShowCount}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E5EA]"
                              role="progressbar"
                              aria-label={`Grad ocupare ${facility.name}`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={facility.occupancyRatePercent}
                            >
                              <div
                                className="h-full rounded-full bg-[#0071E3] transition-all"
                                style={{
                                  width: `${Math.min(100, Math.max(0, facility.occupancyRatePercent))}%`,
                                }}
                              />
                            </div>
                            <span className="w-12 text-right text-xs font-medium text-[#48484A]">
                              {facility.occupancyRatePercent.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Distribuție orară">
            <div
              className="flex h-48 items-end gap-1.5 sm:gap-3"
              role="img"
              aria-label="Distribuția rezervărilor între orele 08 și 20"
            >
              {hourlyDistribution.map((item) => {
                const height = item.count > 0
                  ? Math.max(8, (item.count / maxHourlyCount) * 100)
                  : 2;
                return (
                  <div key={item.hour} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[9px] text-[#86868B] sm:text-[10px]">{item.count}</span>
                    <div className="flex h-32 w-full items-end">
                      <div
                        title={`${item.hour}: ${item.count}`}
                        className="w-full rounded-t-md bg-[#0071E3]/80 transition-all"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-[#86868B] sm:text-[10px]">{item.hour.slice(0, 2)}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
};
