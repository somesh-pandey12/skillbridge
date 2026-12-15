import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import api from '../lib/api';
export default function LandingPage() {
  const [signup, toggle] = useState(false),
    [show, reveal] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    location.search.includes('expired')
      ? 'Session expired. Sign in again.'
      : location.search.includes('auth_failed')
        ? 'Google sign-in failed. Try your email.'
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
          SkillBridge AI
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
          {import.meta.env.VITE_GOOGLE_ENABLED === 'true' && (
            <a className="ghost" href={api.defaults.baseURL + '/auth/google'}>
              Continue with Google
            </a>
          )}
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
