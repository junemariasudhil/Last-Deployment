import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { HostScreen } from './components/Leaderboard.jsx';
import { DragProvider } from './lib/drag.jsx';
import './styles.css';

// "#host" opens the stall leaderboard screen; anything else is the game.
function Root({ hot }) {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (hash === '#host') return <HostScreen />;
  return (
    <DragProvider>
      <App hot={hot} />
    </DragProvider>
  );
}

function boot(data) {
  createRoot(document.getElementById('root')).render(<Root hot={data && data.v === 1 ? data : null} />);
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(boot);
else boot(hot && hot.data ? hot.data : null);
