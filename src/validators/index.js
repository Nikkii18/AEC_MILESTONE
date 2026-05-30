const { body, param, query } = require('express-validator');

// Authentication validators
const registerValidator = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2 })
    .withMessage('First name must be at least 2 characters'),
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2 })
    .withMessage('Last name must be at least 2 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Invalid email format')
    .normalizeEmail(),
  body('phone')
    .matches(/^\d{10}$/)
    .withMessage('Phone number must be exactly 10 digits'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and numbers'),
  body('role')
    .optional()
    .isIn(['admin', 'trainer', 'member'])
    .withMessage('Invalid role'),
];

const loginValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

// Membership validators
const createMembershipPlanValidator = [
  body('planName')
    .trim()
    .notEmpty()
    .withMessage('Plan name is required')
    .isLength({ min: 3 })
    .withMessage('Plan name must be at least 3 characters'),
  body('price.amount')
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number'),
  body('price.currency')
    .optional()
    .isIn(['USD', 'EUR', 'INR', 'GBP'])
    .withMessage('Invalid currency'),
  body('duration.value')
    .isInt({ min: 1 })
    .withMessage('Duration value must be at least 1'),
  body('duration.unit')
    .isIn(['days', 'months', 'years'])
    .withMessage('Duration unit must be days, months, or years'),
  body('features')
    .optional()
    .isArray()
    .withMessage('Features must be an array'),
];

const subscribeMembershipValidator = [
  body('planId')
    .trim()
    .notEmpty()
    .withMessage('Plan ID is required')
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid Plan ID format'),
];

// Trainer validators
const createTrainerProfileValidator = [
  body('specialization')
    .optional()
    .isArray()
    .withMessage('Specialization must be an array'),
  body('experience.years')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Years of experience must be non-negative'),
];

const createWorkoutValidator = [
  body('memberId')
    .trim()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid Member ID format'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Workout title is required'),
  body('difficulty')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced', 'expert'])
    .withMessage('Invalid difficulty level'),
  body('exercises')
    .isArray()
    .withMessage('Exercises must be an array'),
  body('exercises.*.name')
    .trim()
    .notEmpty()
    .withMessage('Exercise name is required'),
  body('schedule.startDate')
    .isISO8601()
    .withMessage('Invalid start date format'),
];

// Attendance validators
const checkInValidator = [
  body('memberId')
    .optional()
    .trim()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid Member ID format'),
];

const checkOutValidator = [
  param('attendanceId')
    .trim()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid Attendance ID format'),
];

// Common validators
const mongoIdValidator = [
  param('id')
    .trim()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid ID format'),
];

const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .trim(),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
];

module.exports = {
  registerValidator,
  loginValidator,
  createMembershipPlanValidator,
  subscribeMembershipValidator,
  createTrainerProfileValidator,
  createWorkoutValidator,
  checkInValidator,
  checkOutValidator,
  mongoIdValidator,
  paginationValidator,
};
