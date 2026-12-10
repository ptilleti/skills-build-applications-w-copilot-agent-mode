import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Entry[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then(({ leaderboard: result }) => {
        if (active) setLeaderboard(result);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Leaderboard</h2>
    {leaderboard === null && !error && <p role="status">Loading leaderboard...</p>}
    {error && <p role="alert">Unable to load leaderboard.</p>}
    {leaderboard?.length === 0 && <p>No rankings yet.</p>}
    {leaderboard && leaderboard.length > 0 && <ol>
      {leaderboard.map((entry, index) => <li key={index}>#{entry.rank} {entry.teamName}: {entry.totalPoints} points</li>)}
    </ol>}
  </div></section>;
}
