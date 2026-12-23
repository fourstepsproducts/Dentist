const express = require('express');
const router = express.Router();
const {
  getDiagnosesByPatient,
  getCheckedInAppointments,
  openCheckedInVisit,
  createDiagnosis,
  logChiefComplaint,
  logTreatmentRecord,
  getDiagnosisById,
  deleteDiagnosis,
} = require('../controllers/diagnosisController');
const { protect, requirePermission } = require('../middleware/authMiddleware');

// All diagnosis endpoints require a valid auth token
router.use(protect);
router.get('/checked-in', requirePermission('Treatment Records'), getCheckedInAppointments);
router.post('/checked-in/:id/open', requirePermission('Treatment Records'), openCheckedInVisit);

// POST /api/diagnoses/complaint  →  log/update chief complaint for a specific visit
router.post('/complaint', requirePermission('Clinical Visits', 'Appointments'), logChiefComplaint);

// POST /api/diagnoses/treatment  →  log/update diagnosis and treatment record for a specific visit
router.post('/treatment', requirePermission('Treatment Records', 'Clinical Visits'), logTreatmentRecord);

// GET /api/diagnoses?patientId=xxx  →  all visits for a patient
// POST /api/diagnoses               →  create a new visit record
router.route('/')
  .get(requirePermission('Clinical Visits', 'Treatment Records', 'Patient Records'), getDiagnosesByPatient)
  .post(requirePermission('Clinical Visits', 'Treatment Records'), createDiagnosis);

// GET /api/diagnoses/:id     →  single visit record detail
// DELETE /api/diagnoses/:id  →  delete visit record
router.route('/:id')
  .get(requirePermission('Clinical Visits', 'Treatment Records', 'Patient Records'), getDiagnosisById)
  .delete(requirePermission('Clinical Visits', 'Treatment Records'), deleteDiagnosis);


module.exports = router;
