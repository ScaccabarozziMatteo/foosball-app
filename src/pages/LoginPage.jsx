import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'ACCESS DENIED');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="container"
      style={{
        paddingTop: '5rem',
        paddingBottom: '3rem',
        maxWidth: '420px',
      }}
    >
      <div className="pixel-box fade-in" style={{ padding: '2.5rem' }}>
        <div className="text-center" style={{ marginBottom: '2rem' }}>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: '48px',
            color: 'var(--green)',
            textShadow: '0 0 20px rgba(0,255,65,0.4)',
            letterSpacing: '4px',
          }}>
            ACCESS
          </div>
          <div style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: '8px',
            color: 'var(--text-dim)',
            letterSpacing: '3px',
            marginTop: '4px',
          }}>
            ADMIN TERMINAL
          </div>
          <div style={{
            width: '100%',
            height: '1px',
            background: 'var(--border)',
            margin: '1.5rem 0 0',
          }} />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{
              fontFamily: 'var(--font-pixel)',
              fontSize: '7px',
              color: 'var(--text-dim)',
              letterSpacing: '1px',
              display: 'block',
              marginBottom: '6px',
            }}>
              EMAIL
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@company.com"
              required
              autoComplete="username"
            />
          </div>

          <div>
            <label style={{
              fontFamily: 'var(--font-pixel)',
              fontSize: '7px',
              color: 'var(--text-dim)',
              letterSpacing: '1px',
              display: 'block',
              marginBottom: '6px',
            }}>
              PASSWORD
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div style={{
              fontFamily: 'var(--font-pixel)',
              fontSize: '8px',
              color: 'var(--red)',
              padding: '10px',
              border: '1px solid var(--red)',
              background: 'rgba(255,60,56,0.07)',
              letterSpacing: '1px',
            }}>
              ❌ {error}
            </div>
          )}

          <button
            type="submit"
            className="btn"
            disabled={loading}
            style={{ marginTop: '0.5rem', width: '100%' }}
          >
            {loading ? 'AUTHENTICATING...' : '> LOGIN'}
          </button>
        </form>

        <div style={{
          marginTop: '1.5rem',
          textAlign: 'center',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          color: 'var(--text-dim)',
        }}>
          Only authorized admins can edit results.
        </div>
      </div>
    </div>
  );
}
