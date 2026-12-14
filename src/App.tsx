import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { MyBriefsPage } from './pages/MyBriefsPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { getSavedTheme, setSavedTheme } from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getSavedTheme());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setSavedTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/create"
              element={<WorkspacePage theme={theme} onToggleTheme={toggleTheme} />}
            />
            <Route path="/briefs" element={<MyBriefsPage />} />
            <Route
              path="/briefs/:id"
              element={<WorkspacePage theme={theme} onToggleTheme={toggleTheme} />}
            />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer theme={theme} onToggleTheme={toggleTheme} />
      </div>
    </BrowserRouter>
  );
}
