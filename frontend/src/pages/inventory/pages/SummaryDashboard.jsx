import React, { useContext } from 'react';
import { InventoryContext } from '../../../context/InventoryContext';
import { Card } from '../../../components/ui/Card';
import { BarChart, DollarSign, Package, Users, Truck, AlertTriangle } from 'lucide-react';

const SummaryDashboard = () => {
  const { items, purchaseOrders, payments, suppliers, stockTransactions } = useContext(InventoryContext);

  // Compute metrics
  const totalSuppliers = suppliers.length;
  const pendingOrders = purchaseOrders.filter(po => po.status === 'Pending').length;
  const lowStockCount = items.filter(i => i.quantity <= i.minStock).length;
  
  const currentInvValue = items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);
  
  const today = new Date();
  const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const monthlyPurchases = purchaseOrders
    .filter(po => po.orderDate?.slice(0, 7) === month)
    .reduce((sum, po) => sum + po.totalAmount, 0);

  const monthlyPayments = payments
    .filter(p => p.paymentStatus !== 'Paid')
    .reduce((sum, p) => sum + p.balance, 0);

  // Consumption analysis (top consumed materials based on Stock Out logs)
  const consumedMap = {};
  stockTransactions
    .filter(t => t.type === 'Stock Out')
    .forEach(t => {
      consumedMap[t.itemId] = (consumedMap[t.itemId] || 0) + Math.abs(t.quantity);
    });

  const topConsumed = Object.entries(consumedMap)
    .map(([itemId, qty]) => {
      const itemObj = items.find(i => i.id === Number(itemId));
      return { name: itemObj?.name || 'Unknown', quantity: qty, val: qty * (itemObj?.costPrice || 0) };
    })
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary tracking-tight">Summary Dashboard</h1>
        <p className="text-textSecondary text-sm mt-1">Monthly spending, stock value, and material consumption.</p>
      </div>

      {/* Grid overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between border-l-4 border-l-blue-600">
          <div>
            <span className="text-xs font-bold text-textSecondary uppercase tracking-wider block">Monthly Purchases</span>
            <span className="text-2xl font-extrabold text-textPrimary mt-1">${monthlyPurchases.toFixed(2)}</span>
            <span className="block text-[10px] text-textSecondary font-semibold">Orders placed this month</span>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <DollarSign size={20} />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between border-l-4 border-l-emerald-500">
          <div>
            <span className="text-xs font-bold text-textSecondary uppercase tracking-wider block">Inventory Valuation</span>
            <span className="text-2xl font-extrabold text-emerald-600 mt-1">${currentInvValue.toFixed(2)}</span>
            <span className="block text-[10px] text-emerald-600 font-semibold">Current stock worth</span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Package size={20} />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between border-l-4 border-l-indigo-600">
          <div>
            <span className="text-xs font-bold text-textSecondary uppercase tracking-wider block">Total Suppliers</span>
            <span className="text-2xl font-extrabold text-indigo-700 mt-1">{totalSuppliers} Vendors</span>
            <span className="block text-[10px] text-indigo-600 font-semibold">Registered active suppliers</span>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users size={20} />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between border-l-4 border-l-rose-500">
          <div>
            <span className="text-xs font-bold text-textSecondary uppercase tracking-wider block">Unpaid Bills</span>
            <span className="text-2xl font-extrabold text-rose-600 mt-1">${monthlyPayments.toFixed(2)}</span>
            <span className="block text-[10px] text-rose-600 font-semibold">Pending payments due</span>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <AlertTriangle size={20} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Consumed Materials */}
        <Card className="p-6 space-y-4">
          <div className="border-b border-border pb-3 flex items-center space-x-2">
            <BarChart size={18} className="text-blue-600" />
            <h3 className="font-bold text-lg text-textPrimary">Top Consumed Materials</h3>
          </div>

          <div className="space-y-4">
            {topConsumed.map((item, idx) => (
              <div key={idx} className="space-y-1.5 text-xs font-semibold">
                <div className="flex justify-between items-center text-textPrimary">
                  <span>{item.name}</span>
                  <span>{item.quantity} units consumed</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, item.quantity * 8)}%` }}></div>
                </div>
              </div>
            ))}
            {topConsumed.length === 0 && (
              <p className="text-xs text-textSecondary italic text-center py-10">No stock consumption logs logged yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SummaryDashboard;
