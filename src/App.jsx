import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import ChildDashboard from './pages/ChildDashboard';
import ParentDashboard from './pages/ParentDashboard';
import 'katex/dist/katex.min.css';

function App() {
  useEffect(() => {
    if (!import.meta.env.PROD) return undefined;
    const currentBuildId = import.meta.env.VITE_APP_BUILD_ID;
    if (!currentBuildId) return undefined;

    let isChecking = false;
    const checkForUpdate = async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.buildId && data.buildId !== currentBuildId) {
          window.location.reload();
        }
      } catch {
        // Ignore transient network errors during update checks
      } finally {
        isChecking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };

    checkForUpdate();
    window.addEventListener('focus', checkForUpdate);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const intervalId = setInterval(checkForUpdate, 180000);

    return () => {
      window.removeEventListener('focus', checkForUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, []);

  return (
    <Router>
      <div className="app-container">
        {/* Simple Top Nav */}
        <nav style={{ padding: '1rem', background: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--card-border)' }}>
          <div className="container flex justify-between items-center">
            <h1 style={{ fontSize: '1.5rem', margin: 0, color: 'var(--primary-color)' }}>
              Math<span style={{ color: 'var(--secondary-color)' }}>Power</span>
            </h1>
            <div className="flex gap-4">
              <Link to="/" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>Utama</Link>
              <Link to="/child" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>Main & Belajar!</Link>
              <Link to="/parent" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>Ibu Bapa</Link>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="container mt-8 animate-fade-in">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/child/*" element={<ChildDashboard />} />
            <Route path="/parent/*" element={<ParentDashboard />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
