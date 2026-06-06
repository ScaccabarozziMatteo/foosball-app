import { useEffect, useState } from 'react';
import { getRounds, getMatchesByRound, getPlayers } from '../lib/db';

export default function RoundsPage() {
  const [rounds, setRounds] = useState([]);
  const [players, setPlayers] = useState({});
  const [selectedRound, setSelectedRound] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchLoading, setMatchLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [r, p] = await Promise.all([getRounds(), getPlayers()]);
        setRounds(r);
        const pMap = {};
        p.forEach(pl => { pMap[pl.$id] = pl.name; });
        setPlayers(pMap);
        if (r.length > 0) {
          setSelectedRound(r[0]);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedRound) return;
    setMatchLoading(true);
    getMatchesByRound(selectedRound.$id)
      .then(setMatches)
      .finally(() => setMatchLoading(false));
  }, [selectedRound]);

  function playerName(id) {
    if (!id) return '—';
    return players[id] || 'Unknown';
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '3rem', textAlign: 'center' }}>
        <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="fade-in">ROUNDS</h1>
      </div>

      {rounds.length === 0 ? (
        <div className="pixel-box" style={{ padding: '2rem', textAlign: 'center' }}>
          <div className="text-dim text-mono">NO ROUNDS YET</div>
        </div>
      ) : (
        <>
          {/* Round selector */}
          <div className="tabs">
            {rounds.map(r => (
              <button
                key={r.$id}
                className={`tab-btn ${selectedRound?.$id === r.$id ? 'active' : ''}`}
                onClick={() => setSelectedRound(r)}
              >
                {r.name}
                <span style={{ marginLeft: '6px' }}>
                  {r.status === 'completed'
                    ? <span className="badge badge-green">DONE</span>
                    : <span className="badge badge-amber">LIVE</span>}
                </span>
              </button>
            ))}
          </div>

          {/* Matches */}
          {matchLoading ? (
            <div className="text-dim text-mono" style={{ textAlign: 'center', padding: '2rem' }}>
              LOADING<span className="loading-dots" />
            </div>
          ) : matches.length === 0 ? (
            <div className="pixel-box" style={{ padding: '2rem', textAlign: 'center' }}>
              <div className="text-dim text-mono">NO MATCHES IN THIS ROUND</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {matches.map((m, idx) => (
                <MatchRow
                  key={m.$id}
                  match={m}
                  playerName={playerName}
                  idx={idx}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MatchRow({ match, playerName, idx }) {
  const isCompleted = match.status === 'completed';
  const s1 = match.score1 ?? '?';
  const s2 = match.score2 ?? '?';
  const team1Won = isCompleted && match.score1 > match.score2;
  const team2Won = isCompleted && match.score2 > match.score1;
  const isDraw = isCompleted && match.score1 === match.score2;

  const t1p1 = playerName(match.team1_player1);
  const t1p2 = playerName(match.team1_player2);
  const t2p1 = playerName(match.team2_player1);
  const t2p2 = playerName(match.team2_player2);

  const team1Label = t1p2 ? `${t1p1} & ${t1p2}` : t1p1;
  const team2Label = t2p2 ? `${t2p1} & ${t2p2}` : t2p1;

  return (
    <div
      className={`match-card fade-in ${isCompleted ? 'completed' : 'pending'}`}
      style={{ animationDelay: `${idx * 0.05}s` }}
    >
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center',
        gap: '1rem',
      }}>
        {/* Team 1 */}
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '15px',
            color: team1Won ? 'var(--green)' : team2Won ? 'var(--text-dim)' : 'var(--text)',
            fontWeight: team1Won ? 'bold' : 'normal',
          }}>
            {team1Label}
          </div>
          {team1Won && <div style={{ color: 'var(--green)', fontSize: '10px', fontFamily: 'var(--font-pixel)' }}>WIN</div>}
          {isDraw && <div style={{ color: 'var(--amber)', fontSize: '10px', fontFamily: 'var(--font-pixel)' }}>DRAW</div>}
        </div>

        {/* Score */}
        <div style={{ textAlign: 'center' }}>
          <div className="score-display" style={{ fontSize: 'clamp(28px, 8vw, 48px)', letterSpacing: '4px' }}>
            {isCompleted ? `${s1}:${s2}` : (
              <span style={{ color: 'var(--amber)' }}>VS</span>
            )}
          </div>
          {!isCompleted && (
            <div className="badge badge-amber" style={{ display: 'inline-block', marginTop: '4px' }}>PENDING</div>
          )}
        </div>

        {/* Team 2 */}
        <div style={{ textAlign: 'left' }}>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '15px',
            color: team2Won ? 'var(--green)' : team1Won ? 'var(--text-dim)' : 'var(--text)',
            fontWeight: team2Won ? 'bold' : 'normal',
          }}>
            {team2Label}
          </div>
          {team2Won && <div style={{ color: 'var(--green)', fontSize: '10px', fontFamily: 'var(--font-pixel)' }}>WIN</div>}
          {isDraw && <div style={{ color: 'var(--amber)', fontSize: '10px', fontFamily: 'var(--font-pixel)' }}>DRAW</div>}
        </div>
      </div>
    </div>
  );
}
