import { useEffect } from 'react';
export default function AuthCallback() {
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get('token');
    if (token) localStorage.setItem('token', token);
    location.replace(token ? '/dashboard' : '/?error=auth_failed');
  }, []);
  return <p>Signing you in…</p>;
}
