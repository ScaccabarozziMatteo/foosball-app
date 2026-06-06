import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="main-nav">
      <div className="nav-inner">
        <NavLink to="/" className="nav-logo glitch">
          ⚽ FOOSTRACKER
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''} end>
            STANDINGS
          </NavLink>
          <NavLink to="/rounds" className={({ isActive }) => isActive ? 'active' : ''}>
            ROUNDS
          </NavLink>
          {user ? (
            <>
              <NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''} className="always-show">
                ADMIN
              </NavLink>
              <button
                className="btn btn-sm btn-red always-show"
                onClick={logout}
                style={{ marginLeft: '0.5rem' }}
              >
                LOGOUT
              </button>
            </>
          ) : (
            <NavLink to="/login" className="always-show" style={{ marginLeft: '0.5rem' }}>
              <button className="btn btn-sm btn-amber">LOGIN</button>
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}
