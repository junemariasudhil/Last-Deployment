import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { DragProvider } from './lib/drag.jsx';
import './styles.css';

function boot(data) {
  createRoot(document.getElementById('root')).render(
    <DragProvider>
      <App hot={data && data.v === 1 ? data : null} />
    </DragProvider>,
  );
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(boot);
else boot(hot && hot.data ? hot.data : null);
