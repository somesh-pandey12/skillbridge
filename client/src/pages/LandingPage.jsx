import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import api from '../lib/api';
export default function LandingPage() {
  const [signup, toggle] = useState(false),
    [show, reveal] = useState(false),
    [busy, setBusy] = useState(false);
  const messages = {
    auth_failed: 'Google sign-in failed. Check the deployed callback and backend version.',
    oauth_host: 'The login host and Google callback differ. Check the API and callback URLs.',
    oauth_session: 'The sign-in session could not be verified. Retry in one tab with cookies enabled.',
    oauth_incomplete: 'Incomplete response from Google. Start sign-in again.',
    oauth_denied: 'Google access was denied. Check consent and test-user access.',
    oauth_provider: 'Could not complete the Google request. Check the provider settings.',
    oauth_database: 'Could not load or save the account. Check the database connection.',
    oauth_token: 'Google token exchange failed. Check the web client settings.',
    invalid_client: 'Google rejected the client credentials. Check the web client ID and secret.',
    invalid_grant: 'Google rejected the sign-in code. Start a fresh login.',
    redirect_uri_mismatch: 'The callback URL differs from the registered Google redirect URI.',
    email_exists:
      'This email already has a password account. Sign in with your SkillBridge password.',
    unverified: 'Choose a Google account with a verified email.',
    google_disabled:
      'Google sign-in is not configured on the server. You can use email instead.',
  };
  const query = new URLSearchParams(location.search);
  const [error, setError] = useState(
    query.has('expired')
      ? 'Session expired. Sign in again.'
      : Object.hasOwn(messages, query.get('error'))
        ? messages[query.get('error')]
        : '',
  );
  if (localStorage.getItem('token'))
    return <Navigate replace to="/dashboard" />;
  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(
        signup ? '/auth/register' : '/auth/login',
        body,
      );
      localStorage.setItem('token', data.token);
      location.replace('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not reach the server. Please retry.',
      );
      setBusy(false);
    }
  }
  return (
    <main className="sb login">
      <section className="intro">
        <strong className="brand">
          <img src="/favicon.svg" alt="" />
          SkillBridge
        </strong>
        <div>
          <small>CAREER WORKSPACE</small>
          <h1>
            Turn your skills
            <br />
            into <em>answers.</em>
          </h1>
          <p>
            Find roles that fit your resume and practise the questions that
            matter for each one.
          </p>
        </div>
        <svg viewBox="0 0 600 260" aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => (
            <path
              key={i}
              d={`M -20 ${245 - i * 5} C 190 ${260 - i * 15}, 275 ${-190 + i * 19}, 630 ${140 + i * 4}`}
              fill="none"
              stroke="#66f6ca"
              strokeWidth="1.6"
              opacity={1 - i * 0.035}
            />
          ))}
        </svg>
      </section>
      <section className="entry">
        <form onSubmit={submit}>
          <small>YOUR ACCOUNT</small>
          <h2>{signup ? 'Create an account' : 'Welcome back'}</h2>
          <p>
            {signup
              ? 'Start with your email and a secure password.'
              : 'Sign in to continue to your workspace.'}
          </p>
          <a className="ghost" href={api.defaults.baseURL + '/auth/google'}>
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76A6.6 6.6 0 0 1 12 18.64a6.6 6.6 0 0 1-6.16-4.56H2.18v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.18a11 11 0 0 0 0 9.84Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.36c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.08l3.66 2.84A6.6 6.6 0 0 1 12 5.36Z"
              />
            </svg>
            Continue with Google
          </a>
          <div className="my-5 flex items-center gap-3 text-sm text-slate-500">
            <span className="flex-1 border-t" />or use email<span className="flex-1 border-t" />
          </div>
          {signup && (
            <label>
              Full name
              <input name="name" autoComplete="name" required maxLength="80" />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <span className="pass">
              <input
                name="password"
                type={show ? 'text' : 'password'}
                placeholder={
                  signup ? 'At least 8 characters' : 'Enter your password'
                }
                autoComplete={signup ? 'new-password' : 'current-password'}
                required
                minLength={signup ? 8 : 1}
              />
              <button
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => reveal(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="primary">
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
            <ArrowRight />
          </button>

          <p>
            {signup ? 'Already registered?' : 'New to SkillBridge?'}{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                toggle(!signup);
                setError('');
              }}
            >
              {signup ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}
