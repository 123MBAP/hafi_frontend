// "Verify your email": send a real code through the backend, then check it.
// The email only counts as verified when the server returns a verification ticket.
import { API_BASE } from '@/api/apiClient';
import { CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EMAIL_RE } from './onboardingModel';
import { Notice, PrimaryButton, SecondaryButton, TextField, useTone } from './OnboardingUI';

type Props = {
  email: string;
  onEmailChange: (email: string) => void;
  verified: boolean;
  onVerified: (ticket: string, expiresInSeconds: number) => void;
  fieldError?: string;
};

async function postJson(path: string, body: unknown) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }
  return { ok: res.ok, status: res.status, data };
}

export default function EmailVerification({ email, onEmailChange, verified, onVerified, fieldError }: Props) {
  const t = useTone();
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<{ tone: 'success' | 'error' | 'info'; text: string; emailTaken?: boolean } | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const normalized = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(normalized);
  const codeVisible = Boolean(codeSentTo) && codeSentTo === normalized && !verified;

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    if (codeVisible) codeRef.current?.focus();
  }, [codeVisible]);

  const sendCode = async () => {
    if (!emailValid || sending || cooldown > 0) return;
    setSending(true);
    setMessage(null);
    try {
      const { ok, data } = await postJson('/api/onboarding/email/send-code', { email: normalized });
      if (ok) {
        setCodeSentTo(normalized);
        setCode('');
        setCooldown(Number(data.resendAvailableInSeconds) || 60);
        setMessage({ tone: 'success', text: `We sent a 6-digit code to ${normalized}. It expires in ${Math.round((data.expiresInSeconds || 600) / 60)} minutes.` });
      } else {
        if (data.retryAfterSeconds) setCooldown(Number(data.retryAfterSeconds));
        setMessage({ tone: 'error', text: data.error || 'We could not send the code. Please try again.', emailTaken: data.code === 'EMAIL_TAKEN' });
      }
    } catch {
      setMessage({ tone: 'error', text: 'We could not reach HafiConnect. Check your connection and try again.' });
    } finally {
      setSending(false);
    }
  };

  const checkCode = async () => {
    if (!/^\d{6}$/.test(code) || checking) return;
    setChecking(true);
    setMessage(null);
    try {
      const { ok, data } = await postJson('/api/onboarding/email/verify-code', { email: normalized, code });
      if (ok && data.verificationToken) {
        onVerified(data.verificationToken, Number(data.expiresInSeconds) || 1800);
        setMessage(null);
      } else {
        setMessage({ tone: 'error', text: data.error || 'That code did not work. Please try again.' });
        if (data.code === 'CODE_EXPIRED' || data.code === 'TOO_MANY_ATTEMPTS') setCode('');
      }
    } catch {
      setMessage({ tone: 'error', text: 'We could not reach HafiConnect. Check your connection and try again.' });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div>
      <TextField
        label="What is your email address?"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => {
          onEmailChange(e.target.value);
          setMessage(null);
        }}
        error={!message && fieldError ? fieldError : undefined}
        disabled={sending || checking}
        trailing={
          verified ? (
            <span className="inline-flex items-center gap-1.5 px-3 rounded-xl text-sm font-bold text-green-600 bg-green-500/10 border border-green-500/25">
              <CheckCircle2 className="w-4 h-4" aria-hidden /> Verified
            </span>
          ) : !codeVisible ? (
            <PrimaryButton onClick={sendCode} disabled={!emailValid || cooldown > 0} loading={sending} className="whitespace-nowrap">
              <Mail className="w-4 h-4" aria-hidden />
              {cooldown > 0 ? `${cooldown}s` : 'Verify email'}
            </PrimaryButton>
          ) : undefined
        }
      />

      {message && (
        <div className="mb-4">
          <Notice tone={message.tone}>
            {message.text}{' '}
            {message.emailTaken && (
              <Link to="/login" className="font-bold underline">
                Sign in
              </Link>
            )}
          </Notice>
        </div>
      )}

      {verified && !message && (
        <div className="mb-4">
          <Notice tone="success">Your email address is verified. Changing it will require a new code.</Notice>
        </div>
      )}

      {codeVisible && (
        <div className={`mt-1 p-4 rounded-xl border ${t.divider}`}>
          <TextField
            ref={codeRef}
            label="Enter verification code"
            hint={`Check the inbox (and spam folder) for ${codeSentTo}.`}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                checkCode();
              }
            }}
            className="!mb-3"
          />
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between">
            <SecondaryButton onClick={sendCode} disabled={cooldown > 0 || sending}>
              <RefreshCw className={`w-4 h-4 ${sending ? 'animate-spin' : ''}`} aria-hidden />
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </SecondaryButton>
            <PrimaryButton onClick={checkCode} disabled={code.length !== 6} loading={checking}>
              Verify code
            </PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}
