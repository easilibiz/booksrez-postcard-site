'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

type Props = {
  formType?: 'evaluation' | 'feedback';
  campaignId?: string;
  recipientToken?: string;
  submitLabel?: string;
  variant?: 'default' | 'original';
  showMessage?: boolean;
};

export function ContactForm({ formType = 'evaluation', campaignId, recipientToken, submitLabel, variant = 'default', showMessage = true }: Props) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    const form = new FormData(event.currentTarget);
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        formType,
        campaignId,
        recipientToken,
        name: form.get('name'),
        email: form.get('email'),
        llcBand: form.get('llcBand'),
        currentTools: form.get('currentTools'),
        message: form.get('message'),
      }),
    });
    setStatus(response.ok ? 'success' : 'error');
    if (response.ok) event.currentTarget.reset();
  }

  if (status === 'success') {
    return <div className="form-success"><CheckCircle2 /><h3>Thank you.</h3><p>Your note has been received. We’ll follow up directly.</p></div>;
  }

  return (
    <form className={variant === 'original' ? 'contact-form form-grid original-form' : 'contact-form'} onSubmit={submit}>
      <label>Name<input name="name" required maxLength={120} /></label>
      <label>Email<input name="email" type="email" required maxLength={160} /></label>
      {formType === 'evaluation' ? <>
        <label>Number of LLCs
          <select name="llcBand" required defaultValue="">
            <option value="" disabled>Select…</option>
            <option value="1-2">1–2</option>
            <option value="3-5">3–5</option>
            <option value="6-10">6–10</option>
            <option value="11+">More than 10</option>
          </select>
        </label>
        <label>Current tools<input name="currentTools" placeholder="QuickBooks, Stessa, spreadsheets…" maxLength={200} /></label>
      </> : <label className="full-field">How can we improve—or help?<textarea name="message" required maxLength={2000} rows={5} /></label>}
      {formType === 'evaluation' && showMessage && <label className="full-field">Anything we should know?<textarea name="message" maxLength={2000} rows={3} /></label>}
      <button type="submit" disabled={status === 'sending'} className="form-button button button-primary">
        {status === 'sending' ? 'Sending…' : (submitLabel || (formType === 'feedback' ? 'Send feedback' : 'Get the check-up'))} <ArrowRight />
      </button>
      {status === 'error' && <p className="form-error" role="alert">We couldn’t send that. Please check the fields and try again.</p>}
    </form>
  );
}
