const express = require('express');
const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const { protect, requirePermission } = require('../middleware/authMiddleware');

const Attachment = mongoose.model('PatientAttachment', new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, maxlength: 250 },
  type: { type: String, required: true, maxlength: 80 },
  filename: { type: String, required: true, maxlength: 250 },
  uploadedBy: String,
  uploadDate: { type: Date, default: Date.now },
  contents: { type: Buffer, required: true, select: false }
}));

const router = express.Router();
router.use(protect);
router.get('/', requirePermission('Document Upload'), async (req, res) => {
  const patients = await Patient.find({ isDeleted: { $ne: true } }).select('name patientId documents').lean();
  const owners = new Map(patients.map(({ _id, name, patientId }) => [String(_id), { _id, name, patientId }]));
  const files = await Attachment.find({ patient: { $in: patients.map(p => p._id) } }).lean();
  const records = patients.flatMap(p => (p.documents || []).map(doc => ({ ...doc, patient: owners.get(String(p._id)) })));
  res.json([...records, ...files.map(file => ({ ...file, patient: owners.get(String(file.patient)) }))]);
});
router.get('/patients', requirePermission('Document Upload'), async (req, res) => {
  res.json(await Patient.find({ isDeleted: { $ne: true } }).select('name patientId phone documents').lean());
});

router.use('/:patientId', async (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.patientId) ||
      !await Patient.exists({ _id: req.params.patientId, isDeleted: { $ne: true } })) {
    return res.sendStatus(404);
  }
  next();
});

router.get('/:patientId', requirePermission('Document Upload', 'Profile'), async (req, res) => {
  res.json(await Attachment.find({ patient: req.params.patientId }).sort({ uploadDate: 1 }).lean());
});

router.post('/:patientId', requirePermission('Document Upload'), express.raw({ type: 'application/octet-stream', limit: '5mb' }), async (req, res) => {
  const { name, type, filename } = req.query;
  if (![name, type, filename].every(value => typeof value === 'string' && value.trim()) ||
      name.length > 250 || filename.length > 250 || type.length > 80 ||
      !Buffer.isBuffer(req.body) || !req.body.length) return res.sendStatus(400);
  const uploadedBy = req.user.name;
  const attachment = await Attachment.create({ patient: req.params.patientId, name, type, filename, uploadedBy, contents: req.body });
  res.status(201).json({ _id: attachment._id, name, type, filename, uploadedBy, uploadDate: attachment.uploadDate });
});

router.delete('/:patientId/:id', requirePermission('Document Upload'), async (req, res) => {
  const { patientId, id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) return res.sendStatus(404);
  const result = await Attachment.deleteOne({ _id: id, patient: patientId });
  if (!result.deletedCount) {
    const legacy = await Patient.updateOne({ _id: patientId, 'documents._id': id }, { $pull: { documents: { _id: id } } });
    if (!legacy.modifiedCount) return res.sendStatus(404);
  }
  res.sendStatus(204);
});

router.get('/:patientId/:id', requirePermission('Document Upload', 'Profile'), async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.sendStatus(404);
  const file = await Attachment.findOne({ _id: req.params.id, patient: req.params.patientId }).select('+contents');
  if (!file) return res.sendStatus(404);
  res.set({ 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff' });
  res.type('application/octet-stream').send(file.contents);
});

module.exports = router;
