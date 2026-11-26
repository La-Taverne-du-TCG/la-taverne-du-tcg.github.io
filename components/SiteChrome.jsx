import { Code2, Globe } from 'lucide-react';
import AuthButton from './AuthButton';
import Logo from './Logo';

const NAV = [
  { href: '#/', label: 'Accueil' },
  { href: '#/about', label: 'L’association' },
  { href: '#/rules', label: 'Règlement' },
  { href: '#/join', label: 'Nous rejoindre' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <a href="#/" className="flex items-center gap-2 font-bold text-accent">
          <Logo className="h-7 w-7" />
          <span className="hidden sm:inline">La Taverne du TCG</span>
        </a>
        <nav className="flex items-center gap-1 text-sm">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-muted transition-colors hover:bg-panel hover:text-text"
            >
              {item.label}
            </a>
          ))}
          <AuthButton />
          <a
            href="https://github.com/La-Taverne-du-TCG"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-text"
            aria-label="GitHub de l'association"
            title="GitHub"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8 mt-12">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 text-center text-sm text-muted">
        <div className="flex items-center gap-2">
          <Logo className="h-6 w-6" />
          <span className="font-semibold text-text">La Taverne du TCG</span>
        </div>
        <p>Résultats publiés des tournois et ligues de l’association.</p>
        <p className="flex items-center gap-1 text-xs">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          Site public servi par GitHub Pages
        </p>
      </div>
    </footer>
  );
}
