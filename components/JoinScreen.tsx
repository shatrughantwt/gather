import type { ChangeEventHandler, FormEventHandler, MouseEventHandler } from 'react';

export function JoinScreen({
  roomInput,
  guestName,
  onRoomInputChange,
  onGuestNameChange,
  onSubmit,
  onBack,
}: {
  roomInput: string;
  guestName: string;
  onRoomInputChange: ChangeEventHandler<HTMLInputElement>;
  onGuestNameChange: ChangeEventHandler<HTMLInputElement>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onBack: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <section id="join-view" className="join-view view active" aria-labelledby="join-heading">
      <button className="back-link" onClick={onBack}>← Back</button>
      <div className="join-panel"><div className="join-form-wrap">
        <h2 id="join-heading">Join a meeting</h2>
        <p className="join-copy">Enter the meeting link or room code and your name.</p>
        <form id="join-form" onSubmit={onSubmit}>
          <label htmlFor="room-code">Meeting link or code</label>
          <div className="input-wrap"><span className="input-link-icon">↗</span><input id="room-code" autoComplete="off" placeholder="Paste a link or enter a code" value={roomInput} onChange={onRoomInputChange} required /></div>
          <label htmlFor="guest-name">Your name</label>
          <input id="guest-name" autoComplete="name" placeholder="Your name" maxLength={32} value={guestName} onChange={onGuestNameChange} required />
          <button className="button button-primary join-submit" type="submit">Join meeting <span className="button-arrow">↗</span></button>
        </form>
      </div></div>
    </section>
  );
}
