import { useState } from 'react';
import { LogIn, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { loginWithEmail } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import type { UserSession } from '../types/booking';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';

interface AuthBarProps {
  currentUser: UserSession | null;
  onLogin: (session: UserSession) => void;
  onLogout: () => void;
}

export const AuthBar = ({ currentUser, onLogin, onLogout }: AuthBarProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!/^[^@\s]+@student\.usv\.ro$/.test(normalized) && !/^[^@\s]+@usv\.ro$/.test(normalized)) {
      setError('Acces permis doar cu adresă instituțională @student.usv.ro sau @usv.ro.');
      return;
    }

    if (!password) {
      setError('Introdu parola contului.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const session = await loginWithEmail(normalized, password);
      setEmail('');
      setPassword('');
      onLogin(session);
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, 'Eroare la autentificare.'));
    } finally {
      setSaving(false);
    }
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
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-xl border border-[#FF3B30]/30 bg-[#FF3B30]/5 px-3 py-1.5 text-xs font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Ieșire
          </button>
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
            <p className="text-xs text-[#86868B]">Conectare securizată prin API-ul campusului</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="prenume.nume@student.usv.ro"
            className="w-64 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 text-xs text-[#1D1D1F] placeholder:text-[#86868B] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Parolă"
            autoComplete="current-password"
            aria-label="Parolă"
            className="w-40 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 text-xs text-[#1D1D1F] placeholder:text-[#86868B] transition focus:bg-white focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/10 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#0077ED] active:scale-[0.99] disabled:opacity-60"
          >
            <LogIn className="h-3.5 w-3.5" /> {saving ? 'Se conectează…' : 'Conectare'}
          </button>
        </form>
      </div>
      {error && <p role="alert" className="mt-2 text-xs font-medium text-[#FF3B30]">{error}</p>}
    </Card>
  );
};
