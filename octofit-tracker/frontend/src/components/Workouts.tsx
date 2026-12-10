import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason: string; minutes: number; difficulty: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ suggestions: Suggestion[] }>('/api/workouts/suggestions/mona@example.com')
      .then(({ suggestions: result }) => {
        if (active) setSuggestions(result);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Workout suggestions</h2>
    {suggestions === null && !error && <p role="status">Loading workout suggestions...</p>}
    {error && <p role="alert">Unable to load workout suggestions.</p>}
    {suggestions?.length === 0 && <p>No workout suggestions yet.</p>}
    {suggestions && suggestions.length > 0 && <ul>
      {suggestions.map((suggestion, index) => <li key={index}>{suggestion.title} - {suggestion.reason}</li>)}
    </ul>}
  </div></section>;
}
