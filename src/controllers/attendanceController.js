const { Attendance, MonthlyAttendanceReport } = require('../models/Attendance');
const { MemberSubscription } = require('../models/Membership');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, getPaginationParams, calculateAttendancePercentage } = require('../utils/tokenUtils');

// Check-in member
const checkIn = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Check if member has active subscription
  const subscription = await MemberSubscription.findOne({
    memberId,
    status: 'active',
    expiryDate: { $gt: new Date() },
  });

  if (!subscription) {
    return res.status(403).json(
      formatResponse(false, 'Active subscription required for check-in', null, 'NO_ACTIVE_SUBSCRIPTION')
    );
  }

  // Check if already checked in today
  const existingAttendance = await Attendance.findOne({
    memberId,
    date: today,
  });

  if (existingAttendance) {
    return res.status(400).json(
      formatResponse(false, 'Already checked in today', null, 'ALREADY_CHECKED_IN')
    );
  }

  // Create attendance record
  const attendance = new Attendance({
    memberId,
    checkInTime: new Date(),
    date: today,
    status: 'checked-in',
  });

  await attendance.save();

  res.status(201).json(
    formatResponse(true, 'Check-in successful', {
      attendance,
      message: 'Welcome to the gym!',
    })
  );
});

// Check-out member
const checkOut = asyncHandler(async (req, res) => {
  const { attendanceId } = req.params;
  const memberId = req.user.userId;

  const attendance = await Attendance.findOne({
    _id: attendanceId,
    memberId,
  });

  if (!attendance) {
    return res.status(404).json(
      formatResponse(false, 'Attendance record not found', null, 'ATTENDANCE_NOT_FOUND')
    );
  }

  if (attendance.status === 'checked-out') {
    return res.status(400).json(
      formatResponse(false, 'Already checked out', null, 'ALREADY_CHECKED_OUT')
    );
  }

  attendance.checkOutTime = new Date();
  attendance.status = 'checked-out';

  // Calculate duration (already calculated in pre-save hook)
  await attendance.save();

  res.json(
    formatResponse(true, 'Check-out successful', {
      attendance,
      duration: `${attendance.duration} minutes`,
    })
  );
});

// Get attendance history
const getAttendanceHistory = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { startDate, endDate, status } = req.query;

  const query = { memberId };

  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      query.date.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date.$lte = end;
    }
  }

  if (status) {
    query.status = status;
  }

  const records = await Attendance.find(query)
    .skip(skip)
    .limit(limit)
    .sort({ date: -1 });

  const total = await Attendance.countDocuments(query);

  res.json(
    formatResponse(true, 'Attendance history retrieved', {
      records,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Get attendance statistics
const getAttendanceStats = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const { startDate, endDate } = req.query;

  const query = { memberId };

  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      query.date.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date.$lte = end;
    }
  }

  const records = await Attendance.find(query);

  const stats = {
    totalVisits: records.length,
    checkedIn: records.filter((r) => r.status === 'checked-in').length,
    checkedOut: records.filter((r) => r.status === 'checked-out').length,
    totalDuration: records.reduce((sum, r) => sum + (r.duration || 0), 0),
    averageDuration: records.length > 0 
      ? Math.round(records.reduce((sum, r) => sum + (r.duration || 0), 0) / records.length) 
      : 0,
    lastVisit: records.length > 0 ? records[0].date : null,
  };

  res.json(formatResponse(true, 'Attendance statistics retrieved', { stats }));
});

// Generate monthly attendance report (Admin/Trainer)
const generateMonthlyReport = asyncHandler(async (req, res) => {
  const { memberId, month, year } = req.params;

  // Get all attendance records for the month
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  const records = await Attendance.find({
    memberId,
    date: {
      $gte: firstDay,
      $lte: lastDay,
    },
  });

  // Check subscription status
  const subscription = await MemberSubscription.findOne({
    memberId,
  }).sort({ createdAt: -1 });

  const presentDays = records.filter((r) => r.status === 'checked-out').length;
  const totalDays = records.length;
  const averageDuration =
    totalDays > 0
      ? Math.round(records.reduce((sum, r) => sum + (r.duration || 0), 0) / totalDays)
      : 0;

  // Check if already exists
  let report = await MonthlyAttendanceReport.findOne({
    memberId,
    month,
    year,
  });

  if (!report) {
    report = new MonthlyAttendanceReport({
      memberId,
      month,
      year,
      totalDays,
      presentDays,
      absentDays: totalDays - presentDays,
      averageDurationMinutes: averageDuration,
      attendancePercentage: calculateAttendancePercentage(presentDays, totalDays),
      attendanceRecords: records.map((r) => r._id),
      subscriptionActive: subscription?.status === 'active',
    });

    await report.save();
  }

  res.json(formatResponse(true, 'Monthly attendance report generated', { report }));
});

// Get all member attendance (Admin only)
const getAllMembersAttendance = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { date, status } = req.query;

  const query = {};

  if (date) {
    const selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);
    const nextDate = new Date(selectedDate);
    nextDate.setDate(nextDate.getDate() + 1);

    query.date = {
      $gte: selectedDate,
      $lt: nextDate,
    };
  }

  if (status) {
    query.status = status;
  }

  const records = await Attendance.find(query)
    .skip(skip)
    .limit(limit)
    .populate('memberId', 'firstName lastName email')
    .sort({ date: -1 });

  const total = await Attendance.countDocuments(query);

  res.json(
    formatResponse(true, 'All attendance records retrieved', {
      records,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Get active members (Admin/Trainer)
const getActiveMembers = asyncHandler(async (req, res) => {
  const today = new Date();

  const members = await User.aggregate([
    {
      $match: { role: 'member' },
    },
    {
      $lookup: {
        from: 'membersubscriptions',
        localField: '_id',
        foreignField: 'memberId',
        as: 'subscriptions',
      },
    },
    {
      $match: {
        'subscriptions.status': 'active',
        'subscriptions.expiryDate': { $gt: today },
      },
    },
    {
      $lookup: {
        from: 'attendances',
        localField: '_id',
        foreignField: 'memberId',
        as: 'today_attendance',
        pipeline: [
          {
            $match: {
              date: {
                $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
                $lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
              },
            },
          },
        ],
      },
    },
    {
      $project: {
        _id: 1,
        firstName: 1,
        lastName: 1,
        email: 1,
        phone: 1,
        currentStatus: {
          $cond: [
            {
              $and: [
                { $gt: [{ $size: '$today_attendance' }, 0] },
                { $eq: [{ $arrayElemAt: ['$today_attendance.status', 0] }, 'checked-in'] },
              ],
            },
            'checked-in',
            'not-checked-in',
          ],
        },
      },
    },
  ]);

  res.json(
    formatResponse(true, 'Active members retrieved', {
      members,
      count: members.length,
    })
  );
});

module.exports = {
  checkIn,
  checkOut,
  getAttendanceHistory,
  getAttendanceStats,
  generateMonthlyReport,
  getAllMembersAttendance,
  getActiveMembers,
};
