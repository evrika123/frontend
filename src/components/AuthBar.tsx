import { useState } from 'react';
import { LogIn, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../constants/schedule';
import type { UserRole, UserSession } from '../types/booking';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';

interface AuthBarProps {
  currentUser: UserSession | null;
  onLogin: (session: UserSession) => void;
  onLogout: () => void;
}

export const AuthBar = ({ currentUser, onLogin, onLogout }: AuthBarProps) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();

    if (!normalized.endsWith('@student.usv.ro') && !normalized.endsWith('@usv.ro')) {
      setError('Acces permis doar cu adresă @student.usv.ro sau @usv.ro.');
      return;
    }

    const demoMatch = DEMO_ACCOUNTS.find((acc) => acc.email === normalized);
    if (demoMatch) {
      setError(null);
      setEmail('');
      onLogin(demoMatch);
      return;
    }

    const role: UserRole = normalized.endsWith('@student.usv.ro') ? 'STUDENT' : 'PROFESSOR';
    const fullName = normalized
      .split('@')[0]
      .replace('.', ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    setError(null);
    setEmail('');
    onLogin({ id: `user-${normalized}`, email: normalized, fullName, role, token: `jwt-${Date.now()}` });
  };

  if (currentUser) {
    return (
      <Card>
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#34C759]/10 text-[#34C759]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#1D1D1F]">{currentUser.fullName}</span>
                <Badge variant="info">{currentUser.role}</Badge>
              </div>
              <p className="text-xs text-[#86868B]">{currentUser.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onLogin(acc)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  currentUser.email === acc.email
                    ? 'border-[#0071E3] bg-[#0071E3]/10 text-[#0071E3]'
                    : 'border-black/[0.08] bg-[#F5F5F7] text-[#48484A] hover:bg-[#EBEBED] hover:text-[#1D1D1F]'
                }`}
              >
                {acc.role === 'STUDENT' ? acc.fullName.split(' ')[1] : acc.role}
              </button>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-[#FF3B30]/30 bg-[#FF3B30]/5 px-3 py-1.5 text-xs font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
            >
              <LogOut className="h-3.5 w-3.5" /> Ieșire
            </button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0071E3]/10 text-[#0071E3]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-sm font-semibold text-[#1D1D1F]">Autentificare Instituțională USV</span>
            <p className="text-xs text-[#86868B]">Conectează-te cu adresa instituțională pentru a rezerva sloturi</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="prenume.nume@student.usv.ro"
            className="w-64 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 text-xs text-[#1D1D1F] placeholder:text-[#86868B] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
            required
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99]"
          >
            <LogIn className="h-3.5 w-3.5" /> Conectare
          </button>
        </form>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-3">
        <span className="text-xs text-[#86868B]">Comutare rapidă conturi demo:</span>
        {DEMO_ACCOUNTS.map((acc) => (
          <button
            key={acc.id}
            type="button"
            onClick={() => onLogin(acc)}
            className="rounded-xl border border-black/[0.06] bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#48484A] transition hover:border-[#0071E3]/40 hover:bg-white hover:text-[#0071E3]"
          >
            {acc.fullName} ({acc.role})
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs font-medium text-[#FF3B30]">{error}</p>}
    </Card>
  );
};

