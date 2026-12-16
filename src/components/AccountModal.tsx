import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Globe,
  Instagram,
  Lock,
  LogOut,
  Mail,
  Share2,
  User,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import {
  buildLibraryShareUrl,
  signInWithGoogle,
  signInWithMagicLink,
} from '../services/cloudSync';

export function AccountModal() {
  const isOpen = useLibraryStore((s) => s.isAccountOpen);
  const setOpen = useLibraryStore((s) => s.setAccountOpen);
  const profile = useLibraryStore((s) => s.profile);
  const userEmail = useLibraryStore((s) => s.userEmail);
  const updateMyProfile = useLibraryStore((s) => s.updateMyProfile);
  const signOut = useLibraryStore((s) => s.signOut);
  const openPublicLibrary = useLibraryStore((s) => s.openPublicLibrary);
  const setStoryShareTarget = useLibraryStore((s) => s.setStoryShareTarget);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Magic link fallback
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setDisplayName(profile.displayName);
      setIsPublic(profile.isPublic);
      setErrorMsg('');
      setStatusMsg('');
    }
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const shareUrl = profile ? buildLibraryShareUrl(profile.username) : '';

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar con Google. Verificá que Google OAuth esté habilitado en Supabase.'
      );
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setSendingEmail(true);
    setErrorMsg('');
    try {
      await signInWithMagicLink(emailInput);
      setEmailSent(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No pudimos enviar el enlace.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await updateMyProfile({ username, displayName, isPublic });
      setStatusMsg('¡Perfil guardado!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Biblioteca 3D de @${profile?.username} en BiblioNexo`,
          text: 'Mirá mi biblioteca virtual 3D y mis reseñas en BiblioNexo:',
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto nexo-card-cream text-[#1C1C22]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              {profile ? 'CUENTA SINCRONIZADA' : 'GUARDÁ Y COMPARTÍ TU BIBLIOTECA'}
            </div>
            <h2 className="font-display text-2xl font-bold leading-none">
              {profile ? `@${profile.username}` : 'Ingresar a BiblioNexo'}
            </h2>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!profile ? (
            <>
              <p className="text-sm text-[#1C1C22] leading-relaxed">
                Iniciá sesión para guardar tus libros 3D en la nube, elegir tu{' '}
                <strong className="text-[#901D78]">@usuario</strong> y compartir tu biblioteca y tus
                reseñas con otros lectores.
              </p>

              {/* Google OAuth Button */}
              <button
                onClick={handleGoogleLogin}
                className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F5D000] w-full py-3 px-4 text-sm flex items-center justify-center gap-2.5 shadow-[4px_4px_0_#0D0D0F]"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continuar con Google (Gmail)
              </button>

              <div className="flex items-center gap-3 text-[11px] font-mono-nexo text-[#5A5A66]">
                <span className="h-[1px] flex-1 bg-[#0D0D0F]/15" />
                <span>O CON ENLACE A TU EMAIL</span>
                <span className="h-[1px] flex-1 bg-[#0D0D0F]/15" />
              </div>

              {emailSent ? (
                <div className="p-4 rounded-[10px] bg-[#F7EAF4] border-2 border-[#901D78] text-xs text-[#6D145B] space-y-1">
                  <p className="font-display font-bold text-sm">¡Revisá tu bandeja de entrada!</p>
                  <p>
                    Te enviamos un enlace mágico a <strong>{emailInput}</strong>. Tocá ese link para
                    ingresar directo a tu biblioteca.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleMagicLink} className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="tu@gmail.com"
                    className="flex-1 rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                  />
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="nexo-btn nexo-btn-dark px-3.5 py-2 text-xs flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#F5D000]" />
                    {sendingEmail ? 'Enviando...' : 'Entrar'}
                  </button>
                </form>
              )}

              {errorMsg && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border-2 border-red-700 rounded-[8px] px-3.5 py-2">
                  {errorMsg}
                </p>
              )}
            </>
          ) : (
            <>
              {/* Logged-in Profile Card */}
              <div className="flex items-center gap-3 bg-white p-3 rounded-[10px] border-2 border-[#0D0D0F]">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.displayName}
                    className="w-11 h-11 rounded-full border-2 border-[#0D0D0F] object-cover"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#901D78] text-white border-2 border-[#0D0D0F] flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-sm text-[#0D0D0F] truncate">
                    {profile.displayName}
                  </p>
                  <p className="text-xs text-[#5A5A66] truncate">{userEmail}</p>
                </div>
              </div>

              {/* Share Box */}
              <div className="bg-[#0D0D0F] text-white p-4 rounded-[12px] border-2 border-[#0D0D0F] shadow-[4px_4px_0_#F5D000] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-nexo text-[10px] uppercase tracking-widest text-[#F5D000]">
                    LINK DE TU BIBLIOTECA 3D
                  </span>
                  <span className="text-[10px] font-mono-nexo text-white/70 flex items-center gap-1">
                    {profile.isPublic ? (
                      <>
                        <Globe className="w-3 h-3 text-[#F5D000]" /> Pública
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> Privada
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs font-mono-nexo bg-white/10 rounded-[6px] px-2.5 py-1.5 truncate text-white/90">
                  {shareUrl}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="nexo-btn nexo-btn-yellow py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                    {copied ? '¡Copiado!' : 'Compartir link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = `/@${profile.username}`;
                      openPublicLibrary(profile.username);
                      setOpen(false);
                    }}
                    className="nexo-btn bg-white text-[#0D0D0F] py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Ver pública
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setStoryShareTarget({ mode: 'shelfie' });
                  }}
                  className="nexo-btn nexo-btn-primary w-full py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Instagram className="w-3.5 h-3.5 text-[#F5D000]" />
                  Crear Story 9:16 de mi estantería 3D
                </button>
              </div>

              {/* Edit Handle & Privacy */}
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                    Tu @usuario único
                  </label>
                  <div className="flex items-center rounded-[8px] bg-white border-2 border-[#0D0D0F] overflow-hidden focus-within:border-[#901D78]">
                    <span className="px-3 py-2 bg-[#EAE5D7] font-mono-nexo text-sm font-bold text-[#901D78] border-r-2 border-[#0D0D0F]">
                      @
                    </span>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase())}
                      placeholder="tu_usuario"
                      className="flex-1 px-3 py-2 text-sm text-[#1C1C22] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                    Nombre visible
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                  />
                </div>

                <label className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-[8px] border-2 border-[#0D0D0F] cursor-pointer">
                  <div>
                    <p className="text-xs font-display font-bold text-[#0D0D0F]">
                      Biblioteca y reseñas públicas
                    </p>
                    <p className="text-[11px] text-[#5A5A66]">
                      Cualquiera con tu link puede ver tu estante 3D
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-4 h-4 accent-[#901D78]"
                  />
                </label>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border-2 border-red-700 rounded-[8px] px-3 py-2">
                    {errorMsg}
                  </p>
                )}
                {statusMsg && (
                  <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border-2 border-emerald-700 rounded-[8px] px-3 py-2 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> {statusMsg}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="text-xs font-display font-bold text-red-700 hover:bg-red-100 px-3 py-2 rounded-[6px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Cerrar sesión
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="nexo-btn nexo-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 hidden" />
                    {saving ? 'Guardando...' : 'Guardar perfil'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
