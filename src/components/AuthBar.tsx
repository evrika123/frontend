import { useEffect, useState } from 'react';
import { LogIn, LogOut, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { fetchUsersFromDb, loginWithEmail } from '../api/authApi';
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
  const [error, setError] = useState<string | null>(null);
  const [dbUsers, setDbUsers] = useState<UserSession[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    let ignore = false;
    fetchUsersFromDb()
      .then((users) => {
        if (!ignore) {
          setDbUsers(users);
        }
      })
      .catch(() => {
        if (!ignore) {
          setError('Nu s-au putut prelua utilizatorii din baza de date.');
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoadingUsers(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();

    if (!normalized.endsWith('@student.usv.ro') && !normalized.endsWith('@usv.ro')) {
      setError('Acces permis doar cu adresă instituțională @student.usv.ro sau @usv.ro.');
      return;
    }

    try {
      setError(null);
      const session = await loginWithEmail(normalized);
      setEmail('');
      onLogin(session);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        setError(axiosErr.response?.data?.error || 'Eroare la autentificare.');
      } else {
        setError('Eroare la comunicarea cu serverul de autentificare.');
      }
    }
  };

  const handleSelectUser = async (user: UserSession) => {
    if (user.email) {
      try {
        setError(null);
        const session = await loginWithEmail(user.email);
        onLogin(session);
      } catch {
        onLogin(user);
      }
    } else {
      onLogin(user);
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
              <p className="text-xs text-[#86868B]">{currentUser.email || 'Autentificat din PostgreSQL'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dbUsers.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleSelectUser(user)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  currentUser.id === user.id
                    ? 'border-[#0071E3] bg-[#0071E3]/10 text-[#0071E3]'
                    : 'border-black/[0.08] bg-[#F5F5F7] text-[#48484A] hover:bg-[#EBEBED] hover:text-[#1D1D1F]'
                }`}
              >
                {user.role === 'STUDENT' ? user.fullName.split(' ')[0] : user.role}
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
            <p className="text-xs text-[#86868B]">Validare directă din baza de date PostgreSQL</p>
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
        <span className="inline-flex items-center gap-1 text-xs text-[#86868B]">
          <Users className="h-3.5 w-3.5" /> Utilizatori din baza de date:
        </span>
        {loadingUsers ? (
          <span className="text-xs text-[#86868B]">Se încarcă din PostgreSQL...</span>
        ) : dbUsers.length === 0 ? (
          <span className="text-xs text-[#86868B]">Niciun utilizator în baza de date</span>
        ) : (
          dbUsers.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => handleSelectUser(user)}
              className="rounded-xl border border-black/[0.06] bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#48484A] transition hover:border-[#0071E3]/40 hover:bg-white hover:text-[#0071E3]"
            >
              {user.fullName} ({user.role})
            </button>
          ))
        )}
      </div>
      {error && <p className="mt-2 text-xs font-medium text-[#FF3B30]">{error}</p>}
    </Card>
  );
};
