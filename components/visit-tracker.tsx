'use client';

import { useEffect } from 'react';

export function VisitTracker({ token }: { token: string }) {
  useEffect(() => {
    const key = `booksrez-visit:${token}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    void fetch('/api/visit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
      keepalive: true,
    }).catch(() => sessionStorage.removeItem(key));
  }, [token]);
  return null;
}
