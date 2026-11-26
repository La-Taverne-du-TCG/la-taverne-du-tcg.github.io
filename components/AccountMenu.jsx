'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, LogOut, ShieldCheck } from 'lucide-react';

import { updateRgpd } from '../lib/auth';

/** Lien CNIL : qu'est-ce qu'une donnée personnelle. */
const CNIL_URL = 'https://www.cnil.fr/fr/identifier-les-donnees-personnelles';

/**
 * Menu du compte connecté (header) : sous-menu « Mon compte » avec le consentement
 * RGPD en self-service (case à cocher soi-même) + lien CNIL + déconnexion.
 * `profile.rgpd_consent` vaut null si aucun adhérent n'est lié au compte Discord.
 */
export default function AccountMenu({ profile, onSignOut, onProfileChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const accepted = profile.rgpd_consent === true;

  const toggleRgpd = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await updateRgpd(!accepted);
      onProfileChange?.({ ...profile, rgpd_consent: res.rgpd_consent });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative ml-1" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg bg-panel px-2.5 py-1.5 text-sm text-text transition-colors hover:border-accent/60"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
        <span className="max-w-32 truncate font-medium">{profile.name ?? 'Membre'}</span>
        {profile.role === 'admin' && (
          <span className="rounded bg-accent/20 px-1.5 py-0.5 text-xs font-semibold text-accent">admin</span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-border bg-panel p-3 shadow-xl"
        >
          <p className="px-1 pb-2 text-xs text-muted">
            Compte Discord · {profile.role === 'admin' ? 'responsable' : 'membre'}
          </p>

          <div className="rounded-lg border border-border/70 bg-panel2 p-3">
            <p className="text-sm font-semibold text-text">Mon consentement RGPD</p>
            {profile.rgpd_consent == null ? (
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Aucun adhérent n’est lié à ce compte Discord : demandez le rattachement dans
                l’application pour gérer votre consentement ici.
              </p>
            ) : (
              <>
                <div className="mt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={accepted}
                    aria-label="Consentement RGPD"
                    disabled={busy}
                    onClick={toggleRgpd}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
                      accepted ? 'bg-emerald-500' : 'bg-border'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        accepted ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-semibold ${accepted ? 'text-emerald-300' : 'text-muted'}`}>
                    {accepted ? 'Accepté' : 'Refusé'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Sans consentement, vos résultats apparaissent comme « Anonyme » sur le site public.{' '}
                  <a
                    href={CNIL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
                  >
                    Qu’est-ce qu’une donnée personnelle ? (CNIL)
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </p>
              </>
            )}
            {error && (
              <p className="mt-2 text-xs text-red-400" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-panel2 hover:text-text"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
