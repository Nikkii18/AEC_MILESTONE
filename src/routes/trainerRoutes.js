const express = require('express');
const trainerController = require('../controllers/trainerController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');
const {
  createTrainerProfileValidator,
  createWorkoutValidator,
  mongoIdValidator,
  paginationValidator,
} = require('../validators/index');

const router = express.Router();

// Trainer Profile Routes
router.post(
  '/profile',
  authenticate,
  authorize('trainer'),
  createTrainerProfileValidator,
  handleValidationErrors,
  trainerController.createTrainerProfile
);

router.get(
  '/profile/:trainerId',
  mongoIdValidator,
  handleValidationErrors,
  trainerController.getTrainerProfile
);

router.put(
  '/profile',
  authenticate,
  authorize('trainer'),
  createTrainerProfileValidator,
  handleValidationErrors,
  trainerController.updateTrainerProfile
);

router.get(
  '/',
  paginationValidator,
  handleValidationErrors,
  trainerController.getAllTrainers
);

// Member Assignment Routes
router.post(
  '/assign-member',
  authenticate,
  authorize('trainer'),
  trainerController.assignMemberToTrainer
);

router.delete(
  '/remove-member/:memberId',
  authenticate,
  authorize('trainer'),
  mongoIdValidator,
  handleValidationErrors,
  trainerController.removeMemberFromTrainer
);

// Workout Routes
router.post(
  '/workouts',
  authenticate,
  authorize('trainer'),
  createWorkoutValidator,
  handleValidationErrors,
  trainerController.createWorkout
);

router.get(
  '/workouts',
  authenticate,
  authorize('member'),
  paginationValidator,
  handleValidationErrors,
  trainerController.getMemberWorkouts
);

router.get(
  '/my-members-workouts',
  authenticate,
  authorize('trainer'),
  paginationValidator,
  handleValidationErrors,
  trainerController.getTrainerMembersWorkouts
);

router.put(
  '/workouts/:workoutId',
  authenticate,
  authorize('trainer'),
  mongoIdValidator,
  handleValidationErrors,
  trainerController.updateWorkout
);

router.post(
  '/workouts/:workoutId/complete',
  authenticate,
  authorize('trainer'),
  mongoIdValidator,
  handleValidationErrors,
  trainerController.completeWorkoutSession
);

router.delete(
  '/workouts/:workoutId',
  authenticate,
  authorize('trainer'),
  mongoIdValidator,
  handleValidationErrors,
  trainerController.deleteWorkout
);

module.exports = router;
