import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import AppRoot from './app/AppRoot';
import { themeController } from './ui/theme';
import './styles.css';

// Sync data-theme with the resolved preference and start OS tracking when in
// "system" mode (the pre-paint boot in index.html set the initial value).
themeController.init();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(
  <StrictMode>
    <AppRoot />
  </StrictMode>,
);
