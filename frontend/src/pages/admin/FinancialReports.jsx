import { useEffect, useState } from 'react';
import api from '../../api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0,
});

export default function FinancialReports() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/admin/financial-reports', { signal: controller.signal })
      .then(({ data }) => setSummary(data))
      .catch(() => {
        if (!controller.signal.aborted) setError('Unable to load encounter charges.');
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financial Reports</h1>
      <Card>
        <CardHeader>
          <CardTitle>Charged revenue</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          {summary ? (
            <>
              <p className="text-3xl font-bold text-slate-900">{currency.format(summary.totalCharged)}</p>
              <p className="mt-2">All-time total from {summary.chargedVisits} charged {summary.chargedVisits === 1 ? 'visit' : 'visits'}.</p>
            </>
          ) : <p role="status">{error || 'Loading encounter charges…'}</p>}
        </CardContent>
      </Card>
    </section>
  );
}
