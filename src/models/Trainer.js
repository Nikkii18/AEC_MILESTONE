const mongoose = require('mongoose');

// Trainer Profile Schema
const trainerProfileSchema = new mongoose.Schema(
  {
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer ID is required'],
      unique: true,
      index: true,
    },
    specialization: [
      {
        type: String,
        trim: true,
      },
    ],
    certification: [
      {
        name: String,
        issuer: String,
        certificationDate: Date,
        expiryDate: Date,
        certificateUrl: String,
      },
    ],
    experience: {
      years: {
        type: Number,
        default: 0,
        min: 0,
      },
      summary: String,
    },
    hourlyRate: {
      amount: {
        type: Number,
        min: 0,
      },
      currency: {
        type: String,
        default: 'USD',
      },
    },
    availability: {
      monday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      tuesday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      wednesday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      thursday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      friday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      saturday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
      sunday: {
        available: Boolean,
        startTime: String,
        endTime: String,
      },
    },
    assignedMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    bio: String,
    profileImage: String,
    rating: {
      average: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
      },
      totalReviews: {
        type: Number,
        default: 0,
      },
    },
  },
  { timestamps: true }
);

// Workout Plan Schema
const workoutSchema = new mongoose.Schema(
  {
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer ID is required'],
      index: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Workout title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: {
        values: ['beginner', 'intermediate', 'advanced', 'expert'],
        message: 'Difficulty must be beginner, intermediate, advanced, or expert',
      },
      default: 'beginner',
    },
    exercises: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        sets: {
          type: Number,
          min: 1,
        },
        reps: {
          type: Number,
          min: 1,
        },
        duration: {
          value: Number,
          unit: {
            type: String,
            enum: ['minutes', 'seconds'],
            default: 'minutes',
          },
        },
        weight: {
          value: Number,
          unit: {
            type: String,
            enum: ['kg', 'lbs'],
            default: 'kg',
          },
        },
        notes: String,
        videoUrl: String,
      },
    ],
    schedule: {
      startDate: {
        type: Date,
        required: true,
      },
      endDate: Date,
      daysPerWeek: {
        type: Number,
        min: 1,
        max: 7,
        default: 3,
      },
      scheduleDays: [
        {
          day: {
            type: String,
            enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          },
          time: String,
        },
      ],
    },
    duration: {
      estimatedMinutes: Number,
    },
    goals: [String],
    status: {
      type: String,
      enum: {
        values: ['active', 'completed', 'paused', 'cancelled'],
        message: 'Status must be active, completed, paused, or cancelled',
      },
      default: 'active',
    },
    progress: {
      completedWorkouts: {
        type: Number,
        default: 0,
      },
      totalPlannedWorkouts: Number,
    },
    notes: String,
    lastUpdated: Date,
  },
  { timestamps: true }
);

// Indexes for workout
workoutSchema.index({ trainerId: 1, memberId: 1 });
workoutSchema.index({ status: 1 });
workoutSchema.index({ 'schedule.startDate': 1 });

const TrainerProfile = mongoose.model('TrainerProfile', trainerProfileSchema);
const Workout = mongoose.model('Workout', workoutSchema);

module.exports = {
  TrainerProfile,
  Workout,
};
