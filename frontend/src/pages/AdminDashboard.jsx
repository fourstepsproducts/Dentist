import { useEffect, useState } from 'react';
import api from '../api';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Calendar } from 'lucide-react';

const AdminDashboard = () => {
  const [appointments, setAppointments] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/clinic-dashboard/stats', { signal: controller.signal })
      .then(({ data }) => {
        if (Number.isInteger(data.todayAppointments)) setAppointments(data.todayAppointments);
        else setFailed(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-textPrimary tracking-tight">Admin Overview</h1>
        <p className="text-textSecondary text-sm mt-1">Manage staff, configurations, and overall clinic performance.</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Appointments Today</CardTitle>
            <Calendar className="h-4 w-4 text-textSecondary" />
          </CardHeader>
          <CardContent>
            <div aria-live="polite" className="text-2xl font-bold">
              {failed ? 'Unavailable' : appointments ?? 'Loading?'}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
