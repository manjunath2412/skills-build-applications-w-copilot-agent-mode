import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadSuggestions() {
  const email = encodeURIComponent('mona@example.com');
  return getJson<{ suggestions: Record<string, unknown>[] }>(`/api/workouts/suggestions/${email}`);
}

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      load={loadSuggestions}
      dataKey="suggestions"
      emptyText="No workout suggestions yet."
      renderItem={(workout) => (
        <span>
          {String(workout.title)}
          {workout.reason ? ` - ${String(workout.reason)}` : ''}
        </span>
      )}
    />
  );
}
