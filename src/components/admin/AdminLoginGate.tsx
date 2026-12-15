import React, { useState } from 'react';
import { signOut, User } from 'firebase/auth';
import { AlertTriangle, Copy, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { StaffUser, StudioConfig } from '../../types';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import { verifyPassword } from '../../lib/crypto';
import { seedStudioDataIfNeeded } from '../../lib/studioService';
import { AuthIssue, consumePendingAdminUser, savePendingView } from '../../lib/authHelpers';

interface AdminLoginGateProps {
  config: StudioConfig;
  firebaseUser: User | null;
  staffUsers: StaffUser[];
  isCloudAdmin: boolean;
  authIssue: AuthIssue | null;
  onClearAuthIssue: () => void;
  onGoogleSignIn: () => Promise<User | null>;
  onUnlockStaff: (staff: StaffUser) => void;
  onRefreshAdminData: () => Promise<void>;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  config,
  firebaseUser,
  staffUsers,
  isCloudAdmin,
  authIssue,
  onClearAuthIssue,
  onGoogleSignIn,
  onUnlockStaff,
  onRefreshAdminData,
}) => {
  const [username, setUsername] = useState(() => consumePendingAdminUser());
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleConnectGoogle = async () => {
    setError('');
    savePendingView('admin', username.trim());
    return onGoogleSignIn();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let currentUser = firebaseUser;
      if (!currentUser) {
        currentUser = await handleConnectGoogle();
        if (!currentUser) {
          if (!authIssue) {
            setError('Conecte sua conta Google autorizada para continuar.');
          }
          setLoading(false);
          return;
        }
      }

      await seedStudioDataIfNeeded();
      await onRefreshAdminData();

      const liveSnap = await getDocs(query(collection(db, 'staff_users'), limit(50)));
      const liveStaff = liveSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StaffUser, 'id'>),
      }));
      const pool = liveStaff.length > 0 ? liveStaff : staffUsers;

      const normalizedUser = username.trim().toLowerCase();
      const target = pool.find(
        (u) => u.username.toLowerCase() === normalizedUser && u.active
      );

      if (target) {
        const ok = await verifyPassword(password, target.passwordSalt, target.passwordHash);
        if (!ok) {
          setError('Usuário ou senha inválidos.');
          setLoading(false);
          return;
        }
        onClearAuthIssue();
        onUnlockStaff(target);
        setLoading(false);
        return;
      }

      setError('Usuário não encontrado ou inativo.');
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Missing or insufficient permissions')) {
        setError('A conta Google conectada não possui permissão de administrador.');
      } else {
        setError('Não foi possível validar o acesso administrativo. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[var(--studio-bg)]">
      <div className="max-w-md w-full rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-[var(--studio-primary)]/15 text-[var(--studio-primary)] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--studio-primary)]">{config.studioName}</p>
            <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
              Área Administrativa
            </h2>
          </div>
        </div>

        {/* Cloud Auth Status */}
        <div className="mb-6 p-4 rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--studio-ink)]">
                {firebaseUser ? 'Nuvem conectada' : 'Conexão com o banco em nuvem'}
              </p>
              <p className="text-xs text-[var(--studio-muted)] truncate mt-0.5">
                {firebaseUser
                  ? firebaseUser.email
                  : 'Conecte sua conta Google autorizada'}
              </p>
            </div>
            {!firebaseUser ? (
              <button
                type="button"
                onClick={() => void handleConnectGoogle()}
                className="px-3 py-2 rounded-lg text-xs font-medium text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] whitespace-nowrap shrink-0"
              >
                Conectar Google
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    savePendingView('admin', username.trim());
                    await signOut(auth);
                    await onGoogleSignIn();
                  }}
                  className="text-[11px] font-medium text-[var(--studio-primary)] hover:underline whitespace-nowrap"
                >
                  Trocar conta
                </button>
                <ShieldCheck
                  className={`w-5 h-5 ${
                    isCloudAdmin ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                />
              </div>
            )}
          </div>
          {firebaseUser && !isCloudAdmin && (
            <p className="mt-2 text-[11px] text-amber-700 leading-relaxed">
              Esta conta Google ({firebaseUser.email}) ainda não está autorizada como administradora do estúdio.
            </p>
          )}

          {authIssue && !firebaseUser && (
            <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{authIssue.message}</p>
              </div>
              {authIssue.code === 'auth/unauthorized-domain' && authIssue.domain && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <code className="text-[11px] font-mono-nums bg-amber-100 px-2 py-1 rounded truncate">
                    {authIssue.domain}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(authIssue.domain || '');
                        setCopiedDomain(true);
                        window.setTimeout(() => setCopiedDomain(false), 2500);
                      } catch {
                        // Ignore clipboard failure
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-900 text-white text-[11px] font-medium shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedDomain ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Usuário
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Digite seu usuário"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Senha
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)] text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-primary)]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50 transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            <span>{loading ? 'Verificando acesso...' : 'Entrar no Painel'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
