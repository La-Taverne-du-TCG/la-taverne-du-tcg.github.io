'use client';

import { useEffect, useState } from 'react';
import { Loader2, LogIn, UserX } from 'lucide-react';

import { fetchMe, getAuthClient, stripSessionVerifier } from '../lib/auth';
import AccountMenu from './AccountMenu';

/**
 * Bouton de connexion Discord (Neon Auth) pour le site public.
 * Après connexion, appelle GET /api/me avec le jeton Bearer de la session :
 * affiche le profil si le compte est dans la liste blanche, sinon « non autorisé ».
 */
export default function AuthButton() {
  const [status, setStatus] = useState('loading'); // loading | signedOut | signedIn | forbidden
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const client = await getAuthClient(); // précharge aussi le chunk @neon/auth
        // IMPORTANT : ne PAS retirer neon_auth_session_verifier avant ce getSession —
        // le SDK le lit depuis l'URL et l'envoie au serveur, qui échange le vérificateur
        // contre la session (cookie de défi présent, même navigateur). C'est lui qui
        // retire le param de l'URL en cas de succès.
        const { data } = await client.getSession();
        stripSessionVerifier(); // filet de sécurité si l'échange a échoué
        if (cancelled) return;
        if (!data?.user) {
          setStatus('signedOut');
          return;
        }
        try {
          const me = await fetchMe();
          if (cancelled) return;
          if (!me) {
            setStatus('signedOut');
            return;
          }
          setProfile(me);
          setStatus('signedIn');
        } catch (e) {
          if (cancelled) return;
          setStatus(e?.status === 403 ? 'forbidden' : 'signedOut');
        }
      } catch {
        if (!cancelled) setStatus('signedOut');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function signIn() {
    setError(null);
    setBusy(true);
    try {
      const client = await getAuthClient();
      // signIn.social redirige la page vers Discord si tout va bien ; si on arrive
      // ici, c'est que la réponse contenait une erreur (domaine non fiable, etc.).
      const { error: err } = await client.signIn.social({
        provider: 'discord',
        callbackURL: `${window.location.origin}/`,
      });
      if (err) setError(err.message ?? 'Connexion Discord impossible.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion Discord impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      const client = await getAuthClient();
      await client.signOut();
    } catch {
      /* session déjà expirée côté serveur */
    }
    setProfile(null);
    setStatus('signedOut');
  }

  if (status === 'loading') {
    return (
      <span className="ml-1 rounded-lg p-1.5 text-muted" title="Vérification de la session…">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      </span>
    );
  }

  if (status === 'signedIn' && profile) {
    return <AccountMenu profile={profile} onSignOut={signOut} onProfileChange={setProfile} />;
  }

  if (status === 'forbidden') {
    return (
      <span
        className="ml-1 flex items-center gap-1.5 rounded-lg bg-panel px-2.5 py-1.5 text-sm text-muted"
        title="Ce profil Discord n'est pas dans la liste blanche de l'association. Demandez à un responsable de vous y ajouter."
      >
        <UserX className="h-4 w-4 text-red-400" aria-hidden="true" />
        <span className="hidden sm:inline">Accès réservé</span>
      </span>
    );
  }

  return (
    <span className="ml-1 flex items-center gap-1">
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
        title="Se connecter avec Discord (Neon Auth)"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogIn className="h-4 w-4" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{busy ? 'Redirection…' : 'Connexion'}</span>
      </button>
      {error && (
        <span className="max-w-48 truncate text-xs text-red-400" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
