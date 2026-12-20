import { Link } from 'react-router-dom';

export function formatDate(value) { return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value)); }
export default function MatchCard({ match }) {
  const available = Math.max(0, match.totalSlots - match.participants.length);
  const hostName = typeof match.hostId === 'object' ? match.hostId?.name : 'LastMan player';
  return <article className="match-card"><div className="match-card-top"/><div className="match-card-body">
    <div className="match-card-meta"><span className="sport-badge">{match.sport}</span><span className={`status-badge ${match.status === 'full' ? 'status-full' : match.status === 'cancelled' ? 'status-cancelled' : ''}`}>{match.status}</span></div>
    <h3>{match.title}</h3><div className="match-info"><span>⌖ {match.venueName} · {match.area}</span><span>◷ {formatDate(match.startTime)}</span><span>✳ {match.skillLevel}</span></div>
    <div className="match-card-bottom"><span className="host-line">Hosted by <strong>{hostName}</strong></span><span className="price">{match.pricePerPlayer ? `₹${match.pricePerPlayer}` : 'Free'} <small>/ player</small></span></div>
    <div style={{ display: 'flex', alignItems: 'center', marginTop: 14 }}><div className="slots">{Array.from({ length: Math.min(match.totalSlots, 12) }, (_, i) => <span key={i} className={`slot-dot ${i >= available ? 'filled' : ''}`} />)}</div><span className="slot-label">{available} {available === 1 ? 'slot' : 'slots'} left</span><Link className="btn btn-dark btn-sm" style={{ marginLeft: 'auto' }} to={`/matches/${match._id}`}>Game details ↗</Link></div>
  </div></article>;
}
