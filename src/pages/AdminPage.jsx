import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  getPlayers, createPlayer, deletePlayer,
  getTournaments, createTournament, updateTournament, deleteTournament,
  getBracketMatches, createBracketMatch, updateBracketMatch, deleteBracketMatch,
  organiseBracket, matchWinner, roundLabel, totalRounds,
} from '../lib/db';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { if (!user) navigate('/login'); }, [user]);

  const [tab, setTab] = useState('tournaments');

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>ADMIN PANEL</h1>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-dim)' }}>
          {user?.email}
        </div>
      </div>

      <div className="tabs">
        {['tournaments', 'players'].map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === 'tournaments' && <TournamentsAdmin />}
      {tab === 'players'     && <PlayersAdmin />}
    </div>
  );
}

// ─── PLAYERS ─────────────────────────────────────────────────────────────────
function PlayersAdmin() {
  const [players, setPlayers] = useState([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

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
    try { await createPlayer(newName.trim()); setNewName(''); await load(); }
    finally { setSaving(false); }
  }

  async function handleDelete(id, name) {
    if (!confirm(`DELETE PLAYER "${name}"?`)) return;
    await deletePlayer(id); await load();
  }

  return (
    <div className="fade-in">
      <div className="pixel-box" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.25rem' }}>ADD PLAYER</h2>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input type="text" value={newName} onChange={e => setNewName(e.target.value)}
            placeholder="PLAYER NAME" style={{ flex: 1, minWidth: '180px' }} required />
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
              <div key={p.$id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid var(--border)', background: 'var(--bg-card2)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{p.name}</span>
                <button className="btn btn-sm btn-red" onClick={() => handleDelete(p.$id, p.name)}>DELETE</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── TOURNAMENTS ──────────────────────────────────────────────────────────────
function TournamentsAdmin() {
  const [tournaments, setTournaments] = useState([]);
  const [players, setPlayers]         = useState([]);
  const [selected, setSelected]       = useState(null);
  const [matches, setMatches]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [matchLoading, setMatchLoading] = useState(false);
  const [newName, setNewName]         = useState('');
  const [newCount, setNewCount]       = useState(8);
  const [editMatch, setEditMatch]     = useState(null);
  const [showModal, setShowModal]     = useState(false);

  async function loadAll() {
    const [t, p] = await Promise.all([getTournaments(), getPlayers()]);
    setTournaments(t); setPlayers(p); setLoading(false);
  }
  async function loadMatches(t) {
    if (!t) return;
    setMatchLoading(true);
    try { setMatches(await getBracketMatches(t.$id)); }
    finally { setMatchLoading(false); }
  }

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { loadMatches(selected); }, [selected]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    const t = await createTournament(newName.trim(), parseInt(newCount));
    setNewName(''); await loadAll(); setSelected(t);

    // auto-create all bracket match slots
    const numRounds = totalRounds(parseInt(newCount));
    for (let r = numRounds; r >= 1; r--) {
      const matchesInRound = Math.pow(2, r - 1);
      for (let idx = 0; idx < matchesInRound; idx++) {
        await createBracketMatch({ tournamentId: t.$id, roundNumber: r, matchIndex: idx });
      }
    }
    await loadMatches(t);
  }

  async function handleToggleStatus(t) {
    const next = t.status === 'ongoing' ? 'completed' : 'ongoing';
    await updateTournament(t.$id, { status: next });
    await loadAll();
    if (selected?.$id === t.$id) setSelected({ ...t, status: next });
  }

  async function handleDelete(t) {
    if (!confirm(`DELETE TOURNAMENT "${t.name}"?`)) return;
    await deleteTournament(t.$id);
    if (selected?.$id === t.$id) { setSelected(null); setMatches([]); }
    await loadAll();
  }

  function playerName(id) {
    if (!id) return null;
    return players.find(p => p.$id === id)?.name || '???';
  }

  // bracket structure
  const teamCount  = selected?.team_count || 8;
  const numRounds  = totalRounds(teamCount);
  const bracket    = organiseBracket(matches, teamCount);
  const roundNums  = [];
  for (let r = numRounds; r >= 1; r--) roundNums.push(r);

  return (
    <div className="fade-in">
      {/* Create tournament */}
      <div className="pixel-box" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.25rem' }}>NEW TOURNAMENT</h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 2, minWidth: '180px' }}>
            <label style={labelStyle}>NAME</label>
            <input type="text" value={newName} onChange={e => setNewName(e.target.value)}
              placeholder="SPRING CUP 2025" required />
          </div>
          <div style={{ minWidth: '130px' }}>
            <label style={labelStyle}>TEAMS (power of 2)</label>
            <select value={newCount} onChange={e => setNewCount(e.target.value)}>
              <option value={4}>4 teams</option>
              <option value={8}>8 teams</option>
              <option value={16}>16 teams</option>
            </select>
          </div>
          <button type="submit" className="btn">+ CREATE</button>
        </form>
      </div>

      {loading ? (
        <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
      ) : (
        <div className="grid-2" style={{ gap: '1.25rem', alignItems: 'start' }}>
          {/* Left: tournament list */}
          <div className="pixel-box" style={{ padding: '1.5rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>TOURNAMENTS</h2>
            {tournaments.length === 0 ? (
              <div className="text-dim text-mono" style={{ fontSize: '13px' }}>NONE YET</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {tournaments.map(t => (
                  <div key={t.$id} style={{
                    padding: '10px 12px',
                    border: `1px solid ${selected?.$id === t.$id ? 'var(--green)' : 'var(--border)'}`,
                    background: selected?.$id === t.$id ? 'rgba(0,255,65,0.05)' : 'var(--bg-card2)',
                    cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap',
                  }} onClick={() => setSelected(t)}>
                    <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '13px' }}>{t.name}</span>
                    <span style={{ fontFamily: 'var(--font-pixel)', fontSize: '6px', color: 'var(--text-dim)' }}>
                      {t.team_count}T
                    </span>
                    <span className={`badge ${t.status === 'completed' ? 'badge-green' : 'badge-amber'}`}>
                      {t.status === 'completed' ? 'DONE' : 'LIVE'}
                    </span>
                    <button className="btn btn-sm" style={{ fontSize: '6px', padding: '4px 8px' }}
                      onClick={e => { e.stopPropagation(); handleToggleStatus(t); }}>
                      {t.status === 'ongoing' ? '✓ CLOSE' : '↺ OPEN'}
                    </button>
                    <button className="btn btn-sm btn-red" style={{ fontSize: '6px', padding: '4px 8px' }}
                      onClick={e => { e.stopPropagation(); handleDelete(t); }}>
                      DEL
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: bracket match editor */}
          <div className="pixel-box" style={{ padding: '1.5rem' }}>
            {!selected ? (
              <div className="text-dim text-mono" style={{ textAlign: 'center', padding: '2rem 0' }}>← SELECT A TOURNAMENT</div>
            ) : matchLoading ? (
              <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
            ) : (
              <>
                <h2 style={{ marginBottom: '1rem' }}>{selected.name}</h2>
                <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '7px', color: 'var(--text-dim)', letterSpacing: '1px', marginBottom: '1rem' }}>
                  CLICK A MATCH TO SET TEAMS & SCORE
                </div>
                {roundNums.map(r => (
                  <div key={r} style={{ marginBottom: '1rem' }}>
                    <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '7px', color: r === 1 ? 'var(--amber)' : 'var(--text-dim)', letterSpacing: '1px', marginBottom: '6px', borderBottom: '1px solid var(--border)', paddingBottom: '4px' }}>
                      {roundLabel(r, numRounds)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {(bracket[r] || []).map((m, idx) => (
                        <AdminMatchSlot
                          key={`${r}-${idx}`}
                          match={m}
                          playerName={playerName}
                          onEdit={() => { setEditMatch(m); setShowModal(true); }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {showModal && editMatch && (
        <MatchModal
          match={editMatch}
          players={players}
          onClose={() => setShowModal(false)}
          onSaved={async (updated) => {
            setShowModal(false);
            // Auto-advance winner to next round slot
            if (updated.status === 'completed') {
              const winner = matchWinner(updated);
              if (winner) {
                const parentRound = updated.round_number - 1;
                if (parentRound >= 1) {
                  const parentIdx = Math.floor(updated.match_index / 2);
                  const isTeam1   = updated.match_index % 2 === 0;
                  const parentMatch = bracket[parentRound]?.[parentIdx];
                  if (parentMatch) {
                    const patch = isTeam1
                      ? { team1_player1: winner.p1, team1_player2: winner.p2 || null }
                      : { team2_player1: winner.p1, team2_player2: winner.p2 || null };
                    await updateBracketMatch(parentMatch.$id, patch);
                  }
                }
              }
            }
            await loadMatches(selected);
          }}
        />
      )}
    </div>
  );
}

function AdminMatchSlot({ match, playerName, onEdit }) {
  const isCompleted = match?.status === 'completed';
  const winner = isCompleted ? matchWinner(match) : null;

  function teamLabel(p1, p2) {
    if (!p1) return 'TBD';
    return [playerName(p1), p2 ? playerName(p2) : null].filter(Boolean).join(' & ');
  }

  const t1 = teamLabel(match?.team1_player1, match?.team1_player2);
  const t2 = teamLabel(match?.team2_player1, match?.team2_player2);
  const scoreStr = isCompleted ? `${match.score1} : ${match.score2}` : 'vs';
  const t1Won = winner?.p1 === match?.team1_player1;
  const t2Won = winner?.p1 === match?.team2_player1;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '6px',
      padding: '6px 8px',
      border: `1px solid ${isCompleted ? 'rgba(0,255,65,0.25)' : 'rgba(255,184,0,0.15)'}`,
      background: 'var(--bg-card2)',
      cursor: 'pointer',
      flexWrap: 'wrap',
    }} onClick={onEdit}>
      <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', color: t1Won ? '#00ff41' : t2Won ? '#6b9e6b' : '#d4f5d4', minWidth: '80px' }}>{t1}</span>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: isCompleted ? '#ffb800' : '#6b9e6b', minWidth: '40px', textAlign: 'center' }}>{scoreStr}</span>
      <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', textAlign: 'right', color: t2Won ? '#00ff41' : t1Won ? '#6b9e6b' : '#d4f5d4', minWidth: '80px' }}>{t2}</span>
      <span style={{ fontFamily: 'var(--font-pixel)', fontSize: '6px', color: 'var(--amber)', opacity: 0.7 }}>EDIT</span>
    </div>
  );
}

// ─── MATCH MODAL ─────────────────────────────────────────────────────────────
function MatchModal({ match, players, onClose, onSaved }) {
  const [t1p1, setT1p1] = useState(match?.team1_player1 || '');
  const [t1p2, setT1p2] = useState(match?.team1_player2 || '');
  const [t2p1, setT2p1] = useState(match?.team2_player1 || '');
  const [t2p2, setT2p2] = useState(match?.team2_player2 || '');
  const [score1, setScore1] = useState(match?.score1 ?? '');
  const [score2, setScore2] = useState(match?.score2 ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  async function handleSave(e) {
    e.preventDefault();
    if (!t1p1 || !t2p1) { setError('EACH TEAM NEEDS AT LEAST 1 PLAYER'); return; }
    const allPlayers = [t1p1, t1p2, t2p1, t2p2].filter(Boolean);
    if (new Set(allPlayers).size !== allPlayers.length) { setError('SAME PLAYER IN BOTH TEAMS'); return; }
    if (score1 !== '' && score2 !== '' && parseInt(score1) === parseInt(score2)) {
      setError('DRAWS NOT ALLOWED IN ELIMINATION'); return;
    }
    setSaving(true); setError('');
    try {
      const hasScore = score1 !== '' && score2 !== '';
      const payload  = {
        team1_player1: t1p1 || null, team1_player2: t1p2 || null,
        team2_player1: t2p1 || null, team2_player2: t2p2 || null,
        score1: hasScore ? parseInt(score1) : null,
        score2: hasScore ? parseInt(score2) : null,
        status: hasScore ? 'completed' : 'pending',
      };
      await updateBracketMatch(match.$id, payload);
      onSaved({ ...match, ...payload });
    } catch (err) {
      setError(err.message || 'SAVE FAILED');
    } finally { setSaving(false); }
  }

  const opts = players.map(p => <option key={p.$id} value={p.$id}>{p.name}</option>);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <button className="modal-close" onClick={onClose}>✕ CLOSE</button>
        <h2 style={{ marginBottom: '1.5rem' }}>EDIT MATCH</h2>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="grid-2" style={{ gap: '1rem' }}>
            <div>
              <div style={teamHeaderStyle('#00ff41')}>TEAM 1</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>PLAYER 1 *</label>
                  <select value={t1p1} onChange={e => setT1p1(e.target.value)} required>
                    <option value="">— SELECT —</option>{opts}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>PLAYER 2 (opt)</label>
                  <select value={t1p2} onChange={e => setT1p2(e.target.value)}>
                    <option value="">— NONE —</option>{opts}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <div style={teamHeaderStyle('#ffb800')}>TEAM 2</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>PLAYER 1 *</label>
                  <select value={t2p1} onChange={e => setT2p1(e.target.value)} required>
                    <option value="">— SELECT —</option>{opts}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>PLAYER 2 (opt)</label>
                  <select value={t2p2} onChange={e => setT2p2(e.target.value)}>
                    <option value="">— NONE —</option>{opts}
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '8px', color: 'var(--text-dim)', letterSpacing: '1px', marginBottom: '10px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
              SCORE (no draws allowed)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input type="number" min="0" max="99" value={score1} onChange={e => setScore1(e.target.value)}
                placeholder="0" style={{ width: '80px', textAlign: 'center', fontSize: '24px', fontFamily: 'var(--font-display)' }} />
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--text-dim)' }}>:</span>
              <input type="number" min="0" max="99" value={score2} onChange={e => setScore2(e.target.value)}
                placeholder="0" style={{ width: '80px', textAlign: 'center', fontSize: '24px', fontFamily: 'var(--font-display)' }} />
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
              {saving ? 'SAVING...' : 'SAVE'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const labelStyle = {
  fontFamily: 'var(--font-pixel)', fontSize: '7px',
  color: 'var(--text-dim)', letterSpacing: '1px',
  display: 'block', marginBottom: '5px',
};

const teamHeaderStyle = (color) => ({
  fontFamily: 'var(--font-pixel)', fontSize: '8px', color,
  letterSpacing: '1px', marginBottom: '10px',
  borderBottom: '1px solid var(--border)', paddingBottom: '6px',
});
