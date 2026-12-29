'use client';
import { useState } from 'react';
export default function Practice({ booking }: { booking: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <form
      className="practice"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
      }}
      onChange={() => setDone(false)}
    >
      <p id="test-note">Practice only. Use fictional details. Nothing is sent or saved.</p>
      <label>
        Test email
        <input
          type="email"
          autoComplete="off"
          required
          placeholder="rider@example.com"
          aria-describedby="test-note"
        />
      </label>
      {booking && (
        <label>
          Preferred day
          <input type="date" required />
        </label>
      )}
      <label>
        {booking ? 'What needs fixing?' : 'Which process needs attention?'}
        <textarea required rows={4} />
      </label>
      <button type="submit">Check request</button>
      <p role="status">{done ? 'Request checked. This preview sends nothing.' : ''}</p>
    </form>
  );
}
