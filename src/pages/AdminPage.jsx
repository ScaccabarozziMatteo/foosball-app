import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  getPlayers, createPlayer, deletePlayer,
  getRounds, createRound, updateRound, deleteRound,
  getMatchesByRound, createMatch, updateMatch, deleteMatch,
} from '../lib/db';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user]);

  const [tab, setTab] = useState('rounds');

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>ADMIN PANEL</h1>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-dim)' }}>
          {user?.email}
        </div>
      </div>

      <div className="tabs">
        {['rounds', 'players'].map(t => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === 'rounds' && <RoundsAdmin />}
      {tab === 'players' && <PlayersAdmin />}
    </div>
  );
}

// ─── PLAYERS ADMIN ──────────────────────────────────────────────────────────
function PlayersAdmin() {
  const [players, setPlayers] = useState([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try { setPlayers(await getPlayers()); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await createPlayer(newName.trim());
      setNewName('');
      await load();
    } finally { setSaving(false); }
  }

  async function handleDelete(id, name) {
    if (!confirm(`DELETE PLAYER "${name}"?\nThis won't remove their match history.`)) return;
    await deletePlayer(id);
    await load();
  }

  return (
    <div className="fade-in">
      <div className="pixel-box" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.25rem' }}>ADD PLAYER</h2>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="PLAYER NAME"
            style={{ flex: 1, minWidth: '180px' }}
            required
          />
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'ADDING...' : '+ ADD'}
          </button>
        </form>
      </div>

      <div className="pixel-box" style={{ padding: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.25rem' }}>PLAYERS ({players.length})</h2>
        {loading ? (
          <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
        ) : players.length === 0 ? (
          <div className="text-dim text-mono" style={{ padding: '1rem 0' }}>NO PLAYERS YET</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {players.map(p => (
              <div key={p.$id} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                border: '1px solid var(--border)',
                background: 'var(--bg-card2)',
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{p.name}</span>
                <button
                  className="btn btn-sm btn-red"
                  onClick={() => handleDelete(p.$id, p.name)}
                >
                  DELETE
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ROUNDS ADMIN ────────────────────────────────────────────────────────────
function RoundsAdmin() {
  const [rounds, setRounds] = useState([]);
  const [players, setPlayers] = useState([]);
  const [newRoundName, setNewRoundName] = useState('');
  const [selectedRound, setSelectedRound] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchLoading, setMatchLoading] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [editMatch, setEditMatch] = useState(null);

  async function loadRounds() {
    const [r, p] = await Promise.all([getRounds(), getPlayers()]);
    setRounds(r);
    setPlayers(p);
    setLoading(false);
  }

  async function loadMatches(round) {
    if (!round) return;
    setMatchLoading(true);
    try { setMatches(await getMatchesByRound(round.$id)); }
    finally { setMatchLoading(false); }
  }

  useEffect(() => { loadRounds(); }, []);
  useEffect(() => { loadMatches(selectedRound); }, [selectedRound]);

  async function handleAddRound(e) {
    e.preventDefault();
    if (!newRoundName.trim()) return;
    const r = await createRound(newRoundName.trim());
    setNewRoundName('');
    await loadRounds();
    setSelectedRound(r);
  }

  async function handleToggleRoundStatus(round) {
    const next = round.status === 'ongoing' ? 'completed' : 'ongoing';
    await updateRound(round.$id, { status: next });
    await loadRounds();
    if (selectedRound?.$id === round.$id) {
      setSelectedRound({ ...round, status: next });
    }
  }

  async function handleDeleteRound(round) {
    if (!confirm(`DELETE ROUND "${round.name}"?\nAll matches in this round will be deleted.`)) return;
    await deleteRound(round.$id);
    if (selectedRound?.$id === round.$id) setSelectedRound(null);
    await loadRounds();
  }

  async function handleDeleteMatch(id) {
    if (!confirm('DELETE this match?')) return;
    await deleteMatch(id);
    await loadMatches(selectedRound);
  }

  function playerName(id) {
    if (!id) return null;
    return players.find(p => p.$id === id)?.name || 'Unknown';
  }

  return (
    <div className="fade-in">
      {/* Add Round */}
      <div className="pixel-box" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.25rem' }}>NEW ROUND</h2>
        <form onSubmit={handleAddRound} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={newRoundName}
            onChange={e => setNewRoundName(e.target.value)}
            placeholder="ROUND 1 / QUARTER FINALS / ..."
            style={{ flex: 1, minWidth: '200px' }}
            required
          />
          <button type="submit" className="btn">+ CREATE</button>
        </form>
      </div>

      {loading ? (
        <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
      ) : (
        <div className="grid-2" style={{ gap: '1.25rem' }}>
          {/* Left: Round list */}
          <div className="pixel-box" style={{ padding: '1.5rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>ROUNDS</h2>
            {rounds.length === 0 ? (
              <div className="text-dim text-mono" style={{ fontSize: '13px' }}>NO ROUNDS YET</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {rounds.map(r => (
                  <div key={r.$id} style={{
                    padding: '10px 12px',
                    border: `1px solid ${selectedRound?.$id === r.$id ? 'var(--green)' : 'var(--border)'}`,
                    background: selectedRound?.$id === r.$id ? 'rgba(0,255,65,0.05)' : 'var(--bg-card2)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                    onClick={() => setSelectedRound(r)}
                  >
                    <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '14px' }}>{r.name}</span>
                    <span className={`badge ${r.status === 'completed' ? 'badge-green' : 'badge-amber'}`}>
                      {r.status === 'completed' ? 'DONE' : 'LIVE'}
                    </span>
                    <button
                      className="btn btn-sm"
                      style={{ fontSize: '6px', padding: '4px 8px' }}
                      onClick={e => { e.stopPropagation(); handleToggleRoundStatus(r); }}
                    >
                      {r.status === 'ongoing' ? '✓ CLOSE' : '↺ REOPEN'}
                    </button>
                    <button
                      className="btn btn-sm btn-red"
                      style={{ fontSize: '6px', padding: '4px 8px' }}
                      onClick={e => { e.stopPropagation(); handleDeleteRound(r); }}
                    >
                      DEL
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Matches */}
          <div className="pixel-box" style={{ padding: '1.5rem' }}>
            {!selectedRound ? (
              <div className="text-dim text-mono" style={{ textAlign: 'center', padding: '2rem 0' }}>
                ← SELECT A ROUND
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h2>{selectedRound.name}</h2>
                  <button
                    className="btn btn-sm btn-amber"
                    onClick={() => { setEditMatch(null); setShowMatchModal(true); }}
                  >
                    + MATCH
                  </button>
                </div>

                {matchLoading ? (
                  <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
                ) : matches.length === 0 ? (
                  <div className="text-dim text-mono" style={{ textAlign: 'center', padding: '1.5rem 0', fontSize: '13px' }}>
                    NO MATCHES YET
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {matches.map(m => (
                      <AdminMatchRow
                        key={m.$id}
                        match={m}
                        playerName={playerName}
                        onEdit={() => { setEditMatch(m); setShowMatchModal(true); }}
                        onDelete={() => handleDeleteMatch(m.$id)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {showMatchModal && (
        <MatchModal
          match={editMatch}
          players={players}
          roundId={selectedRound?.$id}
          onClose={() => setShowMatchModal(false)}
          onSaved={() => {
            setShowMatchModal(false);
            loadMatches(selectedRound);
          }}
        />
      )}
    </div>
  );
}

function AdminMatchRow({ match, playerName, onEdit, onDelete }) {
  const t1 = [match.team1_player1, match.team1_player2].filter(Boolean).map(playerName).join(' & ') || '?';
  const t2 = [match.team2_player1, match.team2_player2].filter(Boolean).map(playerName).join(' & ') || '?';
  const isCompleted = match.status === 'completed';
  const score = isCompleted ? `${match.score1} : ${match.score2}` : '? : ?';

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 10px',
      border: `1px solid ${isCompleted ? 'rgba(0,255,65,0.2)' : 'rgba(255,184,0,0.2)'}`,
      background: 'var(--bg-card2)',
      flexWrap: 'wrap',
    }}>
      <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '12px', minWidth: '120px' }}>
        {t1}
      </span>
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: '20px',
        color: isCompleted ? 'var(--amber)' : 'var(--text-dim)',
        minWidth: '60px',
        textAlign: 'center',
      }}>
        {score}
      </span>
      <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '12px', textAlign: 'right', minWidth: '120px' }}>
        {t2}
      </span>
      <div style={{ display: 'flex', gap: '4px' }}>
        <button className="btn btn-sm btn-amber" style={{ fontSize: '6px', padding: '4px 8px' }} onClick={onEdit}>EDIT</button>
        <button className="btn btn-sm btn-red" style={{ fontSize: '6px', padding: '4px 8px' }} onClick={onDelete}>DEL</button>
      </div>
    </div>
  );
}

// ─── MATCH MODAL ─────────────────────────────────────────────────────────────
function MatchModal({ match, players, roundId, onClose, onSaved }) {
  const [t1p1, setT1p1] = useState(match?.team1_player1 || '');
  const [t1p2, setT1p2] = useState(match?.team1_player2 || '');
  const [t2p1, setT2p1] = useState(match?.team2_player1 || '');
  const [t2p2, setT2p2] = useState(match?.team2_player2 || '');
  const [score1, setScore1] = useState(match?.score1 ?? '');
  const [score2, setScore2] = useState(match?.score2 ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e) {
    e.preventDefault();
    if (!t1p1 || !t2p1) { setError('EACH TEAM NEEDS AT LEAST 1 PLAYER'); return; }
    if (t1p1 === t2p1 || t1p1 === t2p2 || t1p2 === t2p1 || (t1p2 && t1p2 === t2p2)) {
      setError('SAME PLAYER CANNOT BE IN BOTH TEAMS'); return;
    }

    setSaving(true);
    setError('');
    try {
      const hasScore = score1 !== '' && score2 !== '';
      const payload = {
        team1_player1: t1p1 || null,
        team1_player2: t1p2 || null,
        team2_player1: t2p1 || null,
        team2_player2: t2p2 || null,
        score1: hasScore ? parseInt(score1) : null,
        score2: hasScore ? parseInt(score2) : null,
        status: hasScore ? 'completed' : 'pending',
      };

      if (match) {
        await updateMatch(match.$id, payload);
      } else {
        await createMatch({
          roundId,
          team1Players: [t1p1, t1p2].filter(Boolean),
          team2Players: [t2p1, t2p2].filter(Boolean),
          score1: hasScore ? parseInt(score1) : null,
          score2: hasScore ? parseInt(score2) : null,
        });
      }
      onSaved();
    } catch (err) {
      setError(err.message || 'SAVE FAILED');
    } finally {
      setSaving(false);
    }
  }

  const playerOptions = players.map(p => (
    <option key={p.$id} value={p.$id}>{p.name}</option>
  ));

  const sLabel = { fontFamily: 'var(--font-pixel)', fontSize: '7px', color: 'var(--text-dim)', letterSpacing: '1px', display: 'block', marginBottom: '5px' };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <button className="modal-close" onClick={onClose}>✕ CLOSE</button>
        <h2 style={{ marginBottom: '1.5rem' }}>{match ? 'EDIT MATCH' : 'ADD MATCH'}</h2>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Teams */}
          <div className="grid-2" style={{ gap: '1rem' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '8px', color: 'var(--green)', letterSpacing: '1px', marginBottom: '10px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                TEAM 1
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  <label style={sLabel}>PLAYER 1 *</label>
                  <select value={t1p1} onChange={e => setT1p1(e.target.value)} required>
                    <option value="">— SELECT —</option>
                    {playerOptions}
                  </select>
                </div>
                <div>
                  <label style={sLabel}>PLAYER 2 (opt)</label>
                  <select value={t1p2} onChange={e => setT1p2(e.target.value)}>
                    <option value="">— NONE —</option>
                    {playerOptions}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '8px', color: 'var(--amber)', letterSpacing: '1px', marginBottom: '10px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                TEAM 2
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  <label style={sLabel}>PLAYER 1 *</label>
                  <select value={t2p1} onChange={e => setT2p1(e.target.value)} required>
                    <option value="">— SELECT —</option>
                    {playerOptions}
                  </select>
                </div>
                <div>
                  <label style={sLabel}>PLAYER 2 (opt)</label>
                  <select value={t2p2} onChange={e => setT2p2(e.target.value)}>
                    <option value="">— NONE —</option>
                    {playerOptions}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Score */}
          <div>
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '8px', color: 'var(--text-dim)', letterSpacing: '1px', marginBottom: '10px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
              SCORE (optional — leave blank for pending)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input
                type="number"
                min="0"
                max="99"
                value={score1}
                onChange={e => setScore1(e.target.value)}
                placeholder="0"
                style={{ width: '80px', textAlign: 'center', fontSize: '24px', fontFamily: 'var(--font-display)' }}
              />
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--text-dim)' }}>:</span>
              <input
                type="number"
                min="0"
                max="99"
                value={score2}
                onChange={e => setScore2(e.target.value)}
                placeholder="0"
                style={{ width: '80px', textAlign: 'center', fontSize: '24px', fontFamily: 'var(--font-display)' }}
              />
            </div>
          </div>

          {error && (
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '7px', color: 'var(--red)', padding: '8px', border: '1px solid var(--red)', background: 'rgba(255,60,56,0.07)', letterSpacing: '1px' }}>
              ❌ {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-sm" onClick={onClose}>CANCEL</button>
            <button type="submit" className="btn btn-sm btn-amber" disabled={saving}>
              {saving ? 'SAVING...' : match ? 'SAVE CHANGES' : 'ADD MATCH'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
