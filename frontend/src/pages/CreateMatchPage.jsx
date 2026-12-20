import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { Alert } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function CreateMatchPage() {
  const {token}=useAuth(); const navigate=useNavigate(); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const [form,setForm]=useState({sport:'Football',title:'',venueName:'',area:'',date:'',time:'',totalSlots:'10',pricePerPlayer:'0',skillLevel:'Beginner',description:''});
  const update=(key)=>(e)=>setForm({...form,[key]:e.target.value});
  async function submit(e){e.preventDefault();setError('');const startTime=new Date(`${form.date}T${form.time}`);if(Number.isNaN(startTime.valueOf())||startTime<=new Date()){setError('Choose a date and time in the future.');return}setBusy(true);try{const data=await api('/api/matches',{method:'POST',token,body:JSON.stringify({sport:form.sport,title:form.title,venueName:form.venueName,area:form.area,startTime:startTime.toISOString(),totalSlots:Number(form.totalSlots),pricePerPlayer:Number(form.pricePerPlayer),skillLevel:form.skillLevel,description:form.description})});navigate(`/matches/${data.match._id}`)}catch(err){setError(err.message)}finally{setBusy(false)}}
  const minDate=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
  return <main className="page create-page"><div className="container create-container"><span className="create-spark create-spark-a" aria-hidden="true">✳</span><span className="create-spark create-spark-b" aria-hidden="true">✦</span><form className="form-card" onSubmit={submit}><span className="eyebrow" style={{color:'#C90065'}}>Put it out there</span><h1 className="form-title create-title">HOST A<br/>MATCH.</h1><p className="form-subtitle">Set the scene. Your people will find the spot.</p><Alert>{error}</Alert><div className="form-grid">
    <Field className="field-full" label="Sport" name="sport"><select className="input" value={form.sport} onChange={update('sport')}><option>Football</option><option>Cricket</option><option>Badminton</option></select></Field>
    <Field className="field-full" label="Give your game a name" name="title" placeholder="e.g. Friday night under the lights" required maxLength="120" value={form.title} onChange={update('title')}/>
    <Field label="Venue" name="venueName" placeholder="Ground or court name" required maxLength="160" value={form.venueName} onChange={update('venueName')}/><Field label="Area" name="area" placeholder="Neighbourhood" required maxLength="120" value={form.area} onChange={update('area')}/>
    <Field label="Date" name="date" type="date" min={minDate.slice(0,10)} required value={form.date} onChange={update('date')}/><Field label="Start time" name="time" type="time" required value={form.time} onChange={update('time')}/>
    <Field label="Total player spots" name="totalSlots" type="number" min="2" max="100" required value={form.totalSlots} onChange={update('totalSlots')}/><Field label="Price per player (₹)" name="pricePerPlayer" type="number" min="0" step="0.01" required value={form.pricePerPlayer} onChange={update('pricePerPlayer')}/>
    <Field className="field-full" label="Skill level" name="skillLevel"><select className="input" value={form.skillLevel} onChange={update('skillLevel')}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field>
    <Field className="field-full" label="A little more about the game" name="description"><textarea className="input textarea" maxLength="2000" placeholder="What should people know? Bring boots, colours, good vibes…" value={form.description} onChange={update('description')}/></Field>
  </div><div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy?'Posting your game…':'Post the game ↗'}</button></div></form></div></main>;
}
