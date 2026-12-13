import type { ChangeEventHandler, FormEventHandler, MouseEventHandler } from 'react';

export function NameModal({
  open,
  name,
  onNameChange,
  onSubmit,
  onClose,
}: {
  open: boolean;
  name: string;
  onNameChange: ChangeEventHandler<HTMLInputElement>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <div className={`modal-backdrop${open ? '' : ' hidden'}`} role="dialog" aria-modal="true" aria-labelledby="name-modal-title">
      <div className="name-modal">
        <button className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <div className="modal-spark">✳</div>
        <div className="eyebrow"><span className="eyebrow-line" /> READY WHEN YOU ARE</div>
        <h2 id="name-modal-title">First, what’s your name?</h2>
        <p>It’ll help everyone know you’ve arrived.</p>
        <form onSubmit={onSubmit}>
          <input autoComplete="name" placeholder="Your name" maxLength={32} value={name} onChange={onNameChange} required />
          <button className="button button-primary" type="submit">Start my room <span className="button-arrow">↗</span></button>
        </form>
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return <div className={`toast${message ? ' show' : ''}`} role="status" aria-live="polite">{message}</div>;
}
