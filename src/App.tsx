import { useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppStore } from './store';
import UnlockScreen from './components/UnlockScreen';
import MainApp from './components/MainApp';
import './index.css';

function App() {
  const { theme, isLocked, unlock } = useAppStore();

  useEffect(() => {
    // Apply theme
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  return (
    <div className="h-screen w-screen overflow-hidden">
      {isLocked ? <UnlockScreen onUnlock={unlock} /> : <MainApp />}
    </div>
  );
}

export default App;
