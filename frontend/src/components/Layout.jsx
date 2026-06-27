import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, Repeat, Tags, Target, PiggyBank,
  Sun, Moon, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import api from '../api/client.js';
import Logo from './Logo.jsx';

const NAV = [
  { to: '/', label: 'Дашборд', Icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Операции', Icon: ArrowLeftRight },
  { to: '/recurring', label: 'Регулярные', Icon: Repeat },
  { to: '/categories', label: 'Категории', Icon: Tags },
  { to: '/budgets', label: 'Бюджеты', Icon: Target },
  { to: '/goals', label: 'Цели', Icon: PiggyBank },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    api.post('/recurring/process').catch(() => {});
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          className="hamburger"
          onClick={() => setMenuOpen(true)}
          aria-label="Открыть меню"
        >
          <Menu size={22} />
        </button>
        <div className="brand">
          <Logo size={26} />
          <span className="brand-name">ФинТрекер</span>
        </div>
      </header>

      <aside className={'sidebar' + (menuOpen ? ' open' : '')}>
        <div className="brand">
          <Logo size={28} />
          <span className="brand-name">ФинТрекер</span>
          <button
            className="drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Закрыть меню"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            >
              <span className="nav-icon"><item.Icon size={18} /></span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          >
            <span className="nav-icon">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</span>
            <span className="theme-toggle-label">
              {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            </span>
          </button>
          <div className="user-card">
            <div className="user-avatar">{(user?.name || '?').charAt(0).toUpperCase()}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-block btn-icon" onClick={logout}>
            <LogOut size={16} /> Выйти
          </button>
        </div>
      </aside>

      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
