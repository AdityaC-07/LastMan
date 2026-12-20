import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { Alert } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, user } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/matches" replace/>;
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  async function submit(event) { event.preventDefault(); setError(''); setBusy(true); try { await login(form); navigate('/matches'); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  return <main className="auth-wrap"><form className="auth-card" onSubmit={submit}><span className="eyebrow" style={{ color: '#C90065' }}>Back in the game</span><h1 className="form-title" style={{ marginTop: 14 }}>Welcome<br/>back.</h1><p className="form-subtitle">Log in to find your next game.</p><Alert>{error}</Alert><Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update('email')}/><Field label="Password" name="password" type="password" autoComplete="current-password" required value={form.password} onChange={update('password')}/><button className="btn btn-primary" disabled={busy}>{busy ? 'Getting you in…' : 'Log in ↗'}</button><p className="auth-switch">New to the club? <Link to="/register">Make an account</Link></p></form></main>;
}
