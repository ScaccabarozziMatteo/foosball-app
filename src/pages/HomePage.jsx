import { useEffect, useState } from 'react';
import { getPlayers, getAllMatches } from '../lib/db';

function computeStats(players, matches) {
  const statsMap = {};
  players.forEach(p => {
    statsMap[p.$id] = {
      name: p.name,
      wins: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      played: 0,
    };
  });

  matches.filter(m => m.status === 'completed').forEach(m => {
    const s1 = m.score1 ?? 0;
    const s2 = m.score2 ?? 0;
    const team1 = [m.team1_player1, m.team1_player2].filter(Boolean);
    const team2 = [m.team2_player1, m.team2_player2].filter(Boolean);

    const team1Won = s1 > s2;
    const team2Won = s2 > s1;

    team1.forEach(pid => {
      if (!statsMap[pid]) return;
      statsMap[pid].played++;
      statsMap[pid].goalsFor += s1;
      statsMap[pid].goalsAgainst += s2;
      if (team1Won) statsMap[pid].wins++;
      else if (team2Won) statsMap[pid].losses++;
    });
    team2.forEach(pid => {
      if (!statsMap[pid]) return;
      statsMap[pid].played++;
      statsMap[pid].goalsFor += s2;
      statsMap[pid].goalsAgainst += s1;
      if (team2Won) statsMap[pid].wins++;
      else if (team1Won) statsMap[pid].losses++;
    });
  });

  return Object.values(statsMap).sort((a, b) => {
    const pa = a.wins * 3;
    const pb = b.wins * 3;
    if (pb !== pa) return pb - pa;
    return (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst);
  });
}

const MEDALS = ['🥇', '🥈', '🥉'];

export default function HomePage() {
  const [players, setPlayers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, m] = await Promise.all([getPlayers(), getAllMatches()]);
        setPlayers(p);
        setMatches(m);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = computeStats(players, matches);
  const completed = matches.filter(m => m.status === 'completed').length;

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem' }}>
      {/* Header */}
      <div className="text-center fade-in" style={{ marginBottom: '3rem' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(48px, 14vw, 96px)',
          color: 'var(--green)',
          lineHeight: 1,
          textShadow: '0 0 30px rgba(0,255,65,0.4)',
          letterSpacing: '6px',
        }} className="flicker">
          FOOSBALL
        </div>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(20px, 6vw, 36px)',
          color: 'var(--amber)',
          letterSpacing: '8px',
          marginTop: '-6px',
        }}>
          LEAGUE
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          <Stat label="PLAYERS" value={players.length} />
          <Stat label="MATCHES" value={matches.length} />
          <Stat label="COMPLETED" value={completed} />
        </div>
      </div>

      {/* Leaderboard */}
      <div className="pixel-box fade-in" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '1.25rem' }}>
          <h2>STANDINGS</h2>
          <span className="blink" style={{ color: 'var(--green)', fontFamily: 'var(--font-pixel)', fontSize: '8px' }}>LIVE</span>
        </div>

        {loading ? (
          <div className="text-dim text-mono" style={{ padding: '2rem', textAlign: 'center' }}>
            LOADING<span className="loading-dots" />
          </div>
        ) : stats.length === 0 ? (
          <div className="text-dim text-mono" style={{ padding: '2rem', textAlign: 'center', fontSize: '14px' }}>
            NO PLAYERS YET — ADD SOME IN ADMIN
          </div>
        ) : (
          <table className="lb-table">
            <thead>
              <tr>
                <th>#</th>
                <th>PLAYER</th>
                <th>PTS</th>
                <th>W</th>
                <th>L</th>
                <th className="hide-mobile">GF</th>
                <th className="hide-mobile">GA</th>
                <th className="hide-mobile">+/-</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((p, i) => {
                const pts = p.wins * 3;
                const diff = p.goalsFor - p.goalsAgainst;
                return (
                  <tr key={p.name}>
                    <td className="rank">{MEDALS[i] || i + 1}</td>
                    <td className="player-name">{p.name}</td>
                    <td style={{ color: 'var(--amber)', fontFamily: 'var(--font-display)', fontSize: '22px' }}>{pts}</td>
                    <td style={{ color: 'var(--green)' }}>{p.wins}</td>
                    <td style={{ color: 'var(--red)' }}>{p.losses}</td>
                    <td className="hide-mobile text-dim">{p.goalsFor}</td>
                    <td className="hide-mobile text-dim">{p.goalsAgainst}</td>
                    <td className={`hide-mobile ${diff > 0 ? 'text-green' : diff < 0 ? 'text-red' : 'text-dim'}`}>
                      {diff > 0 ? '+' : ''}{diff}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <span className="text-dim text-mono" style={{ fontSize: '12px' }}>
          POINTS: WIN = 3 · DRAW = 1 · LOSS = 0
        </span>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: '32px',
        color: 'var(--green)',
        lineHeight: 1,
      }}>{value}</div>
      <div style={{
        fontFamily: 'var(--font-pixel)',
        fontSize: '7px',
        color: 'var(--text-dim)',
        letterSpacing: '1px',
        marginTop: '4px',
      }}>{label}</div>
    </div>
  );
}
