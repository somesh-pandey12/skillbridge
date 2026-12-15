import Header from '../components/Header';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  UploadCloud,
  ArrowRight,
  FileText,
  BriefcaseBusiness,
  MessagesSquare,
} from 'lucide-react';
import api from '../lib/api';
import Interview from './Interview';
import VoiceRecorder from '../components/VoiceRecorder';

function Upload({ done }) {
  const [mode, change] = useState('File'),
    [file, choose] = useState(null),
    [text, write] = useState(''),
    [busy, wait] = useState(false),
    [error, fail] = useState('');
  async function submit() {
    wait(true);
    fail('');
    try {
      const body = new FormData();
      if (file) body.append('resume', file);
      const { data } =
        mode === 'File'
          ? await api.post('/resume/upload', body)
          : await api.post('/resume/analyze-text', { text });
      done(data);
    } catch (e) {
      fail(
        e.response?.data?.message ||
          'Upload failed. Check your connection and retry.',
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel">
      <small>01 / RESUME</small>
      <h2>Build your skills profile</h2>
      <div className="tabs">
        {['File', 'Text', 'Voice'].map((m) => (
          <button
            key={m}
            disabled={busy}
            aria-pressed={mode === m}
            onClick={() => {
              change(m);
              fail('');
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {mode === 'File' ? (
        <label
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy) choose(e.dataTransfer.files[0]);
          }}
        >
          <UploadCloud size={36} />
          <b>{file?.name || 'Drop a resume here or browse files'}</b>
          <p>PDF, JPG or PNG · 5 MB max · Up to 5 pages</p>
          <input
            type="file"
            disabled={busy}
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => choose(e.target.files[0])}
          />
        </label>
      ) : mode === 'Text' ? (
        <textarea
          aria-label="Resume text"
          placeholder="Paste your resume…"
          value={text}
          maxLength={30000}
          onChange={(e) => write(e.target.value)}
        />
      ) : (
        <div className="voice">
          <VoiceRecorder onAnalysisComplete={done} />
        </div>
      )}
      <p>
        We save extracted profile details. When AI is enabled, resume text is
        sent to Groq for analysis.
      </p>
      {error && <p role="alert">{error}</p>}
      {mode !== 'Voice' && (
        <button
          className="primary"
          onClick={submit}
          disabled={busy || (mode === 'File' ? !file : text.trim().length < 30)}
        >
          {busy ? 'Reading resume…' : 'Analyze resume'}
          <ArrowRight />
        </button>
      )}
    </section>
  );
}
function Skills({ list }) {
  return (
    <div className="tags">
      {list.map((s) => (
        <span key={s}>{s}</span>
      ))}
    </div>
  );
}
export default function Workspace() {
  const nav = useNavigate(),
    loc = useLocation(),
    params = useParams();
  const [user, setUser] = useState(null),
    [history, setHistory] = useState([]),
    [current, select] = useState(null),
    [results, setResults] = useState(null),
    [error, fail] = useState('');
  const id = current?._id;
  useEffect(() => {
    let active = true;
    Promise.all([api.get('/auth/me'), api.get('/resume')])
      .then(([me, rows]) => {
        if (!active) return;
        setUser(me.data);
        setHistory(rows.data);
        select(
          rows.data.find(
            (r) => r._id === new URLSearchParams(location.search).get('resume'),
          ) || rows.data[0],
        );
      })
      .catch(() => {
        if (active) fail('Could not load your account.');
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!id) return;
    let active = true;
    api
      .get('/jobs/profiles/' + id)
      .then(({ data }) => {
        if (active) setResults({ ...data, id });
      })
      .catch(() => {
        if (active) fail('Could not load role profiles.');
      });
    return () => {
      active = false;
    };
  }, [id]);
  const ready = results?.id === id && !!id;
  const page =
    loc.pathname === '/dashboard' || !id
      ? 0
      : loc.pathname === '/interview'
        ? 2
        : 1;
  const target = new URLSearchParams(loc.search).get('company') || params.name;
  const jobs = ready ? results.items : [];
  const role = new URLSearchParams(loc.search).get('role');
  const job = jobs.find(
    (j) => j.company === target && (!role || j.role === role),
  ) ||
    jobs[0] || {
      company: 'General',
      role: 'Technical interview',
      matched: [],
      missing: [],
    };
  function visit(index, j = job) {
    nav(
      '/' +
        ['dashboard', 'jobs', 'interview'][index] +
        '?resume=' +
        id +
        '&company=' +
        encodeURIComponent(j.company) +
        '&role=' +
        encodeURIComponent(j.role),
    );
  }
  function open(row) {
    select(row);
    nav('/jobs?resume=' + row._id);
  }
  return (
    <div className="sb desk">
      <Header />
      <main>
        <div className="steps">
          {[FileText, BriefcaseBusiness, MessagesSquare].map((Icon, i) => (
            <button
              key={i}
              disabled={!id && i > 0}
              aria-current={page === i ? 'step' : undefined}
              onClick={() => visit(i)}
            >
              <Icon size={18} />
              {['Resume', 'Matches', 'Interview'][i]}
            </button>
          ))}
        </div>
        {error ? (
          <div role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </div>
        ) : !user ? (
          <p>Loading your workspace…</p>
        ) : page === 0 ? (
          <>
            <h1>Hi, {user.name.split(' ')[0]}</h1>
            <div className="columns">
              <Upload
                done={(row) => {
                  setHistory([row, ...history].slice(0, 10));
                  open(row);
                }}
              />
              <aside className="panel">
                <small>RECENT PROFILES</small>
                <h2>Your resumes</h2>
                {!history.length && (
                  <p>
                    Your last ten analyses will appear here. Upload a resume to
                    see your skills, compare roles and start a mock interview.
                  </p>
                )}
                {history.map((r) => (
                  <button key={r._id} className="row" onClick={() => open(r)}>
                    {new Date(r.createdAt).toLocaleDateString()} ·{' '}
                    {r.parsedSkills.slice(0, 3).join(', ')}{' '}
                    <ArrowRight size={16} />
                  </button>
                ))}
              </aside>
            </div>
          </>
        ) : !ready ? (
          <p>Comparing skills…</p>
        ) : page === 2 ? (
          <Interview
            key={job.company + job.role}
            job={job}
            skills={current.parsedSkills}
            back={() => visit(1)}
          />
        ) : (
          <>
            <h1>Company matches</h1>
            <section className="panel">
              <small>{current.parsedSkills.length} DETECTED SKILLS</small>
              <Skills list={current.parsedSkills} />
              <p>
                {results.source} · Skill coverage = matched skills ÷ required
                skills. Hiring status is unverified.
              </p>
            </section>
            {!jobs.length && (
              <section className="panel">
                <p>
                  No matching role yet. You can still practise your detected
                  skills.
                </p>
                <button className="primary" onClick={() => visit(2)}>
                  Practise skills
                </button>
              </section>
            )}
            <div className="cards">
              {jobs.map((j, i) => (
                <section key={i} className="panel">
                  <strong className="percent">{j.score}%</strong>
                  <small>{j.company}</small>
                  <h2>{j.role}</h2>
                  <progress max="100" value={j.score} />
                  <Skills list={j.matched} />
                  <p>
                    {j.missing.length
                      ? 'To develop · ' + j.missing.join(', ')
                      : 'All listed skills matched'}
                  </p>
                  <button className="ghost" onClick={() => visit(2, j)}>
                    Practise interview <ArrowRight size={16} />
                  </button>
                </section>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
