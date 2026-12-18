import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Globe,
  Instagram,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Share2,
  User,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { GOOGLE_CLIENT_ID } from '../lib/supabase';
import {
  buildLibraryShareUrl,
  generateNoncePair,
  signInWithGoogle,
  signInWithGoogleIdToken,
  signInWithMagicLink,
} from '../services/cloudSync';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            nonce?: string;
            callback: (response: { credential?: string }) => void;
            ux_mode?: 'popup' | 'redirect';
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

export function AccountModal() {
  const isOpen = useLibraryStore((s) => s.isAccountOpen);
  const setOpen = useLibraryStore((s) => s.setAccountOpen);
  const profile = useLibraryStore((s) => s.profile);
  const userEmail = useLibraryStore((s) => s.userEmail);
  const updateMyProfile = useLibraryStore((s) => s.updateMyProfile);
  const refreshSession = useLibraryStore((s) => s.refreshSession);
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

  // Magic link fallback & Google Identity Services button
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setDisplayName(profile.displayName);
      setIsPublic(profile.isPublic);
      setErrorMsg('');
      setStatusMsg('');
    }
  }, [profile, isOpen]);

  // Mount native Google Identity Services button so Google shows "BiblioNEXO"
  // directly from biblio.nexoliterario.com without redirecting through supabase.co
  useEffect(() => {
    if (!isOpen || profile) return;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const mountGsi = async () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      try {
        const { rawNonce, hashedNonce } = await generateNoncePair();
        if (cancelled || !googleBtnRef.current) return true;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: hashedNonce,
          ux_mode: 'popup',
          callback: async (response) => {
            if (!response.credential) {
              setErrorMsg('Google no devolvió una credencial válida. Probá de nuevo.');
              return;
            }
            setSigningInGoogle(true);
            setErrorMsg('');
            try {
              await signInWithGoogleIdToken(response.credential, rawNonce);
              await refreshSession();
            } catch (err) {
              setErrorMsg(
                err instanceof Error ? err.message : 'No pudimos completar el ingreso con Google.'
              );
            } finally {
              setSigningInGoogle(false);
            }
          },
        });

        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(340, googleBtnRef.current.clientWidth || 320),
          locale: 'es',
        });
        setGsiReady(true);
        return true;
      } catch {
        return false;
      }
    };

    mountGsi().then((ok) => {
      if (!ok && !cancelled) {
        let tries = 0;
        pollTimer = setInterval(async () => {
          tries++;
          const mounted = await mountGsi();
          if (mounted || tries > 20) {
            if (pollTimer) clearInterval(pollTimer);
          }
        }, 250);
      }
    });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [isOpen, profile]);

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
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-3 sm:p-5"
    >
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

              {/* Native Google Identity Services Button (shows BiblioNEXO directly!) */}
              <div className="space-y-2">
                <div className="relative w-full min-h-[48px] flex items-center justify-center rounded-[8px] bg-white border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F] p-1">
                  <div
                    ref={googleBtnRef}
                    className={`w-full flex justify-center ${signingInGoogle ? 'opacity-30 pointer-events-none' : ''}`}
                  />
                  {signingInGoogle && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/85 rounded-[6px] text-xs font-display font-bold text-[#0D0D0F]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#901D78]" />
                      Ingresando con Google...
                    </div>
                  )}
                </div>

                {!gsiReady && !signingInGoogle && (
                  <button
                    onClick={handleGoogleLogin}
                    className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F5D000] w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                  >
                    Continuar con Google (alternativo)
                  </button>
                )}
              </div>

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
