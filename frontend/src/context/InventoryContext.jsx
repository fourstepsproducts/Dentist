import { createContext, useState, useEffect, useMemo, useRef } from 'react';

import api from '../api';

export function remainingOrderItems(order, receipts) {
  const quantities = new Map();
  for (const item of order.items) {
    const id = Number(item.itemId);
    quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity));
  }
  for (const receipt of receipts.filter(row => row.poNumber === order.poNumber)) {
    for (const item of receipt.items) {
      const id = Number(item.itemId);
      quantities.set(id, (quantities.get(id) || 0) - Number(item.quantityReceived));
    }
  }
  return Array.from(quantities, ([itemId, quantity]) => ({ itemId, quantity })).filter(row => row.quantity > 0);
}

export const InventoryContext = createContext();

const initialSettings = {
  categories: ['Restorative', 'Instruments', 'Impression', 'Disposable', 'Anesthetics', 'Equipment'],
  units: ['Syringe', 'Piece', 'Pack', 'Box', 'Cartridge', 'Set', 'Bottle'],
  itemTypes: ['Consumables', 'Reusable Devices', 'Emergency Meds', 'Lab Materials'],
  taxSettings: { gstRate: 18, applyTaxOnPO: true },
  barcodeSettings: { prefix: 'OASIS-', generateAuto: true },
  notificationSettings: { lowStockThreshold: true, duePaymentsReminder: true, daysBeforeReminder: 5 },
};

const inventoryKeys = ['items', 'suppliers', 'purchaseOrders', 'goodsReceived', 'supplies', 'stockTransactions', 'laboratories', 'materialRequirements', 'payments', 'settings'];
const emptyInventory = Object.fromEntries(inventoryKeys.map(key => [key, key === 'settings' ? initialSettings : []]));

function readLegacyInventory() {
  return Object.fromEntries(inventoryKeys.map(key => {
    const saved = localStorage.getItem(`inv_${key}`);
    return [key, saved ? JSON.parse(saved) : emptyInventory[key]];
  }));
}

export function InventoryProvider({ children }) {
  const [server, setServer] = useState(null);
  const [legacy, setLegacy] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/inventory', { signal: controller.signal }).then(({ data }) => {
      if (!data.data) {
        const saved = readLegacyInventory();
        if (inventoryKeys.some(key => key !== 'settings' && saved[key].length) ||
            JSON.stringify(saved.settings) !== JSON.stringify(initialSettings)) setLegacy(saved);
      }
      setServer(data);
    }).catch(() => { if (!controller.signal.aborted) setError('Could not load clinic inventory.'); });
    return () => controller.abort();
  }, []);
  if (error) return <p role="alert">{error} Refresh to retry.</p>;
  if (!server) return <p>Loading clinic inventory?</p>;
  if (legacy) return <section className="space-y-4">
    <h2 className="font-bold">Existing inventory on this browser</h2>
    <p>The shared inventory is empty. Import this browser?s records only if they belong to this clinic.</p>
    <button className="underline mr-4" onClick={() => {
      setServer({ ...server, initial: legacy });
      setLegacy(null);
    }}>Import browser inventory</button>
    <button className="underline" onClick={() => setLegacy(null)}>Continue without importing</button>
  </section>;
  return <InventoryEditor server={server}>{children}</InventoryEditor>;
}

