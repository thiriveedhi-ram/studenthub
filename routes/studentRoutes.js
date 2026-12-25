const express = require('express');
const {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getStats,
  getHealth,
} = require('../controllers/studentController');
const { readOnlyGuard } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/health', getHealth);
router.get('/stats', getStats);

router.get('/students', getStudents);
router.get('/students/:id', getStudentById);
router.post('/students', readOnlyGuard, createStudent);
router.put('/students/:id', readOnlyGuard, updateStudent);
router.delete('/students/:id', readOnlyGuard, deleteStudent);

module.exports = router;
