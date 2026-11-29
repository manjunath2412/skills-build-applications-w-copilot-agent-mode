import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadTeams() {
  return getJson<{ teams: Record<string, unknown>[] }>('/api/teams');
}

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      load={loadTeams}
      dataKey="teams"
      emptyText="No teams yet."
      renderItem={(team) => (
        <span>{String(team.name)}{Array.isArray(team.members) ? ` - ${team.members.join(', ')}` : ''}</span>
      )}
    />
  );
}
