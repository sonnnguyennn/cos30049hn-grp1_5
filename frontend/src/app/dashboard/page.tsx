import NewAnal from '../ui/dashboard/new-analysis';
import MoreLinks from '../ui/dashboard/more-links';
import RecentActivities from '../ui/dashboard/recent-activities';

export default function Page() {
    return (
        <main className="flex min-w-0 flex-col gap-4">
            <h1 className="text-3xl font-semibold text-gray-900">Dashboard</h1>
            <NewAnal />
            <MoreLinks />
            <RecentActivities />
        </main>
    );
}

