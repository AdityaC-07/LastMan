import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext.jsx';
import { api, apiBaseUrl } from '../services/api.js';
import { formatDate } from '../components/MatchCard.jsx';
import { Alert, Footer } from '../components/States.jsx';

export default function MatchDetailsPage() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const refresh = useCallback(async () => {
    const data = await api(`/api/matches/${id}`);
    setMatch(data.match);
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(`/api/matches/${id}`).then((data) => { if (active) setMatch(data.match); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!token || !match) return undefined;
    const socket = io(apiBaseUrl || window.location.origin, { auth: { token } });
    socket.on('connect', () => socket.emit('match:join-room', { matchId: id }, (ack) => {
      if (!ack?.ok) setError(ack?.error || 'Could not subscribe to match updates');
    }));
    for (const event of ['participant:joined', 'participant:left', 'match:updated', 'match:cancelled']) {
      socket.on(event, (payload) => { if (payload?.match) setMatch(payload.match); });
    }
    socket.io.on('reconnect', () => refresh().catch((e) => setError(e.message)));
    return () => {
      if (socket.connected) socket.emit('match:leave-room', { matchId: id });
      socket.disconnect();
    };
  }, [id, match?._id, token, refresh]);

  async function act(kind) {
    if (kind === 'edit') { setEditTitle(match.title); setEditing(true); return; }
    setBusy(true); setError('');
    try {
      const data = kind === 'join'
        ? await api(`/api/matches/${id}/join`, { method: 'POST', token })
        : kind === 'leave'
          ? await api(`/api/matches/${id}/leave`, { method: 'POST', token })
          : kind === 'save'
            ? await api(`/api/matches/${id}`, { method: 'PATCH', token, body: JSON.stringify({ title: editTitle }) })
            : await api(`/api/matches/${id}`, { method: 'DELETE', token });
      setMatch(data.match);
      if (kind === 'save') setEditing(false);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function shareMatch() {
    const shareData = { title: match.title, text: `Join my ${match.sport} match: ${match.title}`, url: window.location.href };
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(shareData.url);
      setError('Match link copied to clipboard.');
    } catch (shareError) {
      if (shareError.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(shareData.url);
        setError('Match link copied to clipboard.');
      } catch {
        setError('Sharing is unavailable here. Copy the link from your browser address bar.');
      }
    }
  }

  if (loading) return <main className="page"><div className="container"><div className="skeleton" /></div></main>;
  if (!match) return <main className="page"><div className="container"><Alert>{error || 'Match not found'}</Alert><Link className="btn btn-dark" to="/matches">Back to games</Link></div></main>;

  const hostId = typeof match.hostId === 'object' ? match.hostId?._id : match.hostId;
  const host = hostId && user?.id === hostId;
  const isParticipant = match.participants.some((p) => String(typeof p === 'object' ? p._id : p) === String(user?.id));
  const available = match.totalSlots - match.participants.length;
  const hostName = typeof match.hostId === 'object' ? match.hostId.name : 'Host';

  return <><main className="page"><div className="container">
    <Link to="/matches" className="detail-back"><span aria-hidden="true">←</span> Back to match discovery</Link>
    <Alert>{error}</Alert>
    <div className="detail-layout" style={{ marginTop: 18 }}>
      <section className="detail-card">
        <div className="match-card-meta"><span className="sport-badge">{match.sport}</span><span className={`status-badge ${match.status === 'full' ? 'status-full' : match.status === 'cancelled' ? 'status-cancelled' : ''}`}>{match.status}</span></div>
        {editing ? <div className="field" style={{ marginTop: 22 }}><label htmlFor="edit-title">Match title</label><input id="edit-title" className="input" value={editTitle} maxLength="120" onChange={(e) => setEditTitle(e.target.value)} /><div className="form-actions"><button className="btn btn-outline" onClick={() => setEditing(false)}>Keep current</button><button className="btn btn-primary" disabled={busy || !editTitle.trim()} onClick={() => act('save')}>{busy ? 'Saving…' : 'Save title'}</button></div></div> : <h1>{match.title}</h1>}
        <p className="host-line">Hosted by <strong>{hostName}</strong></p>
        <div className="detail-info"><div className="detail-item"><small>When</small><strong>{formatDate(match.startTime)}</strong></div><div className="detail-item"><small>Where</small><strong>{match.venueName}, {match.area}</strong></div><div className="detail-item"><small>Skill</small><strong>{match.skillLevel}</strong></div><div className="detail-item"><small>Price</small><strong>{match.pricePerPlayer ? `₹${match.pricePerPlayer} per player` : 'Free'}</strong></div></div>
        <div className="slot-meter"><span className="slots">{Array.from({ length: Math.min(match.totalSlots, 16) }, (_, i) => <span key={i} className={`slot-dot ${i >= available ? 'filled' : ''}`} />)}</span><strong>{available} of {match.totalSlots} spots available</strong></div>
        {match.description && <><h2 className="section-label">The plan</h2><p style={{ color: '#625d60', lineHeight: 1.6 }}>{match.description}</p></>}
        <h2 className="section-label">The line-up · {match.participants.length}/{match.totalSlots}</h2>
        <div className="participant-list"><div className="participant"><span className="avatar host-avatar">{hostName.slice(0, 1).toUpperCase()}</span><div><strong>{hostName}</strong><div className="host-line">Host</div></div></div>{match.participants.map((person) => { const name = typeof person === 'object' ? person.name : 'Player'; return <div className="participant" key={typeof person === 'object' ? person._id : person}><span className="avatar">{name.slice(0, 1).toUpperCase()}</span><strong>{name}</strong></div>; })}{!match.participants.length && <span className="host-line">No players have joined yet. Be the first in.</span>}</div>
      </section>
      <aside className="detail-card detail-side"><span className="eyebrow" style={{ color: '#C90065' }}>Your spot awaits</span><div className="detail-price" style={{ marginTop: 12 }}>{match.pricePerPlayer ? `₹${match.pricePerPlayer}` : 'Free'} <small style={{ fontSize: '.9rem', fontWeight: 600, color: '#777' }}>per player</small></div><p className="host-line">{available > 0 ? `${available} spots still open` : 'This line-up is full'}</p>
        <div className="side-actions"><button className="btn btn-share" onClick={shareMatch}>Share match ↗</button>
          {user && !host && isParticipant && match.status !== 'cancelled' && <button className="btn btn-outline" disabled={busy} onClick={() => act('leave')}>Leave this game</button>}
          {user && !host && !isParticipant && match.status === 'open' && available > 0 && <button className="btn btn-primary" disabled={busy} onClick={() => act('join')}>{busy ? 'Joining…' : 'Join match ↗'}</button>}
          {!user && <Link className="btn btn-primary" to="/login">Log in to join ↗</Link>}
          {host && match.status !== 'cancelled' && <><button className="btn btn-dark" onClick={() => act('edit')}>Edit game</button><button className="btn btn-outline" disabled={busy} onClick={() => { if (window.confirm('Cancel this match?')) act('cancel'); }}>Cancel game</button></>}
          {match.status === 'cancelled' && <p className="alert">This game has been cancelled.</p>}
        </div>
      </aside>
    </div>
  </div></main><Footer /></>;
}
