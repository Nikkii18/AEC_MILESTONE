const { TrainerProfile, Workout } = require('../models/Trainer');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, getPaginationParams } = require('../utils/tokenUtils');

// Create trainer profile
const createTrainerProfile = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;

  // Check if trainer already has a profile
  const existingProfile = await TrainerProfile.findOne({ trainerId });

  if (existingProfile) {
    return res.status(400).json(
      formatResponse(false, 'Trainer profile already exists', null, 'PROFILE_EXISTS')
    );
  }

  const { specialization, certification, experience, hourlyRate, availability, bio } = req.body;

  const profile = new TrainerProfile({
    trainerId,
    specialization: specialization || [],
    certification: certification || [],
    experience: experience || { years: 0 },
    hourlyRate: hourlyRate || { amount: 0, currency: 'USD' },
    availability: availability || {},
    bio,
    assignedMembers: [],
  });

  await profile.save();

  res.status(201).json(
    formatResponse(true, 'Trainer profile created successfully', { profile })
  );
});

// Get trainer profile
const getTrainerProfile = asyncHandler(async (req, res) => {
  const { trainerId } = req.params;

  const profile = await TrainerProfile.findOne({ trainerId })
    .populate('trainerId', 'firstName lastName email phone profileImage')
    .populate('assignedMembers', 'firstName lastName email phone');

  if (!profile) {
    return res.status(404).json(
      formatResponse(false, 'Trainer profile not found', null, 'PROFILE_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Trainer profile retrieved', { profile }));
});

// Update trainer profile
const updateTrainerProfile = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;
  const { specialization, certification, experience, hourlyRate, availability, bio } = req.body;

  const profile = await TrainerProfile.findOneAndUpdate(
    { trainerId },
    {
      specialization,
      certification,
      experience,
      hourlyRate,
      availability,
      bio,
    },
    { new: true, runValidators: true }
  );

  if (!profile) {
    return res.status(404).json(
      formatResponse(false, 'Trainer profile not found', null, 'PROFILE_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Trainer profile updated successfully', { profile }));
});

// Get all trainers
const getAllTrainers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { specialization } = req.query;

  const query = {};

  if (specialization) {
    query.specialization = { $in: [specialization] };
  }

  const trainers = await TrainerProfile.find(query)
    .skip(skip)
    .limit(limit)
    .populate('trainerId', 'firstName lastName email phone profileImage')
    .sort({ 'rating.average': -1 });

  const total = await TrainerProfile.countDocuments(query);

  res.json(
    formatResponse(true, 'Trainers retrieved', {
      trainers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Assign member to trainer
const assignMemberToTrainer = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;
  const { memberId } = req.body;

  // Check if trainer profile exists
  const trainerProfile = await TrainerProfile.findOne({ trainerId });

  if (!trainerProfile) {
    return res.status(404).json(
      formatResponse(false, 'Trainer profile not found', null, 'PROFILE_NOT_FOUND')
    );
  }

  // Check if member exists
  const member = await User.findById(memberId);

  if (!member || member.role !== 'member') {
    return res.status(404).json(
      formatResponse(false, 'Member not found', null, 'MEMBER_NOT_FOUND')
    );
  }

  // Check if member already assigned
  if (trainerProfile.assignedMembers.includes(memberId)) {
    return res.status(400).json(
      formatResponse(false, 'Member already assigned to this trainer', null, 'MEMBER_ALREADY_ASSIGNED')
    );
  }

  trainerProfile.assignedMembers.push(memberId);
  await trainerProfile.save();

  res.json(formatResponse(true, 'Member assigned to trainer successfully', { profile: trainerProfile }));
});

// Remove member from trainer
const removeMemberFromTrainer = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;
  const { memberId } = req.params;

  const profile = await TrainerProfile.findOneAndUpdate(
    { trainerId },
    {
      $pull: { assignedMembers: memberId },
    },
    { new: true }
  );

  if (!profile) {
    return res.status(404).json(
      formatResponse(false, 'Trainer profile not found', null, 'PROFILE_NOT_FOUND')
    );
  }

  res.json(
    formatResponse(true, 'Member removed from trainer successfully', { profile })
  );
});

