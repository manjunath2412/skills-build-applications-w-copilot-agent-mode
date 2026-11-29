import { CapabilityCard } from './CapabilityCard.js';
export default function Workouts() {
  const email = encodeURIComponent('mona@example.com');
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      path={`/api/workouts/suggestions/${email}`}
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
