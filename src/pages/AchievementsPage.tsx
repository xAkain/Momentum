import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function AchievementsPage() {
  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-6">Achievements</h1>
        <Card>
          <div className="text-center py-10">
            <Badge variant="info">Coming Soon</Badge>
            <h3 className="text-lg font-bold tracking-tight mt-3 mb-1">Unlock Milestones</h3>
            <p className="text-sm text-text-secondary">Real achievements earned from streaks, perfect weeks, and habit consistency.</p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
