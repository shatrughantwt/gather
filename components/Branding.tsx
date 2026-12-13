import type { MouseEventHandler } from 'react';

export type Theme = 'light' | 'dark';

export function LogoMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 28 28" aria-hidden="true">
      <path className="mark-back" d="M15.8 4.5h5.1a4.1 4.1 0 0 1 4.1 4.1v5.1a4.1 4.1 0 0 1-4.1 4.1h-1.2v3.4l-4.1-3.4h-1.1a4.1 4.1 0 0 1-4.1-4.1V8.6a4.1 4.1 0 0 1 4.1-4.1h1.3Z" />
      <path className="mark-front" d="M8.1 8.2h5.1a4.1 4.1 0 0 1 4.1 4.1v5.1a4.1 4.1 0 0 1-4.1 4.1h-1.1l-4.1 3.4v-3.4H6.8a4.1 4.1 0 0 1-4.1-4.1v-5.1a4.1 4.1 0 0 1 4.1-4.1h1.3Z" />
    </svg>
  );
}

function ThemeIcon({ theme }: { theme: Theme }) {
  return theme === 'dark' ? (
    <svg className="theme-icon moon-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 15.2A8.4 8.4 0 0 1 8.8 3.6 8.5 8.5 0 1 0 20.4 15.2Z" /></svg>
  ) : (
    <svg className="theme-icon sun-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>
  );
}

export function ThemeButton({ theme, onClick }: { theme: Theme; onClick: MouseEventHandler<HTMLButtonElement> }) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return <button className="theme-toggle" type="button" aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`} onClick={onClick}><ThemeIcon theme={theme} /></button>;
}
