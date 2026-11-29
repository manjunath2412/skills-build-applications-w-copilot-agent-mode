import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadLeaderboard() {
  return getJson<{ leaderboard: Record<string, unknown>[] }>('/api/leaderboard');
}

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      load={loadLeaderboard}
      dataKey="leaderboard"
      emptyText="No leaderboard rankings yet."
      renderItem={(entry) => (
        <span>{String(entry.rank)}. {String(entry.teamName)} - {String(entry.totalPoints)} points</span>
      )}
    />
  );
}
