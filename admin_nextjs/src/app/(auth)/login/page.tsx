'use client';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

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
    'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#002970] focus:ring-2 focus:ring-[#002970]/15';

  return (
    <main className="grid min-h-screen w-full bg-white lg:grid-cols-12">
      {/* Left Enterprise Brand Panel */}
      <section className="hidden flex-col justify-between bg-[#002970] p-12 text-white lg:col-span-5 lg:flex xl:p-16">
        <div>
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.png"
              alt="Aditya Media"
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/25"
            />
            <div>
              <p className="font-display text-2xl font-bold tracking-tight text-white">
                Aditya <span className="text-[#00BAF2]">Media</span>
              </p>
              <p className="text-xs font-medium text-sky-200/90">
                Admin Dashboard
              </p>
            </div>
          </div>

          <div className="mt-16 border-t border-white/15 pt-10">
            <h1 className="font-display text-3xl font-bold leading-tight text-white">
              Odisha Media &amp; Welfare Operations
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-sky-100/80">
              Central workspace for editorial publishing, HD shorts, Acting Auditions, Kalyan Bima policies, Ama Sarira health guides, and Puraskara rewards.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-6 text-xs text-sky-200/75">
          <span>adityamedia.in</span>
          <span>Bhubaneswar, Odisha</span>
        </div>
      </section>

      {/* Right Clean Sign-In Panel */}
      <section className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-12 sm:px-12 lg:col-span-7">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3.5 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.png"
              alt="Aditya Media"
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
            <div>
              <p className="font-display text-xl font-bold text-[#002970]">
                Aditya <span className="text-[#00BAF2]">Media</span>
              </p>
              <p className="text-xs text-slate-500">Admin Dashboard</p>
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Sign in to Admin
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter your staff credentials to access the console.
          </p>

          {/* Clean Underline Tabs */}
          <div className="mt-7 flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode('password');
                setErr('');
              }}
              className={`-mb-px flex-1 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
                mode === 'password'
                  ? 'border-[#002970] text-[#002970]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('otp');
                setErr('');
              }}
              className={`-mb-px flex-1 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
                mode === 'otp'
                  ? 'border-[#002970] text-[#002970]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Phone OTP
            </button>
          </div>

          <div className="mt-6">
            {mode === 'password' ? (
              <form onSubmit={onPasswordLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email address
                  </label>
                  <input
                    type="email"
                    className={input}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@adityamedia.app"
                    autoComplete="email"
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      className={`${input} pr-10`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      minLength={6}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  disabled={busy}
                  className="mt-2 w-full rounded-lg bg-[#002970] py-2.5 text-sm font-semibold text-white transition hover:bg-[#001F54] disabled:opacity-60"
                >
                  {busy ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            ) : step === 'phone' ? (
              <form onSubmit={onPhone} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Phone number
                  </label>
                  <input
                    className={input}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91XXXXXXXXXX"
                    required
                    inputMode="tel"
                    autoFocus
                  />
                </div>
                <button
                  disabled={busy}
                  className="w-full rounded-lg bg-[#002970] py-2.5 text-sm font-semibold text-white transition hover:bg-[#001F54] disabled:opacity-60"
                >
                  {busy ? 'Sending code…' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={onCode} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Enter OTP sent to {phone}
                  </label>
                  <input
                    className={`${input} tracking-[0.2em]`}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                  />
                </div>
                <button
                  disabled={busy}
                  className="w-full rounded-lg bg-[#002970] py-2.5 text-sm font-semibold text-white transition hover:bg-[#001F54] disabled:opacity-60"
                >
                  {busy ? 'Verifying…' : 'Verify & Sign in'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="w-full text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
                >
                  Use a different number
                </button>
              </form>
            )}

            {err && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {err}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
