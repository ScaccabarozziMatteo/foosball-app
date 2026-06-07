import { useEffect, useState, useRef } from 'react';
import {
  getTournaments, getPlayers, getBracketMatches,
  organiseBracket, matchWinner, roundLabel, totalRounds,
} from '../lib/db';

// ─── colour helpers ──────────────────────────────────────────────────────────
const WIN_COLOR  = '#00ff41';
const LOSE_COLOR = '#ff3c38';
const TBD_COLOR  = '#6b9e6b';
const AMBER      = '#ffb800';

export default function RoundsPage() {
  const [tournaments, setTournaments]   = useState([]);
  const [players, setPlayers]           = useState({});
  const [selected, setSelected]         = useState(null);
  const [matches, setMatches]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [matchLoading, setMatchLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [t, p] = await Promise.all([getTournaments(), getPlayers()]);
        setTournaments(t);
        const pMap = {};
        p.forEach(pl => { pMap[pl.$id] = pl.name; });
        setPlayers(pMap);
        if (t.length > 0) setSelected(t[0]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setMatchLoading(true);
    getBracketMatches(selected.$id)
      .then(setMatches)
      .finally(() => setMatchLoading(false));
  }, [selected]);

  function playerName(id) {
    if (!id) return null;
    return players[id] || '???';
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '3rem', textAlign: 'center' }}>
        <div className="text-dim text-mono">LOADING<span className="loading-dots" /></div>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      {/* Tournament selector */}
      <div className="container" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <h1>TOURNAMENT BRACKET</h1>
        </div>
        {tournaments.length === 0 ? (
          <div className="pixel-box" style={{ padding: '2rem', textAlign: 'center' }}>
            <div className="text-dim text-mono">NO TOURNAMENTS YET — CREATE ONE IN ADMIN</div>
          </div>
        ) : (
          <div className="tabs">
            {tournaments.map(t => (
              <button
                key={t.$id}
                className={`tab-btn ${selected?.$id === t.$id ? 'active' : ''}`}
                onClick={() => setSelected(t)}
              >
                {t.name}
                <span style={{ marginLeft: '6px' }}>
                  {t.status === 'completed'
                    ? <span className="badge badge-green">DONE</span>
                    : <span className="badge badge-amber">LIVE</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bracket view */}
      {selected && (
        matchLoading ? (
          <div className="container" style={{ textAlign: 'center', padding: '3rem' }}>
            <div className="text-dim text-mono">LOADING BRACKET<span className="loading-dots" /></div>
          </div>
        ) : (
          <BracketView
            tournament={selected}
            matches={matches}
            playerName={playerName}
          />
        )
      )}
    </div>
  );
}

// ─── BRACKET VIEW ─────────────────────────────────────────────────────────────
function BracketView({ tournament, matches, playerName }) {
  const teamCount  = tournament.team_count || 8;
  const numRounds  = totalRounds(teamCount);
  const bracket    = organiseBracket(matches, teamCount);
  const scrollRef  = useRef(null);

  // rounds displayed left→right: outermost first (e.g. QF=3, SF=2, F=1)
  const roundNums = [];
  for (let r = numRounds; r >= 1; r--) roundNums.push(r);

  // Champion = winner of match_index 0 in round 1
  const finalMatch = bracket[1]?.[0];
  const champion   = finalMatch?.status === 'completed' ? matchWinner(finalMatch) : null;

  const CARD_W   = 180;
  const CARD_H   = 72;
  const COL_GAP  = 56;
  const ROW_GAP  = 16;

  // Per column: how many matches, and the vertical spacing between them
  function colInfo(roundNum) {
    const count   = Math.pow(2, roundNum - 1);
    const spacing = (CARD_H + ROW_GAP) * Math.pow(2, numRounds - roundNum);
    return { count, spacing };
  }

  const totalMatchesInFirstCol = Math.pow(2, numRounds - 1);
  const svgH = totalMatchesInFirstCol * (CARD_H + ROW_GAP) + ROW_GAP * 2;
  const svgW = roundNums.length * (CARD_W + COL_GAP) + COL_GAP;

  // Pre-compute card top positions per column
  function cardTop(roundNum, idx) {
    const { spacing } = colInfo(roundNum);
    return ROW_GAP + idx * spacing + (spacing - CARD_H) / 2;
  }

  // Column x position
  function colX(roundNum) {
    const colIdx = numRounds - roundNum; // QF=0, SF=1, F=2
    return COL_GAP / 2 + colIdx * (CARD_W + COL_GAP);
  }

  // Connector lines between rounds
  function connectors() {
    const lines = [];
    for (let r = numRounds; r > 1; r--) {
      const { count } = colInfo(r);
      for (let i = 0; i < count; i += 2) {
        const x1  = colX(r) + CARD_W;
        const y1a = cardTop(r, i)   + CARD_H / 2;
        const y1b = cardTop(r, i+1) + CARD_H / 2;
        const x2  = colX(r - 1);
        const parentIdx = Math.floor(i / 2);
        const y2  = cardTop(r - 1, parentIdx) + CARD_H / 2;
        const mx  = x1 + (x2 - x1) / 2;

        const matchA = bracket[r]?.[i];
        const matchB = bracket[r]?.[i+1];
        const aWon   = matchA?.status === 'completed';
        const bWon   = matchB?.status === 'completed';
        const color  = (aWon && bWon) ? WIN_COLOR : '#00ff4133';

        lines.push(
          <g key={`conn-${r}-${i}`}>
            {/* from match A */}
            <path d={`M${x1},${y1a} C${mx},${y1a} ${mx},${y2} ${x2},${y2}`}
              fill="none" stroke={color} strokeWidth="1.5" strokeDasharray={aWon ? 'none' : '4 4'} />
            {/* from match B */}
            <path d={`M${x1},${y1b} C${mx},${y1b} ${mx},${y2} ${x2},${y2}`}
              fill="none" stroke={color} strokeWidth="1.5" strokeDasharray={bWon ? 'none' : '4 4'} />
          </g>
        );
      }
    }
    return lines;
  }

  return (
    <div>
      {/* Champion banner */}
      {champion && (
        <div className="container" style={{ marginBottom: '1.5rem' }}>
          <div style={{
            background: '#111',
            border: `2px solid ${AMBER}`,
            padding: '1rem 1.5rem',
            textAlign: 'center',
            boxShadow: `0 0 30px rgba(255,184,0,0.2)`,
          }}>
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: '8px', color: TBD_COLOR, letterSpacing: '3px', marginBottom: '6px' }}>
              🏆 CHAMPION 🏆
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color: AMBER, letterSpacing: '3px' }}>
              {[playerName(champion.p1), champion.p2 ? playerName(champion.p2) : null].filter(Boolean).join(' & ')}
            </div>
          </div>
        </div>
      )}

      {/* Column headers */}
      <div className="container" style={{ marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', overflowX: 'auto', paddingBottom: '4px' }}>
          {roundNums.map(r => (
            <div key={r} style={{
              minWidth: CARD_W,
              marginRight: COL_GAP,
              textAlign: 'center',
              fontFamily: 'var(--font-pixel)',
              fontSize: '7px',
              color: r === 1 ? AMBER : TBD_COLOR,
              letterSpacing: '1px',
            }}>
              {roundLabel(r, numRounds)}
            </div>
          ))}
        </div>
      </div>

      {/* SVG bracket — horizontally scrollable */}
      <div ref={scrollRef} style={{
        overflowX: 'auto',
        overflowY: 'hidden',
        paddingLeft: '1rem',
        paddingRight: '1rem',
        cursor: 'grab',
      }}
        onMouseDown={e => {
          const el = scrollRef.current;
          let startX = e.pageX - el.offsetLeft;
          let scrollLeft = el.scrollLeft;
          const move = ev => { el.scrollLeft = scrollLeft - (ev.pageX - el.offsetLeft - startX); };
          const up   = ()  => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
          document.addEventListener('mousemove', move);
          document.addEventListener('mouseup', up);
        }}
      >
        <svg
          width={Math.max(svgW, 320)}
          height={svgH}
          style={{ display: 'block', overflow: 'visible', minWidth: svgW }}
        >
          {/* Connectors first (behind cards) */}
          {connectors()}

          {/* Cards */}
          {roundNums.map(r =>
            (bracket[r] || []).map((match, idx) => (
              <MatchCard
                key={`${r}-${idx}`}
                match={match}
                x={colX(r)}
                y={cardTop(r, idx)}
                w={CARD_W}
                h={CARD_H}
                playerName={playerName}
                isFinal={r === 1}
              />
            ))
          )}
        </svg>
      </div>

      <div className="container" style={{ marginTop: '1rem', textAlign: 'center' }}>
        <span className="text-dim text-mono" style={{ fontSize: '11px' }}>
          ← DRAG TO SCROLL · WINNER ADVANCES RIGHT →
        </span>
      </div>
    </div>
  );
}

// ─── SINGLE MATCH CARD (SVG foreignObject) ───────────────────────────────────
function MatchCard({ match, x, y, w, h, playerName, isFinal }) {
  const isCompleted = match?.status === 'completed';
  const winner      = isCompleted ? matchWinner(match) : null;

  const t1p1 = match?.team1_player1;
  const t1p2 = match?.team1_player2;
  const t2p1 = match?.team2_player1;
  const t2p2 = match?.team2_player2;

  const team1Label = t1p1
    ? [playerName(t1p1), t1p2 ? playerName(t1p2) : null].filter(Boolean).join(' & ')
    : 'TBD';
  const team2Label = t2p1
    ? [playerName(t2p1), t2p2 ? playerName(t2p2) : null].filter(Boolean).join(' & ')
    : 'TBD';

  const team1Won = winner && winner.p1 === t1p1;
  const team2Won = winner && winner.p1 === t2p1;

  const borderColor = isFinal ? AMBER : (isCompleted ? WIN_COLOR : '#00ff4144');
  const s1 = match?.score1 ?? '?';
  const s2 = match?.score2 ?? '?';
  const scoreStr = isCompleted ? `${s1}:${s2}` : 'VS';

  const rowH = (h - 2) / 2;

  return (
    <g>
      {/* Card border */}
      <rect x={x} y={y} width={w} height={h} rx={0}
        fill="#111111" stroke={borderColor} strokeWidth={isFinal ? 1.5 : 1} />

      {/* Divider */}
      <line x1={x+1} y1={y + rowH} x2={x + w - 1} y2={y + rowH}
        stroke="#00ff4122" strokeWidth={1} />

      {/* Team 1 row */}
      <TeamRow
        x={x} y={y + 1} w={w} h={rowH}
        label={team1Label}
        score={isCompleted ? String(s1) : ''}
        won={!!team1Won}
        tbd={!t1p1}
        isScore={isCompleted}
      />

      {/* Team 2 row */}
      <TeamRow
        x={x} y={y + rowH + 1} w={w} h={rowH}
        label={team2Label}
        score={isCompleted ? String(s2) : ''}
        won={!!team2Won}
        tbd={!t2p1}
        isScore={isCompleted}
      />

      {/* VS / score overlay when pending */}
      {!isCompleted && (
        <text
          x={x + w - 10} y={y + h / 2 + 4}
          textAnchor="end"
          fontFamily="'VT323', monospace"
          fontSize="16"
          fill={AMBER}
          opacity="0.7"
        >
          VS
        </text>
      )}
    </g>
  );
}

function TeamRow({ x, y, w, h, label, score, won, tbd, isScore }) {
  const nameColor = tbd ? TBD_COLOR : won ? WIN_COLOR : isScore ? LOSE_COLOR : '#d4f5d4';
  const maxNameW  = w - (isScore ? 34 : 12);

  return (
    <g>
      {/* Winner highlight */}
      {won && (
        <rect x={x+1} y={y} width={w-2} height={h}
          fill={`${WIN_COLOR}11`} />
      )}

      {/* Player name — clipped */}
      <clipPath id={`clip-${x}-${y}`}>
        <rect x={x+8} y={y} width={maxNameW} height={h} />
      </clipPath>
      <text
        x={x + 8} y={y + h / 2 + 4}
        fontFamily="'Share Tech Mono', monospace"
        fontSize={tbd ? 11 : 12}
        fill={nameColor}
        clipPath={`url(#clip-${x}-${y})`}
        fontStyle={tbd ? 'italic' : 'normal'}
      >
        {label}
      </text>

      {/* Score */}
      {isScore && (
        <text
          x={x + w - 8} y={y + h / 2 + 4}
          textAnchor="end"
          fontFamily="'VT323', monospace"
          fontSize="20"
          fill={won ? WIN_COLOR : LOSE_COLOR}
        >
          {score}
        </text>
      )}
    </g>
  );
}