// Create workout plan
const createWorkout = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;
  const { memberId, title, description, difficulty, exercises, schedule, duration, goals } = req.body;

  // Check if member exists
  const member = await User.findById(memberId);

  if (!member || member.role !== 'member') {
    return res.status(404).json(
      formatResponse(false, 'Member not found', null, 'MEMBER_NOT_FOUND')
    );
  }

  const workout = new Workout({
    trainerId,
    memberId,
    title,
    description,
    difficulty: difficulty || 'beginner',
    exercises: exercises || [],
    schedule: schedule || { startDate: new Date() },
    duration,
    goals: goals || [],
    status: 'active',
    progress: {
      completedWorkouts: 0,
    },
  });

  await workout.save();

  res.status(201).json(
    formatResponse(true, 'Workout plan created successfully', { workout })
  );
});

// Get member workout plans
const getMemberWorkouts = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { status = 'active' } = req.query;

  const query = { memberId };

  if (status) {
    query.status = status;
  }

  const workouts = await Workout.find(query)
    .skip(skip)
    .limit(limit)
    .populate('trainerId', 'firstName lastName email')
    .populate('memberId', 'firstName lastName')
    .sort({ 'schedule.startDate': -1 });

  const total = await Workout.countDocuments(query);

  res.json(
    formatResponse(true, 'Member workout plans retrieved', {
      workouts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Get trainer assigned members workouts
const getTrainerMembersWorkouts = asyncHandler(async (req, res) => {
  const trainerId = req.user.userId;
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);

  const workouts = await Workout.find({ trainerId })
    .skip(skip)
    .limit(limit)
    .populate('memberId', 'firstName lastName email phone')
    .sort({ createdAt: -1 });

  const total = await Workout.countDocuments({ trainerId });

  res.json(
    formatResponse(true, 'Trainer members workout plans retrieved', {
      workouts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Update workout plan
const updateWorkout = asyncHandler(async (req, res) => {
  const { workoutId } = req.params;
  const trainerId = req.user.userId;
  const { title, description, difficulty, exercises, schedule, goals, status } = req.body;

  const workout = await Workout.findOne({
    _id: workoutId,
    trainerId,
  });

  if (!workout) {
    return res.status(404).json(
      formatResponse(false, 'Workout plan not found', null, 'WORKOUT_NOT_FOUND')
    );
  }

  if (title) workout.title = title;
  if (description) workout.description = description;
  if (difficulty) workout.difficulty = difficulty;
  if (exercises) workout.exercises = exercises;
  if (schedule) workout.schedule = schedule;
  if (goals) workout.goals = goals;
  if (status) workout.status = status;
  workout.lastUpdated = new Date();

  await workout.save();

  res.json(formatResponse(true, 'Workout plan updated successfully', { workout }));
});

// Complete workout session
const completeWorkoutSession = asyncHandler(async (req, res) => {
  const { workoutId } = req.params;
  const trainerId = req.user.userId;

  const workout = await Workout.findOne({
    _id: workoutId,
    trainerId,
  });

  if (!workout) {
    return res.status(404).json(
      formatResponse(false, 'Workout plan not found', null, 'WORKOUT_NOT_FOUND')
    );
  }

  if (workout.progress.completedWorkouts === undefined) {
    workout.progress.completedWorkouts = 0;
  }

  workout.progress.completedWorkouts += 1;
  workout.lastUpdated = new Date();

  await workout.save();

  res.json(
    formatResponse(true, 'Workout session completed', {
      workout,
      completedCount: workout.progress.completedWorkouts,
    })
  );
});

// Delete workout plan
const deleteWorkout = asyncHandler(async (req, res) => {
  const { workoutId } = req.params;
  const trainerId = req.user.userId;

  const workout = await Workout.findOneAndDelete({
    _id: workoutId,
    trainerId,
  });

  if (!workout) {
    return res.status(404).json(
      formatResponse(false, 'Workout plan not found', null, 'WORKOUT_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Workout plan deleted successfully'));
});

module.exports = {
  createTrainerProfile,
  getTrainerProfile,
  updateTrainerProfile,
  getAllTrainers,
  assignMemberToTrainer,
  removeMemberFromTrainer,
  createWorkout,
  getMemberWorkouts,
  getTrainerMembersWorkouts,
  updateWorkout,
  completeWorkoutSession,
  deleteWorkout,
};
