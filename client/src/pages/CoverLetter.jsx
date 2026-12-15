import { useState } from 'react';
import toast from 'react-hot-toast';
import Layout from '../components/Layout';
import api from '../lib/api';
export default function CoverLetter() {
  const [letter, set] = useState(''),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    set('');
    try {
      const { data } = await api.post(
        '/chat/cover-letter',
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      set(data.letter);
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Cannot reach the Node server. Check port 5000.', {duration: 9000},
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Layout>
      <small>APPLICATION TOOLS</small>
      <h1>Cover letter</h1>
      <div className="columns">
        <form className="panel" onSubmit={submit}>
          {['company', 'role', 'skills', 'experience'].map((key) => (
            <label key={key}>
              <small>{key.toUpperCase()}</small>
              <input
                className="block border rounded-lg w-full mb-4 p-3"
                name={key}
                required
                maxLength={1500}
              />
            </label>
          ))}
          <p>These details are sent to Groq to draft your letter.</p>
          <button className="primary" disabled={busy}>
            {busy ? 'Writing…' : 'Generate draft'}
          </button>
        </form>
        <section className="panel">
          <h2>Your draft</h2>
          <p className="whitespace-pre-wrap">
            {letter || 'Review the details before sending.'}
          </p>
          {letter && (
            <button
              className="ghost"
              onClick={() =>
                navigator.clipboard
                  .writeText(letter)
                  .then(() => toast.success('Copied'))
                  .catch(() =>
                    toast.error('Select the draft and copy it manually.'),
                  )
              }
            >
              Copy draft
            </button>
          )}
        </section>
      </div>
    </Layout>
  );
}
