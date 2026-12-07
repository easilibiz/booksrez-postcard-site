'use client';

import { useEffect } from 'react';

export function VisitTracker({ token }: { token: string }) {
  useEffect(() => {
    const key = `booksrez-visit:${token}`;
    const firstVisit = !localStorage.getItem(key);
    localStorage.setItem(key, '1');
    void fetch('/api/visit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, eventId: `${Date.now()}-${Math.random().toString(36).slice(2)}`, visitKind: firstVisit ? 'unique' : 'repeat' }),
      keepalive: true,
    }).catch(() => {});
  }, [token]);
  return null;
}
