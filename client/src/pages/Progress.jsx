import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import Layout from '../components/Layout';
export default function Progress() {
  const [rows, load] = useState(null),
    [error, fail] = useState(false);
  useEffect(() => {
    api
      .get('/resume')
      .then(({ data }) => load(data))
      .catch(() => fail(true));
  }, []);
  return (
    <Layout>
      <small>RESUME HISTORY</small>
      <h1>Your last ten analyses</h1>
      <section className="panel">
        {error
          ? 'Could not load history.'
          : !rows
            ? 'Loading…'
            : rows.length === 0
              ? 'No resumes yet.'
              : rows.map((row) => (
                  <Link
                    className="row"
                    key={row._id}
                    to={'/jobs?resume=' + row._id}
                  >
                    {new Date(row.createdAt).toLocaleString()} ·{' '}
                    {row.parsedSkills.length} skills ·{' '}
                    {row.parsedSkills.slice(0, 4).join(', ')} →
                  </Link>
                ))}
        <Link className="ghost" to="/dashboard">
          Analyze a resume
        </Link>
      </section>
    </Layout>
  );
}
