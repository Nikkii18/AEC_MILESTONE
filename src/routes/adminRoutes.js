const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');
const {
  mongoIdValidator,
  paginationValidator,
} = require('../validators/index');

const router = express.Router();

// User Management Routes
router.get(
  '/users',
  authenticate,
  authorize('admin'),
  paginationValidator,
  handleValidationErrors,
  adminController.getAllUsers
);

router.get(
  '/users/:userId',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  adminController.getUserById
);

router.put(
  '/users/:userId',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  adminController.updateUser
);

router.post(
  '/users/:userId/toggle-status',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  adminController.toggleUserStatus
);

router.delete(
  '/users/:userId',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  adminController.deleteUser
);

// Dashboard & Statistics Routes
router.get(
  '/dashboard/stats',
  authenticate,
  authorize('admin'),
  adminController.getDashboardStats
);

// Report Routes
router.get(
  '/reports/revenue',
  authenticate,
  authorize('admin'),
  adminController.getRevenueReport
);

router.get(
  '/reports/attendance',
  authenticate,
  authorize('admin'),
  paginationValidator,
  handleValidationErrors,
  adminController.getAttendanceReport
);

router.get(
  '/reports/membership',
  authenticate,
  authorize('admin'),
  paginationValidator,
  handleValidationErrors,
  adminController.getMembershipReport
);

// Data Export Routes
router.get(
  '/export/:dataType',
  authenticate,
  authorize('admin'),
  adminController.exportData
);

module.exports = router;