function InventoryEditor({ children, server }) {
  const initial = server.data || server.initial || emptyInventory;
  const [items, setItems] = useState(initial.items);
  const [suppliers, setSuppliers] = useState(initial.suppliers);
  const [purchaseOrders, setPurchaseOrders] = useState(initial.purchaseOrders);
  const [goodsReceived, setGoodsReceived] = useState(initial.goodsReceived);
  const [supplies, setSupplies] = useState(initial.supplies);
  const [stockTransactions, setStockTransactions] = useState(initial.stockTransactions);
  const [laboratories, setLaboratories] = useState(initial.laboratories);
  const [materialRequirements, setMaterialRequirements] = useState(initial.materialRequirements);
  const [payments, setPayments] = useState(initial.payments);
  const [settings, setSettings] = useState(initial.settings);

  const [notifications, setNotifications] = useState([]);
  const snapshot = useMemo(() => ({ items, suppliers, purchaseOrders, goodsReceived, supplies, stockTransactions, laboratories, materialRequirements, payments, settings }), [items, suppliers, purchaseOrders, goodsReceived, supplies, stockTransactions, laboratories, materialRequirements, payments, settings]);
  const saved = useRef(server.data || emptyInventory);
  const revision = useRef(server.revision);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    if (saveError || pending.current || inventoryKeys.every(key => snapshot[key] === saved.current[key])) return;
    pending.current = true;
    setSaving(true);
    api.put('/inventory', { revision: revision.current, data: snapshot }).then(({ data }) => {
      revision.current = data.revision;
      saved.current = snapshot;
    }).catch(error => {
      setSaveError(error.response?.status === 409
        ? 'Another session changed the inventory. Refresh to load it before re-entering your change.'
        : 'Inventory save could not be confirmed. Refresh and check the record before retrying.');
    }).finally(() => {
      pending.current = false;
      setSaving(false);
    });
  }, [snapshot, saving, saveError]);

  // Generate real-time notifications on load and when state changes
  useEffect(() => {
    const alerts = [];
    
    // Low stock alerts
    items.forEach(item => {
      if (item.quantity === 0) {
        alerts.push({
          id: `low-${item.id}`,
          type: 'danger',
          message: `CRITICAL: ${item.name} (${item.code}) is completely OUT OF STOCK!`,
          date: new Date().toISOString(),
          category: 'Low Stock'
        });
      } else if (item.quantity <= item.minStock) {
        alerts.push({
          id: `low-${item.id}`,
          type: 'warning',
          message: `Low Stock: ${item.name} (${item.code}) has reached ${item.quantity} ${item.unit}(s) (Min: ${item.minStock}).`,
          date: new Date().toISOString(),
          category: 'Low Stock'
        });
      }
    });

    // Due Payment Alerts
    payments.forEach(pay => {
      if (pay.paymentStatus === 'Unpaid' || pay.paymentStatus === 'Partially Paid') {
        const dueDate = new Date(pay.dueDate);
        const diffTime = dueDate - new Date();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const supplierName = suppliers.find(s => s.id === pay.supplierId)?.name || 'Supplier';

        if (diffDays < 0) {
          alerts.push({
            id: `pay-${pay.id}`,
            type: 'danger',
            message: `OVERDUE PAYMENT: Invoice #${pay.invoiceNumber} for ${supplierName} was due on ${pay.dueDate} (Balance: $${pay.balance}).`,
            date: new Date().toISOString(),
            category: 'Payments'
          });
        } else if (diffDays <= settings.notificationSettings.daysBeforeReminder) {
          alerts.push({
            id: `pay-${pay.id}`,
            type: 'warning',
            message: `Upcoming Payment: Invoice #${pay.invoiceNumber} for ${supplierName} is due in ${diffDays} days ($${pay.balance}).`,
            date: new Date().toISOString(),
            category: 'Payments'
          });
        }
      }
    });

    // Pending POs
    const pendingPOs = purchaseOrders.filter(po => po.status === 'Pending').length;
    if (pendingPOs > 0) {
      alerts.push({
        id: 'pending-pos',
        type: 'info',
        message: `You have ${pendingPOs} pending Purchase Order(s) awaiting delivery.`,
        date: new Date().toISOString(),
        category: 'Purchase Orders'
      });
    }

    // Pending Material Requests
    const pendingReqs = materialRequirements.filter(r => r.status === 'Pending').length;
    if (pendingReqs > 0) {
      alerts.push({
        id: 'pending-reqs',
        type: 'info',
        message: `Laboratory Management has ${pendingReqs} pending material request(s) waiting for approval.`,
        date: new Date().toISOString(),
        category: 'Material Requests'
      });
    }

    setNotifications(alerts);
  }, [items, payments, purchaseOrders, materialRequirements, suppliers, settings]);

  // --- CRUD API SIMULATORS ---

  // 1. Items
  const addItem = (item) => {
    const newId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
    const productId = item.productId || item.code || `PRD-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const initialQty = Number(item.initialQuantity ?? item.quantity) || 0;
    const itemsPerUnit = Number(item.itemsPerUnit) || 1;
    const baseQuantity = initialQty * itemsPerUnit;

    const newItem = {
      ...item,
      id: newId,
      code: productId,
      productId: productId,
      name: item.name,
      category: item.category || 'General',
      brand: item.brand || '',
      description: item.description || '',
      initialQuantity: initialQty,
      unit: item.unit || 'Piece',
      itemsPerUnit: itemsPerUnit,
      quantity: baseQuantity, // Consistent base quantity stored internally for accurate stock calculation
      baseQuantity: baseQuantity,
      purchasePrice: Number(item.purchasePrice) || 0,
      costPrice: Number(item.purchasePrice) || 0,
      purchasePriceType: item.purchasePriceType || 'per_unit',
      sellingPrice: Number(item.sellingPrice) || 0,
      sellingPriceType: item.sellingPriceType || 'per_unit',
      purchaseDate: item.purchaseDate || new Date().toISOString().split('T')[0],
      supplier: item.supplier || '',
      supplierId: item.supplierId || null,
      invoiceNumber: item.invoiceNumber || '',
      batchNumber: item.batchNumber || '',
      expiryDate: item.expiryDate || 'N/A',
      usageType: item.usageType || 'Clinic Use',
      reservedQuantity: Number(item.reservedQuantity) || 0,
      minStock: Number(item.minStock) || 5,
      maxStock: Number(item.maxStock) || 100,
      status: item.status || 'Active'
    };
    
    setItems(prev => [...prev, newItem]);
    
    // Log transaction
    addStockTransaction({
      itemId: newId,
      type: 'Stock In',
      quantity: newItem.baseQuantity,
      reference: 'Initial Stock',
      remarks: `Product added: ${newItem.initialQuantity} ${newItem.unit}(s) (${newItem.baseQuantity} total items)`
    }, false);

    return newItem;
  };

  const updateItem = (id, updatedFields) => {
    const item = items.find(row => row.id === id);
    if (!item) return;
    const updated = { ...item, ...updatedFields };
    for (const key of ['quantity', 'minStock', 'maxStock', 'costPrice', 'sellingPrice']) {
      updated[key] = Number(updatedFields[key] ?? item[key]);
    }
    const difference = updated.quantity - item.quantity;
    if (difference) {
      addStockTransaction({ itemId: id, type: 'Stock Adjustment', quantity: difference,
        reference: 'Manual Update', remarks: 'Quantity updated via Item Edit form' }, false);
    }
    setItems(prev => prev.map(row => row.id === id ? updated : row));
  };

  const deleteItem = (id) => {
    setItems(prev => prev.filter(item => item.id !== id));
    // clean transactions, etc.
  };

  // 2. Suppliers
  const addSupplier = (supplier) => {
    const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1;
    const newSupplier = {
      ...supplier,
      id: newId,
      outstandingAmount: Number(supplier.outstandingAmount) || 0,
      status: supplier.status || 'Active'
    };
    setSuppliers(prev => [...prev, newSupplier]);
  };

  const updateSupplier = (id, updatedFields) => {
    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updatedFields, outstandingAmount: Number(updatedFields.outstandingAmount) ?? s.outstandingAmount } : s));
  };

  const deleteSupplier = (id) => {
    setSuppliers(prev => prev.filter(s => s.id !== id));
  };

  // 3. Purchase Orders
  const addPurchaseOrder = (po) => {
    const newId = purchaseOrders.length > 0 ? Math.max(...purchaseOrders.map(p => p.id)) + 1 : 1;
    const poNumber = `PO-${new Date().getFullYear()}-${String(newId).padStart(3, '0')}`;
    const newPO = {
      ...po,
      id: newId,
      poNumber,
      orderDate: new Date().toISOString().split('T')[0],
      totalAmount: po.items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0),
      status: 'Pending',
      paymentStatus: 'Unpaid'
    };
    setPurchaseOrders(prev => [newPO, ...prev]);

    // Also add an unpaid invoice payment record automatically
    const newPayId = payments.length > 0 ? Math.max(...payments.map(p => p.id)) + 1 : 1;
    const newPayment = {
      id: newPayId,
      supplierId: Number(po.supplierId),
      invoiceNumber: `INV-PO-${newId}`,
      amount: newPO.totalAmount,
      paidAmount: 0.00,
      balance: newPO.totalAmount,
      dueDate: po.expectedDelivery,
      paymentMethod: 'N/A',
      paymentStatus: 'Unpaid'
    };
    setPayments(prev => [newPayment, ...prev]);

    // Increase supplier outstanding balance
    updateSupplierOutstanding(Number(po.supplierId), newPO.totalAmount);
  };

  const updateSupplierOutstanding = (supplierId, amount) => {
    setSuppliers(prev => prev.map(s => {
      if (s.id === supplierId) {
        return { ...s, outstandingAmount: s.outstandingAmount + amount };
      }
      return s;
    }));
  };

  // 4. Goods Received / Fulfill Purchase Order
  const receiveGoods = (grn) => {
    const newId = goodsReceived.length > 0 ? Math.max(...goodsReceived.map(g => g.id)) + 1 : 1;
    const grnNumber = `GRN-${new Date().getFullYear()}-${String(newId).padStart(3, '0')}`;
    const newGRN = {
      ...grn,
      id: newId,
      grnNumber,
      receivedDate: new Date().toISOString().split('T')[0],
    };
    setGoodsReceived(prev => [newGRN, ...prev]);

    // Update PO status to Received
    setPurchaseOrders(prev => prev.map(po => {
      if (po.poNumber === grn.poNumber) {
        const remaining = remainingOrderItems(po, [newGRN, ...goodsReceived]);
        return { ...po, status: remaining.length ? 'Pending' : 'Received' };
      }
      return po;
    }));

    // Update stock levels & log transactions for each received item
    grn.items.forEach(receivedItem => {
      const itemId = Number(receivedItem.itemId);
      const qty = Number(receivedItem.quantityReceived);

      setItems(prev => prev.map(item => {
        if (item.id === itemId) {
          return { ...item, quantity: item.quantity + qty };
        }
        return item;
      }));

      // Log transaction
      addStockTransaction({
        itemId,
        type: 'Stock In',
        quantity: qty,
        reference: grnNumber,
        remarks: `Received via PO: ${grn.poNumber}. Condition: ${receivedItem.condition}. ${receivedItem.remarks || ''}`
      }, false);
    });
  };

  // 5. Stock Transactions (Manual Entry)
  const addStockTransaction = (tx, adjustBalance = true) => {

    const qty = Number(tx.quantity);
    const newTx = {
      itemId: Number(tx.itemId),
      type: tx.type,
      quantity: qty,
      date: new Date().toISOString(),
      reference: tx.reference || 'Manual Entry',
      remarks: tx.remarks || ''
    };
    
    setStockTransactions(prev => [{ ...newTx, id: prev.reduce((max, row) => Math.max(max, row.id), 0) + 1 }, ...prev]);

    // Update stock quantity for Manual Stock Operations
    if (adjustBalance) {
      setItems(prev => prev.map(item => item.id === newTx.itemId
        ? { ...item, quantity: Math.max(0, item.quantity + qty) }
        : item));
    }
  };

  // 6. Material Requirements
  const addMaterialRequirement = (req) => {
    const newId = materialRequirements.length > 0 ? Math.max(...materialRequirements.map(r => r.id)) + 1 : 1;
    const item = items.find(i => i.id === Number(req.itemId));
    const available = item ? item.quantity : 0;
    const requested = Number(req.requestedQuantity);
    const shortage = Math.max(0, requested - available);

    const newReq = {
      id: newId,
      labId: Number(req.labId),
      itemId: Number(req.itemId),
      requestedQuantity: requested,
      availableQuantity: available,
      shortage,
      priority: req.priority || 'Medium',
      requiredDate: req.requiredDate,
      status: 'Pending'
    };
    setMaterialRequirements(prev => [newReq, ...prev]);
  };

  const updateMaterialRequirementStatus = (id, newStatus) => {
    const req = materialRequirements.find(entry => entry.id === id);
    if (!req || req.status !== 'Pending') return false;
    if (newStatus === 'Fulfilled') {
      const item = items.find(row => row.id === req.itemId);
      if (!item || item.quantity < req.requestedQuantity) return false;
      const lab = laboratories.find(entry => entry.id === req.labId);
      addStockTransaction({
        itemId: req.itemId,
        type: 'Stock Out',
        quantity: -req.requestedQuantity,
        reference: `Req-Fulfill-${id}`,
        remarks: `Fulfilled material request for ${lab?.name || 'Lab'}`
      });
    }
    setMaterialRequirements(prev => prev.map(entry => entry.id === id ? { ...entry, status: newStatus } : entry));
    return true;
  };

  // 7. Material Supply Log (Manual Restock details)
  const addMaterialSupply = (supply) => {
    const newId = supplies.length > 0 ? Math.max(...supplies.map(s => s.id)) + 1 : 1;
    const cost = Number(supply.purchaseCost) || 0;
    const qty = Number(supply.quantity) || 0;
    
    const newSupply = {
      ...supply,
      id: newId,
      quantity: qty,
      purchaseCost: cost,
      supplyDate: supply.supplyDate || new Date().toISOString().split('T')[0],
      deliveryStatus: supply.deliveryStatus || 'Delivered',
      paymentStatus: supply.paymentStatus || 'Pending'
    };

    setSupplies(prev => [newSupply, ...prev]);

    // If delivered, automatically add to inventory
    if (newSupply.deliveryStatus === 'Delivered') {
      addStockTransaction({
        itemId: Number(supply.itemId),
        type: 'Stock In',
        quantity: qty,
        reference: `Supply-INV-${supply.invoiceNumber || newId}`,
        remarks: `Delivered supply log by ${suppliers.find(s => s.id === Number(supply.supplierId))?.name || 'Supplier'}`
      });
    }

    // Add invoice payment tracker if pending/unpaid
    const newPayId = payments.length > 0 ? Math.max(...payments.map(p => p.id)) + 1 : 1;
    const newPayment = {
      id: newPayId,
      supplierId: Number(supply.supplierId),
      invoiceNumber: supply.invoiceNumber || `INV-SUPPLY-${newId}`,
      amount: cost,
      paidAmount: supply.paymentStatus === 'Paid' ? cost : 0,
      balance: supply.paymentStatus === 'Paid' ? 0 : cost,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
      paymentMethod: supply.paymentStatus === 'Paid' ? 'Bank Transfer' : 'N/A',
      paymentStatus: supply.paymentStatus
    };
    setPayments(prev => [newPayment, ...prev]);

    if (supply.paymentStatus !== 'Paid') {
      updateSupplierOutstanding(Number(supply.supplierId), cost);
    }
  };

  // 8. Log Supplier Payments
  const addPayment = (payment) => {
    const amt = Number(payment.amountPaid) || 0;
    
    setPayments(prev => prev.map(p => {
      if (p.invoiceNumber === payment.invoiceNumber) {
        const newPaidAmount = p.paidAmount + amt;
        const newBalance = Math.max(0, p.amount - newPaidAmount);
        let newStatus = 'Unpaid';
        if (newBalance === 0) newStatus = 'Paid';
        else if (newPaidAmount > 0) newStatus = 'Partially Paid';

        // Deduct from supplier outstanding amount
        updateSupplierOutstanding(p.supplierId, -amt);

        return {
          ...p,
          paidAmount: newPaidAmount,
          balance: newBalance,
          paymentMethod: payment.paymentMethod,
          paymentStatus: newStatus
        };
      }
      return p;
    }));
  };

  // 9. Laboratories CRUD
  const addLab = (lab) => {
    const newId = laboratories.length > 0 ? Math.max(...laboratories.map(l => l.id)) + 1 : 1;
    setLaboratories(prev => [...prev, { ...lab, id: newId, status: 'Active' }]);
  };

  const updateLab = (id, updatedFields) => {
    setLaboratories(prev => prev.map(l => l.id === id ? { ...l, ...updatedFields } : l));
  };

  const deleteLab = (id) => {
    setLaboratories(prev => prev.filter(l => l.id !== id));
  };

  return (
    <InventoryContext.Provider value={{
      items, addItem, updateItem, deleteItem,
      suppliers, addSupplier, updateSupplier, deleteSupplier,
      purchaseOrders, addPurchaseOrder,
      goodsReceived, receiveGoods,
      supplies, addMaterialSupply,
      stockTransactions, addStockTransaction,
      laboratories, addLab, updateLab, deleteLab,
      materialRequirements, addMaterialRequirement, updateMaterialRequirementStatus,
      payments, addPayment,
      settings, setSettings, snapshot,
      notifications
    }}>
      {saveError ? <p role="alert">{saveError}</p> : <>
        {saving && <p role="status">Saving inventory?</p>}
        <fieldset disabled={saving} className="min-w-0">{children}</fieldset>
      </>}
    </InventoryContext.Provider>
  );
};
