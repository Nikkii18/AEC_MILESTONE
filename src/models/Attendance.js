const mongoose = require('mongoose');

// Attendance Schema
const attendanceSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member ID is required'],
      index: true,
    },
    checkInTime: {
      type: Date,
      required: [true, 'Check-in time is required'],
    },
    checkOutTime: Date,
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: () => new Date().setHours(0, 0, 0, 0),
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ['checked-in', 'checked-out', 'no-show'],
        message: 'Status must be checked-in, checked-out, or no-show',
      },
      default: 'checked-in',
    },
    duration: {
      // Duration in minutes
      type: Number,
      default: 0,
    },
    notes: String,
    equipmentUsed: [String],
    classAttended: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
    },
    trainerNote: String,
  },
  { timestamps: true }
);

// Compound index to ensure one attendance entry per member per day
attendanceSchema.index({ memberId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ status: 1 });

// Pre-save hook to calculate duration
attendanceSchema.pre('save', function (next) {
  if (this.checkOutTime && this.checkInTime) {
    const durationMs = this.checkOutTime - this.checkInTime;
    this.duration = Math.floor(durationMs / (1000 * 60)); // Convert to minutes
  }
  next();
});

// Monthly Attendance Report Schema
const monthlyAttendanceReportSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    totalDays: {
      type: Number,
      default: 0,
    },
    presentDays: {
      type: Number,
      default: 0,
    },
    absentDays: {
      type: Number,
      default: 0,
    },
    averageDurationMinutes: {
      type: Number,
      default: 0,
    },
    attendancePercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    attendanceRecords: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Attendance',
      },
    ],
    subscriptionActive: {
      type: Boolean,
      default: true,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Compound index for unique report per member per month/year
monthlyAttendanceReportSchema.index({ memberId: 1, month: 1, year: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);
const MonthlyAttendanceReport = mongoose.model('MonthlyAttendanceReport', monthlyAttendanceReportSchema);

module.exports = {
  Attendance,
  MonthlyAttendanceReport,
};
