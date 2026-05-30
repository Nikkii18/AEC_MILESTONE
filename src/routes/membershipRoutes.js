const express = require('express');
const membershipController = require('../controllers/membershipController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');
const {
  createMembershipPlanValidator,
  subscribeMembershipValidator,
  mongoIdValidator,
  paginationValidator,
} = require('../validators/index');

const router = express.Router();

// Membership Plan Routes
// Admin routes
router.post(
  '/plans',
  authenticate,
  authorize('admin'),
  createMembershipPlanValidator,
  handleValidationErrors,
  membershipController.createMembershipPlan
);

router.get(
  '/plans',
  paginationValidator,
  handleValidationErrors,
  membershipController.getAllMembershipPlans
);

router.get('/plans/:id', mongoIdValidator, handleValidationErrors, membershipController.getMembershipPlan);

router.put(
  '/plans/:id',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  membershipController.updateMembershipPlan
);

router.delete(
  '/plans/:id',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  membershipController.deleteMembershipPlan
);

// Member Subscription Routes
// Subscribe to plan
router.post(
  '/subscribe',
  authenticate,
  authorize('member'),
  subscribeMembershipValidator,
  handleValidationErrors,
  membershipController.subscribeMembershipPlan
);

// Get member subscription
router.get('/subscription', authenticate, authorize('member'), membershipController.getSubscription);

// Renew subscription
router.post(
  '/renew',
  authenticate,
  authorize('member'),
  membershipController.renewSubscription
);

// Cancel subscription
router.post(
  '/cancel',
  authenticate,
  authorize('member'),
  membershipController.cancelSubscription
);

// Admin activation
router.post(
  '/subscriptions/:subscriptionId/activate',
  authenticate,
  authorize('admin'),
  mongoIdValidator,
  handleValidationErrors,
  membershipController.activateSubscription
);

module.exports = router;
