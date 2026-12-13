'use client';
import { useState } from 'react';

type Mode = 'password' | 'otp';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');

  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function post(url: string, body: object) {
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.message ?? 'Something went wrong');
        return null;
      }
      return json;
    } catch {
      setErr('Cannot reach server');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function onPasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (await post('/api/auth/login', { email: email.trim(), password })) {
      window.location.assign('/overview');
    }
  }

  function normalizePhone(raw: string) {
    const p = raw.trim();
    return /^\d{10}$/.test(p) ? `+91${p}` : p;
  }

  async function onPhone(e: React.FormEvent) {
    e.preventDefault();
    const p = normalizePhone(phone);
    setPhone(p);
    if (await post('/api/auth/otp', { phone: p })) setStep('code');
  }

  async function onCode(e: React.FormEvent) {
    e.preventDefault();
    if (await post('/api/auth/login', { phone: normalizePhone(phone), code: code.trim() })) {
      window.location.assign('/overview');
    }
  }

  const input =
    'w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition focus:border-amber focus:ring-2 focus:ring-amber-50';
  const tabCls = (active: boolean) =>
    `flex-1 rounded-md py-2 text-xs font-semibold transition ${
      active ? 'bg-gradient-to-r from-[#00BAF2] to-[#002E9E] text-white shadow-sm' : 'text-muted hover:text-ink'
    }`;

  return (
    <main className="grid min-h-screen place-items-center bg-page px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand-logo.jpeg"
            alt="Aditya Media"
            className="h-11 w-11 shrink-0 rounded-full object-cover shadow-sm"
          />
          <div>
            <h1 className="font-display text-lg font-bold leading-tight tracking-tight">
              <span className="text-[#002E9E]">Aditya </span>
              <span className="text-[#00BAF2]">Media</span>
            </h1>
            <p className="text-xs text-muted">Admin panel</p>
          </div>
        </div>

        <div className="mb-5 flex gap-1 rounded-md border border-line bg-page p-1">
          <button
            type="button"
            className={tabCls(mode === 'password')}
            onClick={() => {
              setMode('password');
              setErr('');
            }}
          >
            Email &amp; Password
          </button>
          <button
            type="button"
            className={tabCls(mode === 'otp')}
            onClick={() => {
              setMode('otp');
              setErr('');
            }}
          >
            Phone OTP
          </button>
        </div>

        {mode === 'password' ? (
          <form onSubmit={onPasswordLogin} className="space-y-4">
            <label className="block text-sm font-medium">
              Staff email
              <input
                type="email"
                className={`${input} mt-1.5`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@adityamedia.app"
                autoComplete="email"
                required
                autoFocus
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <div className="relative mt-1.5">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className={`${input} pr-14`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted hover:text-amber-text"
                >
                  {showPwd ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
            <button
              disabled={busy}
              className="w-full rounded-md bg-amber py-2.5 text-sm font-semibold text-white transition hover:bg-amber-hover disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        ) : step === 'phone' ? (
          <form onSubmit={onPhone} className="space-y-4">
            <label className="block text-sm font-medium">
              Staff phone number
              <input
                className={`${input} mt-1.5`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91XXXXXXXXXX"
                required
                inputMode="tel"
                autoFocus
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-md bg-amber py-2.5 text-sm font-semibold text-white transition hover:bg-amber-hover disabled:opacity-60"
            >
              {busy ? 'Sending…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={onCode} className="space-y-4">
            <label className="block text-sm font-medium">
              Enter the code sent to {phone}
              <input
                className={`${input} mt-1.5 tracking-widest`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-md bg-amber py-2.5 text-sm font-semibold text-white transition hover:bg-amber-hover disabled:opacity-60"
            >
              {busy ? 'Verifying…' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setStep('phone')}
              className="w-full text-xs text-muted hover:underline"
            >
              Use a different number
            </button>
          </form>
        )}

        {err && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {err}
          </p>
        )}
      </div>
    </main>
  );
}
