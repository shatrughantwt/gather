import type { MouseEventHandler } from 'react';
import { LogoMark, ThemeButton, type Theme } from './Branding';

function HomeIllustration() {
  return (
    <div className="hero-art" aria-label="Illustration of friends connecting on a video call">
      <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-sun" />
      <div className="art-card card-lavender"><div className="person person-lavender"><div className="hair hair-dark" /><div className="face face-one"><span className="eye e1" /><span className="eye e2" /><span className="smile" /></div><div className="shirt shirt-purple" /></div><span className="art-card-label">Maya</span><span className="tiny-wave">〰</span></div>
      <div className="art-card card-peach"><div className="person person-peach"><div className="hair hair-brown" /><div className="face face-two"><span className="eye e1" /><span className="eye e2" /><span className="smile" /></div><div className="shirt shirt-coral" /></div><span className="art-card-label">you</span><span className="mini-mic">⌁</span></div>
      <div className="art-card card-yellow"><div className="person person-yellow"><div className="hair hair-black" /><div className="face face-three"><span className="eye e1" /><span className="eye e2" /><span className="smile" /></div><div className="shirt shirt-green" /></div><span className="art-card-label">Leo</span><span className="tiny-wave">〰</span></div>
    </div>
  );
}

export function HomeScreen({ onStart, onJoin }: { onStart: MouseEventHandler<HTMLButtonElement>; onJoin: MouseEventHandler<HTMLButtonElement> }) {
  return (
    <section id="home-view" className="home-view view active">
      <div className="hero-copy">
        <h1>Start a call.<br /><em>Share a screen.</em></h1>
        <p className="hero-subtitle">Create a meeting and invite people with a link. Guests don’t need an account.</p>
        <div className="home-actions">
          <button id="start-meeting" className="button button-primary" onClick={onStart}><span className="button-icon">＋</span> Start meeting <span className="button-arrow">↗</span></button>
          <button id="open-join" className="button button-secondary" onClick={onJoin}><span className="join-icon">↗</span> Join meeting</button>
        </div>
      </div>
      <HomeIllustration />
    </section>
  );
}

export function SiteHeader({ theme, onThemeToggle }: { theme: Theme; onThemeToggle: MouseEventHandler<HTMLButtonElement> }) {
  return <header className="topbar"><a className="brand" href="#home" aria-label="Gather home"><LogoMark /><span>gather</span></a><div className="topbar-right"><ThemeButton theme={theme} onClick={onThemeToggle} /></div></header>;
}
