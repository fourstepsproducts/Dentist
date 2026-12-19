const express = require('express');
const mongoose = require('mongoose');
const { protect, requirePermission } = require('../middleware/authMiddleware');

const collections = ['items', 'suppliers', 'purchaseOrders', 'goodsReceived', 'supplies', 'stockTransactions',
  'laboratories', 'materialRequirements', 'payments'];
const Inventory = mongoose.model('ClinicInventory', new mongoose.Schema({
  _id: String,
  revision: Number,
  data: mongoose.Schema.Types.Mixed
}, { minimize: false }));

const router = express.Router();
router.use(protect, (req, res, next) => req.user.role.toLowerCase() === 'inventory'
  ? next() : requirePermission('Inventory')(req, res, next));

router.get('/', async (req, res) => {
  const state = await Inventory.findById('clinic').lean();
  res.set('Cache-Control', 'no-store').json(state || { revision: 0, data: null });
});

router.put('/', async (req, res) => {
  const { revision, data } = req.body;
  if (!Number.isSafeInteger(revision) || revision < 0 || !data?.settings ||
      !collections.every(key => Array.isArray(data[key]))) return res.sendStatus(400);
  try {
    const state = await Inventory.findOneAndUpdate({ _id: 'clinic', revision },
      { $set: { data }, $inc: { revision: 1 } }, { upsert: revision === 0, returnDocument: 'after', projection: { revision: 1 } });
    if (!state) return res.sendStatus(409);
    res.json({ revision: state.revision });
  } catch (error) {
    if (error.code === 11000) return res.sendStatus(409);
    throw error;
  }
});

module.exports = router;
