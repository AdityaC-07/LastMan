import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DiscoverPage from './pages/DiscoverPage.jsx';
import CreateMatchPage from './pages/CreateMatchPage.jsx';
import MatchDetailsPage from './pages/MatchDetailsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-center"><span className="spinner" />Checking your session</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return <><Navbar /><Routes>
    <Route path="/" element={<LandingPage />} /><Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} /><Route path="/matches" element={<DiscoverPage />} />
    <Route path="/matches/new" element={<Protected><CreateMatchPage /></Protected>} />
    <Route path="/matches/:id" element={<MatchDetailsPage />} /><Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></>;
}

export default function App() { return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>; }
