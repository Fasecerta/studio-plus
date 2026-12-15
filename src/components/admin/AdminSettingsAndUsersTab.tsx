import React, { useEffect, useState } from 'react';
import { KeyRound, Palette, Plus, Save, Shield, Trash2, Upload, UserPlus } from 'lucide-react';
import { StaffRole, StaffUser, StudioConfig, THEME_PRESETS, ThemePreset } from '../../types';
import { compressImageFileToDataUrl } from '../../lib/crypto';
import {
  createOrUpdateStaffUser,
  deleteStaffUser,
  grantGoogleAdmin,
  saveStudioConfig,
} from '../../lib/studioService';
import { STUDIO_MEDIA } from '../../lib/seedDefaults';

interface AdminSettingsAndUsersTabProps {
  mode: 'settings' | 'users';
  config: StudioConfig;
  staffUsers: StaffUser[];
  currentStaff: StaffUser;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => Promise<void>;
}

const WEEKDAYS = [
  { id: 0, label: 'Dom' },
  { id: 1, label: 'Seg' },
  { id: 2, label: 'Ter' },
  { id: 3, label: 'Qua' },
  { id: 4, label: 'Qui' },
  { id: 5, label: 'Sex' },
  { id: 6, label: 'Sáb' },
];

export const AdminSettingsAndUsersTab: React.FC<AdminSettingsAndUsersTabProps> = ({
  mode,
  config,
  staffUsers,
  currentStaff,
  onNotify,
  onRefresh,
}) => {
  const [draft, setDraft] = useState<StudioConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  // User management state
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('profissional');
  const [newPassword, setNewPassword] = useState('');
  const [newLinkedEmail, setNewLinkedEmail] = useState('');

  const [changePassUserId, setChangePassUserId] = useState<string>('');
  const [updatedPassword, setUpdatedPassword] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  const [grantUid, setGrantUid] = useState('');
  const [grantEmail, setGrantEmail] = useState('');

  const handleUploadAsset = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'backgroundImageUrl' | 'heroImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const maxW = field === 'logoUrl' ? 400 : 1200;
      const compressed = await compressImageFileToDataUrl(file, maxW, 0.78);
      setDraft((prev) => ({ ...prev, [field]: compressed }));
      onNotify('Imagem carregada na prévia! Clique em Salvar Configurações para publicar.');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao processar imagem.', 'error');
    }
  };

  const handleApplyPreset = (presetKey: Exclude<ThemePreset, 'custom'>) => {
    const p = THEME_PRESETS[presetKey];
    setDraft((prev) => ({
      ...prev,
      themePreset: presetKey,
      bgColor: p.bgColor,
      surfaceColor: p.surfaceColor,
      primaryColor: p.primaryColor,
      accentColor: p.accentColor,
    }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await saveStudioConfig(draft);
      await onRefresh();
      onNotify('Layout, marca e configurações salvos na nuvem!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao salvar configurações.', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newUsername.trim().length < 2 || newPassword.trim().length < 4) {
      onNotify('Informe usuário e senha com pelo menos 4 caracteres.', 'error');
      return;
    }
    setSavingUser(true);
    try {
      await createOrUpdateStaffUser({
        username: newUsername.trim(),
        displayName: newDisplayName.trim() || newUsername.trim(),
        role: newRole,
        password: newPassword.trim(),
        linkedGoogleEmail: newLinkedEmail.trim(),
        active: true,
      });
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setNewLinkedEmail('');
      await onRefresh();
      onNotify('Novo usuário criado com sucesso!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao criar usuário.', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const handleUpdateUserPassword = async (user: StaffUser) => {
    if (updatedPassword.trim().length < 4) {
      onNotify('A nova senha deve ter no mínimo 4 caracteres.', 'error');
      return;
    }
    setSavingUser(true);
    try {
      await createOrUpdateStaffUser({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        password: updatedPassword.trim(),
        linkedGoogleEmail: user.linkedGoogleEmail,
        active: user.active,
      });
      setChangePassUserId('');
      setUpdatedPassword('');
      await onRefresh();
      onNotify(`Senha de "${user.username}" alterada com sucesso!`);
    } catch (err) {
      console.error(err);
      onNotify('Erro ao alterar senha.', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const handleGrantGoogleAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantUid.trim() || !grantEmail.trim()) return;
    try {
      await grantGoogleAdmin(grantUid.trim(), grantEmail.trim());
      setGrantUid('');
      setGrantEmail('');
      onNotify('Conta Google autorizada como administradora!');
    } catch (err) {
      console.error(err);
      onNotify('Erro ao autorizar UID Google.', 'error');
    }
  };

  if (mode === 'users') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
            Usuários & Senhas de Acesso
          </h2>
          <p className="text-xs text-[var(--studio-muted)] mt-1">
            Altere a senha dos usuários cadastrados ou crie novos acessos para sua equipe.
          </p>
        </div>

        <form
          onSubmit={handleCreateUser}
          className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4"
        >
          <h3 className="text-sm font-semibold text-[var(--studio-ink)] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[var(--studio-primary)]" />
            <span>Criar Novo Usuário</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              maxLength={40}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Login (ex.: mariana)"
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="text"
              required
              maxLength={80}
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="Nome completo"
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as StaffRole)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            >
              <option value="admin">Administrador(a)</option>
              <option value="profissional">Profissional</option>
              <option value="recepcao">Recepção</option>
            </select>
            <input
              type="password"
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Senha inicial"
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="email"
              maxLength={120}
              value={newLinkedEmail}
              onChange={(e) => setNewLinkedEmail(e.target.value)}
              placeholder="E-mail Google (opcional)"
              className="px-3 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>

          <button
            type="submit"
            disabled={savingUser}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar Usuário</span>
          </button>
        </form>

        <div className="space-y-3">
          {staffUsers.map((user) => {
            const isChanging = changePassUserId === user.id;
            return (
              <div
                key={user.id}
                className="p-5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)]">
                    <span className="font-mono-nums font-semibold text-[var(--studio-primary)]">
                      @{user.username}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{user.role}</span>
                    {currentStaff.username === user.username && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium">Sessão atual</span>
                      </>
                    )}
                  </div>
                  <p className="text-base font-semibold text-[var(--studio-ink)] mt-0.5">
                    {user.displayName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isChanging ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        value={updatedPassword}
                        onChange={(e) => setUpdatedPassword(e.target.value)}
                        placeholder="Nova senha (min 4)"
                        className="px-3 py-1.5 rounded-lg text-xs bg-[var(--studio-surface)] border border-[var(--studio-border)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateUserPassword(user)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChangePassUserId('');
                          setUpdatedPassword('');
                        }}
                        className="text-xs text-[var(--studio-muted)]"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setChangePassUserId(user.id);
                        setUpdatedPassword('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--studio-border)] hover:border-[var(--studio-primary)]"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Alterar Senha</span>
                    </button>
                  )}

                  {user.username !== 'admin' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStaffUser(user.id);
                        await onRefresh();
                        onNotify('Usuário removido.');
                      }}
                      aria-label="Excluir usuário"
                      className="p-2 rounded-lg border border-[var(--studio-border)] text-[var(--studio-muted)] hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Google Cloud Admin Delegation (useful for selling white-label) */}
        <form
          onSubmit={handleGrantGoogleAdmin}
          className="p-5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-ink)]">
            <Shield className="w-4 h-4 text-[var(--studio-primary)]" />
            <span>Autorizar Nova Conta Google na Nuvem (Opcional / Revenda)</span>
          </div>
          <p className="text-xs text-[var(--studio-muted)]">
            Caso transfira ou compartilhe o painel com outro aparelho/proprietário, informe o UID e e-mail Google da pessoa para liberar escrita na nuvem.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={grantUid}
              onChange={(e) => setGrantUid(e.target.value)}
              placeholder="UID do usuário Google"
              className="px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <input
              type="email"
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="E-mail Google"
              className="px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--studio-border)] bg-[var(--studio-bg)] hover:border-[var(--studio-primary)]"
            >
              Autorizar Conta Google
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveSettings} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--studio-ink)]">
            Personalização do Layout, Marca & Contatos
          </h2>
          <p className="text-xs text-[var(--studio-muted)] mt-1">
            Personalize o nome da empresa, logo, fundo da página, cores, WhatsApp, Instagram e horários de atendimento.
          </p>
        </div>

        <button
          type="submit"
          disabled={savingConfig}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>{savingConfig ? 'Salvando...' : 'Salvar Alterações'}</span>
        </button>
      </div>

      {/* Brand Identity */}
      <div className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4">
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">Identidade do Estúdio</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Nome da empresa / clínica
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={draft.studioName}
              onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Frase / Slogan curto
            </label>
            <input
              type="text"
              maxLength={140}
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Título principal da vitrine
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.heroTitle}
              onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Endereço ou cidade
            </label>
            <input
              type="text"
              maxLength={180}
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
            Texto de boas-vindas
          </label>
          <textarea
            rows={2}
            maxLength={260}
            value={draft.heroSubtitle}
            onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
          />
        </div>

        {/* Logo & Images */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Logo do Estúdio (URL ou Upload)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.logoUrl}
                onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                placeholder="Sem logo (usa texto elegante)"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadAsset(e, 'logoUrl')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Imagem de Capa (Hero)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.heroImageUrl}
                onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadAsset(e, 'heroImageUrl')}
                  className="hidden"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, heroImageUrl: STUDIO_MEDIA.flyer })}
              className="text-[11px] text-[var(--studio-primary)] hover:underline mt-1"
            >
              Usar panfleto oficial do estúdio
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Imagem de Fundo da Página (Opcional)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.backgroundImageUrl}
                onChange={(e) => setDraft({ ...draft, backgroundImageUrl: e.target.value })}
                placeholder="Fundo liso pela paleta"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-[var(--studio-bg)] border border-[var(--studio-border)]"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadAsset(e, 'backgroundImageUrl')}
                  className="hidden"
                />
              </label>
            </div>
            {draft.backgroundImageUrl && (
              <button
                type="button"
                onClick={() => setDraft({ ...draft, backgroundImageUrl: '' })}
                className="text-[11px] text-red-600 hover:underline mt-1"
              >
                Remover imagem de fundo
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Color Palette & Theme Presets */}
      <div className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-[var(--studio-primary)]" />
          <h3 className="text-sm font-semibold text-[var(--studio-ink)]">Cores e Tema da Página</h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(THEME_PRESETS) as Exclude<ThemePreset, 'custom'>[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleApplyPreset(key)}
              className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
                draft.themePreset === key
                  ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                  : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-border)]'
              }`}
            >
              {THEME_PRESETS[key].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          {[
            { key: 'bgColor' as const, label: 'Cor do Fundo' },
            { key: 'surfaceColor' as const, label: 'Cor dos Painéis' },
            { key: 'primaryColor' as const, label: 'Cor Principal (Botões)' },
            { key: 'accentColor' as const, label: 'Cor de Destaque' },
          ].map((c) => (
            <label key={c.key} className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--studio-ink)]">{c.label}</span>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-border)]">
                <input
                  type="color"
                  value={draft[c.key]}
                  onChange={(e) =>
                    setDraft({ ...draft, themePreset: 'custom', [c.key]: e.target.value })
                  }
                  className="w-8 h-8 rounded border-0 cursor-pointer bg-transparent"
                />
                <span className="font-mono-nums text-xs text-[var(--studio-muted)]">
                  {draft[c.key]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* WhatsApp, Instagram & Schedule */}
      <div className="p-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] space-y-4">
        <h3 className="text-sm font-semibold text-[var(--studio-ink)]">
          WhatsApp de Confirmação, Instagram & Horários da Agenda
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              WhatsApp para confirmação (DDD + número)
            </label>
            <input
              type="text"
              required
              maxLength={25}
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              placeholder="5511999999999"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              @ do Instagram
            </label>
            <input
              type="text"
              maxLength={60}
              value={draft.instagramHandle}
              onChange={(e) => setDraft({ ...draft, instagramHandle: e.target.value })}
              placeholder="@deboraaraujostudio"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Link completo do Instagram
            </label>
            <input
              type="url"
              maxLength={240}
              value={draft.instagramUrl}
              onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/deboraaraujostudio"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Abertura
            </label>
            <input
              type="time"
              value={draft.openHour}
              onChange={(e) => setDraft({ ...draft, openHour: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Fechamento
            </label>
            <input
              type="time"
              value={draft.closeHour}
              onChange={(e) => setDraft({ ...draft, closeHour: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg text-sm font-mono-nums bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--studio-ink)] mb-1">
              Intervalo da grade
            </label>
            <select
              value={draft.slotIntervalMinutes}
              onChange={(e) =>
                setDraft({ ...draft, slotIntervalMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--studio-bg)] border border-[var(--studio-border)]"
            >
              <option value={15}>A cada 15 min</option>
              <option value={30}>A cada 30 min</option>
              <option value={45}>A cada 45 min</option>
              <option value={60}>A cada 60 min</option>
            </select>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--studio-ink)] mb-2">Dias de atendimento</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const active = draft.workingDays.includes(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      workingDays: active
                        ? prev.workingDays.filter((d) => d !== day.id)
                        : [...prev.workingDays, day.id].sort(),
                    }))
                  }
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border ${
                    active
                      ? 'bg-[var(--studio-primary)] text-white border-[var(--studio-primary)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-border)]'
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </form>
  );
};
