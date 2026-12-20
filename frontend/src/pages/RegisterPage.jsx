import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { Alert } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const sports = ['Football','Cricket','Badminton'];
export default function RegisterPage() {
  const { register, user } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', password:'', area:'', preferredSports:[] }); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
  if(user) return <Navigate to="/matches" replace/>;
  const update=(key)=>(e)=>setForm({...form,[key]:e.target.value});
  const toggle=(sport)=>setForm({...form,preferredSports:form.preferredSports.includes(sport)?form.preferredSports.filter((x)=>x!==sport):[...form.preferredSports,sport]});
  async function submit(e){e.preventDefault();setError('');if(form.password.length<8){setError('Use at least 8 characters for your password.');return}setBusy(true);try{await register(form);navigate('/matches')}catch(err){setError(err.message)}finally{setBusy(false)}}
  return <main className="auth-wrap"><form className="auth-card" onSubmit={submit}><span className="eyebrow" style={{color:'#C90065'}}>Your people are here</span><h1 className="form-title" style={{marginTop:14}}>Join the<br/>club.</h1><p className="form-subtitle">One account. More games. Better group chats.</p><Alert>{error}</Alert><Field label="Full name" name="name" autoComplete="name" required maxLength="100" value={form.name} onChange={update('name')}/><Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update('email')}/><Field label="Password" name="password" type="password" autoComplete="new-password" minLength="8" required value={form.password} onChange={update('password')}/><Field label="Your area" name="area" placeholder="e.g. Andheri" maxLength="200" value={form.area} onChange={update('area')}/><div className="field" style={{marginTop:16}}><label>Sports you’re into</label><div className="chip-row">{sports.map((sport)=><button type="button" key={sport} className="chip" onClick={()=>toggle(sport)} style={{border:0,background:form.preferredSports.includes(sport)?'#C90065':'#dbfff5',color:form.preferredSports.includes(sport)?'white':'#171717',cursor:'pointer'}}>{sport}</button>)}</div></div><button className="btn btn-primary" disabled={busy}>{busy?'Setting you up…':'Create your account ↗'}</button><p className="auth-switch">Already with us? <Link to="/login">Log in</Link></p></form></main>;
}
