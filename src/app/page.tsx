import { redirect } from 'next/navigation';
import { getSessionUser } from '@/modules/auth/session';
import { hasPermission } from '@/modules/auth/permissions';
import { getDashboardStats, getEncounterQueue } from '@/modules/encounters/service';

export const dynamic = 'force-dynamic';

const TRIAGE_BADGE: Record<string, string> = {
  RED: 'bg-red-100 text-red-800 border border-red-300',
  YELLOW: 'bg-amber-100 text-amber-800 border border-amber-300',
  GREEN: 'bg-green-100 text-green-800 border border-green-300',
  BLACK: 'bg-slate-800 text-white border border-slate-900',
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (!hasPermission(user.role, 'reports:read')) return <p>Dashboard access is not available for your role.</p>;
  const stats = await getDashboardStats(user.role);
  const queue = hasPermission(user.role, 'encounters:read') ? (await getEncounterQueue(user.role)).filter(row => row.status !== 'CLOSED') : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-semibold text-navy-900">Emergency Department Dashboard</h1>
          <p className="text-sm text-slate-600">Live operational overview backed by PostgreSQL</p>
        </div>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Encounters</div>
          <div className="text-2xl font-bold text-navy-900 mt-1">{stats.totalPatients}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Waiting</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{stats.waitingCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">In Treatment</div>
          <div className="text-2xl font-bold text-teal-700 mt-1">{stats.inTreatmentCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Available Beds</div>
          <div className="text-2xl font-bold text-navy-900 mt-1">
            {stats.availableBeds} <span className="text-sm font-normal text-slate-500">/ {stats.totalBeds}</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(['RED', 'YELLOW', 'GREEN', 'BLACK'] as const).map((cat) => (
          <div key={cat} className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between">
            <span className={`px-2 py-0.5 text-xs font-semibold rounded ${TRIAGE_BADGE[cat]}`}>{cat}</span>
            <span className="text-lg font-semibold text-navy-900">{stats.byTriage[cat]}</span>
          </div>
        ))}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 font-semibold text-sm text-navy-900">
          Active Emergency Queue
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Encounter</th>
                <th className="px-4 py-2.5">MRN</th>
                <th className="px-4 py-2.5">Patient</th>
                <th className="px-4 py-2.5">Triage</th>
                <th className="px-4 py-2.5">Bed</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Chief Complaint</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No active emergency encounters. Run npm run db:seed to load fictional sample data.
                  </td>
                </tr>
              ) : (
                queue.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs">{row.encounterNumber}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{row.mrn}</td>
                    <td className="px-4 py-2.5 font-medium">{row.patientName}</td>
                    <td className="px-4 py-2.5">
                      {row.currentTriage ? (
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded ${TRIAGE_BADGE[row.currentTriage]}`}>
                          {row.currentTriage}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">{row.bedCode ?? '-'}</td>
                    <td className="px-4 py-2.5 text-xs">{row.status}</td>
                    <td className="px-4 py-2.5 text-slate-700">{row.chiefComplaint}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
