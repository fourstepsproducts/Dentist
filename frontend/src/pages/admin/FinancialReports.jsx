import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export default function FinancialReports() {
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financial Reports</h1>
      <Card>
        <CardHeader>
          <CardTitle>Billing data unavailable</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Clinic billing is not connected. Revenue, payments, and invoices are unavailable.
        </CardContent>
      </Card>
    </section>
  );
}
