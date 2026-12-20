import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);
  return <header className="nav"><div className="nav-inner">
    <Link to="/" className="brand" onClick={close}><span className="brand-mark">L</span>lastman</Link>
    <button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
    <nav className={`nav-links ${open ? 'open' : ''}`}>
      <NavLink to="/matches" onClick={close}>Discover matches</NavLink>
      {user && <NavLink to="/matches/new" onClick={close}>Host a match</NavLink>}
      {user && <NavLink to="/profile" onClick={close}>My profile</NavLink>}
    </nav>
    <div className="nav-actions">{user ? <><span className="host-line"><strong>{user.name.split(' ')[0]}</strong></span><button className="btn btn-dark btn-sm" onClick={() => { logout(); navigate('/'); }}>Log out</button></> : <><Link className="btn btn-outline btn-sm" to="/login">Log in</Link><Link className="btn btn-primary btn-sm" to="/register">Join the club</Link></>}</div>
  </div></header>;
}
