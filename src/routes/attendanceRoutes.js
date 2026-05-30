const express = require('express');
const attendanceController = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');
const {
  checkInValidator,
  checkOutValidator,
  mongoIdValidator,
  paginationValidator,
} = require('../validators/index');

const router = express.Router();

// Member routes
router.post(
  '/check-in',
  authenticate,
  authorize('member'),
  checkInValidator,
  handleValidationErrors,
  attendanceController.checkIn
);

router.post(
  '/check-out/:attendanceId',
  authenticate,
  authorize('member'),
  checkOutValidator,
  handleValidationErrors,
  attendanceController.checkOut
);

router.get(
  '/history',
  authenticate,
  authorize('member'),
  paginationValidator,
  handleValidationErrors,
  attendanceController.getAttendanceHistory
);

router.get(
  '/statistics',
  authenticate,
  authorize('member'),
  attendanceController.getAttendanceStats
);

// Trainer/Admin routes
router.get(
  '/all',
  authenticate,
  authorize('admin', 'trainer'),
  paginationValidator,
  handleValidationErrors,
  attendanceController.getAllMembersAttendance
);

router.get(
  '/active-members',
  authenticate,
  authorize('admin', 'trainer'),
  attendanceController.getActiveMembers
);

// Report generation
router.get(
  '/report/:month/:year',
  authenticate,
  authorize('admin', 'trainer'),
  attendanceController.generateMonthlyReport
);

module.exports = router;
