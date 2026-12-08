'use client';

import { useEffect } from 'react';

export function VisitTracker({ token }: { token: string }) {
  useEffect(() => {
    const key = `booksrez-visit:${token}`;
    let firstVisit = true;
    try {
      firstVisit = !localStorage.getItem(key);
      localStorage.setItem(key, '1');
    } catch {
      // A browser can block persistent storage while still allowing the visit request.
    }
    void fetch('/api/visit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, eventId: `${Date.now()}-${Math.random().toString(36).slice(2)}`, visitKind: firstVisit ? 'unique' : 'repeat' }),
      keepalive: true,
    }).catch(() => {});
  }, [token]);
  return null;
}
