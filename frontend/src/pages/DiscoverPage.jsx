import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MatchCard from '../components/MatchCard.jsx';
import { Alert, EmptyState, Footer, LoadingGrid } from '../components/States.jsx';
import { api } from '../services/api.js';

export default function DiscoverPage() {
  const [searchParams] = useSearchParams();
  const [sport,setSport]=useState(searchParams.get('sport')||''); const [area,setArea]=useState(''); const [skillLevel,setSkill]=useState('');
  const [matches,setMatches]=useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState('');
  const query=useMemo(()=>new URLSearchParams({sortBy:'soonest',...(sport?{sport}:{}),...(area.trim()?{area:area.trim()}:{}),...(skillLevel?{skillLevel}:{})}).toString(),[sport,area,skillLevel]);
  useEffect(()=>{let active=true;setLoading(true);setError('');api(`/api/matches?${query}`).then((data)=>{if(active)setMatches(data.matches)}).catch((e)=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[query]);
  return <><main className="page"><div className="container"><div className="page-heading discover-heading"><span className="eyebrow" style={{color:'#65F0CE'}}>Your next game is out there</span><span className="heading-spark heading-spark-a" aria-hidden="true">✳</span><span className="heading-spark heading-spark-b" aria-hidden="true">✦</span><h1>READY TO PLAY?</h1><p>Find your next game before someone else takes the last slot.</p></div>
    <div className="filters"><select className="filter-select" aria-label="Filter by sport" value={sport} onChange={(e)=>setSport(e.target.value)}><option value="">All sports</option><option>Football</option><option>Cricket</option><option>Badminton</option></select><input className="input filter-area" aria-label="Filter by area" placeholder="Area or neighbourhood" value={area} onChange={(e)=>setArea(e.target.value)}/><select className="filter-select" aria-label="Filter by skill" value={skillLevel} onChange={(e)=>setSkill(e.target.value)}><option value="">Any skill level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select><span className="host-line">Sorted by soonest ↗</span></div>
    <Alert>{error}</Alert>{loading?<LoadingGrid/>:matches.length?<div className="match-grid">{matches.map((match)=><MatchCard key={match._id} match={match}/>)}</div>:<EmptyState title="No games on the board yet">Try another area or sport, or be the one who gets the game started.</EmptyState>}
    <div style={{marginTop:32,textAlign:'center'}}><Link className="btn btn-primary" to="/matches/new">Got a game to fill? Host it ↗</Link></div>
  </div></main><Footer/></>;
}
