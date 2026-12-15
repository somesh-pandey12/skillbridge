import { useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';

export default function Interview({ job, skills, back }) {
  const [round, setRound] = useState(null),
    [reviews, save] = useState([]),
    [answer, edit] = useState(''),
    [feedback, review] = useState(null),
    [busy, wait] = useState(false);
  const question = round?.questions[reviews.length];
  async function request() {
    wait(true);
    try {
      const { data } = question
        ? await api.post('/chat/interview-feedback', {
            question,
            answer,
            company: job.company,
          })
        : await api.post('/chat/interview-questions', {
            company: job.company,
            role: job.role,
            skills: job.matched.length ? job.matched : skills,
            missing: job.missing,
            level: 'Junior',
          });
      if (question) review(data);
      else setRound(data);
    } catch {
      toast.error('Could not reach the coach. Try again shortly.');
    } finally {
      wait(false);
    }
  }
  function next() {
    save([...reviews, { question, answer, ...feedback }]);
    edit('');
    review(null);
  }
  return (
    <section className="panel practice">
      <small>
        {job.company} / {job.role}
      </small>
      {!round ? (
        <>
          <h2>Ready to practise?</h2>
          <p>
            Five questions based on{' '}
            {job.matched.join(', ') || skills.slice(0, 5).join(', ')}. Get
            feedback after every answer.
          </p>
        </>
      ) : question ? (
        <>
          <p>
            {round.mode} · Question {reviews.length + 1} of{' '}
            {round.questions.length}
          </p>
          <progress value={reviews.length + 1} max={round.questions.length} />
          <h2>{question}</h2>
          <textarea
            aria-label="Answer"
            placeholder="Describe your approach, trade-offs and results…"
            value={answer}
            onChange={(e) => edit(e.target.value)}
            disabled={busy || !!feedback}
            maxLength={4000}
          />
          {feedback && (
            <article>
              <small>{feedback.mode}</small>
              <p>{feedback.feedback}</p>
            </article>
          )}
        </>
      ) : (
        <>
          <h2>Practice complete</h2>
          <p>Review your answers before leaving this session.</p>
          {reviews.map((r, i) => (
            <details key={i}>
              <summary>{r.question}</summary>
              <p>{r.answer}</p>
              <small>{r.mode}</small>
              <p>{r.feedback}</p>
            </details>
          ))}
        </>
      )}
      {(!round || question) && (
        <button
          className="primary"
          disabled={busy || !!(question && !answer.trim())}
          onClick={feedback ? next : request}
        >
          {busy
            ? 'Working…'
            : !round
              ? 'Start interview'
              : feedback
                ? reviews.length === 4
                  ? 'See summary'
                  : 'Next question'
                : 'Get feedback'}
        </button>
      )}
      <button className="ghost" onClick={back}>
        Back to matches
      </button>
    </section>
  );
}
