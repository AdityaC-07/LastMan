import { useAuth } from '../context/AuthContext.jsx';
import { Footer } from '../components/States.jsx';

export default function ProfilePage() {
  const {user}=useAuth();
  return <><main className="page"><div className="container"><div className="page-heading"><span className="eyebrow" style={{color:'#C90065'}}>Your LastMan card</span><h1>YOUR PROFILE.</h1><p>The basics, all in one place.</p></div><section className="profile-head"><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><div><h1>{user.name}</h1><p>{user.email}</p></div></section><div className="profile-grid"><section className="profile-panel"><span className="eyebrow" style={{color:'#C90065'}}>Based around</span><h2>{user.area||'Add your area next time you update your profile'}</h2></section><section className="profile-panel"><span className="eyebrow" style={{color:'#C90065'}}>Sports you’re into</span><div className="chip-row" style={{marginTop:16}}>{user.preferredSports?.length?user.preferredSports.map((sport)=><span className="chip" key={sport}>{sport}</span>):<span className="host-line">No preferred sports added yet.</span>}</div></section></div><p className="host-line" style={{marginTop:22}}>Match history and profile editing aren’t available in the current API.</p></div></main><Footer/></>;
}
