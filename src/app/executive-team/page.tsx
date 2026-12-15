import { getExecAreas, getExecGroups, getExecutives } from '@/lib/content/server';
import ExecutiveTeamView from './view';

/* Read on the server so the page arrives with the roster, its roles and its
   areas (src/lib/content/server.ts). The page itself is view.tsx. */
export default async function ExecutiveTeamPage() {
  const [executives, groups, areas] = await Promise.all([
    getExecutives(),
    getExecGroups(),
    getExecAreas(),
  ]);
  return <ExecutiveTeamView executives={executives} groups={groups} areas={areas} />;
}
