const User = require('../models/User');
const { MembershipPlan, MemberSubscription } = require('../models/Membership');
const { Attendance, MonthlyAttendanceReport } = require('../models/Attendance');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, getPaginationParams } = require('../utils/tokenUtils');

// Get all users
const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { role, status } = req.query;

  const query = {};

  if (role) {
    query.role = role;
  }

  if (status) {
    query.status = status;
  }

  const users = await User.find(query)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(query);

  res.json(
    formatResponse(true, 'Users retrieved', {
      users: users.map((u) => u.toJSON()),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Get user by ID
const getUserById = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'User retrieved', { user: user.toJSON() }));
});

// Update user by admin
const updateUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { firstName, lastName, email, phone, role, status, isVerified } = req.body;

  const user = await User.findByIdAndUpdate(
    userId,
    {
      firstName,
      lastName,
      email,
      phone,
      role,
      status,
      isVerified,
    },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'User updated successfully', { user: user.toJSON() }));
});

// Block/Unblock user
const toggleUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status } = req.body;

  if (!['active', 'inactive', 'blocked'].includes(status)) {
    return res.status(400).json(
      formatResponse(false, 'Invalid status value', null, 'INVALID_STATUS')
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { status },
    { new: true }
  );

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  res.json(
    formatResponse(true, `User ${status} successfully`, { user: user.toJSON() })
  );
});

// Delete user
const deleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findByIdAndDelete(userId);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  // Also delete related data
  await MemberSubscription.deleteMany({ memberId: userId });
  await Attendance.deleteMany({ memberId: userId });
  await MonthlyAttendanceReport.deleteMany({ memberId: userId });

  res.json(formatResponse(true, 'User deleted successfully'));
});

// Get dashboard statistics
const getDashboardStats = asyncHandler(async (req, res) => {
  const totalMembers = await User.countDocuments({ role: 'member' });
  const totalTrainers = await User.countDocuments({ role: 'trainer' });
  const totalAdmins = await User.countDocuments({ role: 'admin' });

  const activeMembers = await MemberSubscription.countDocuments({
    status: 'active',
    expiryDate: { $gt: new Date() },
  });

  const expiredSubscriptions = await MemberSubscription.countDocuments({
    status: 'expired',
  });

  const activePlans = await MembershipPlan.countDocuments({ status: 'active' });

  const todayAttendance = await Attendance.countDocuments({
    date: {
      $gte: new Date(new Date().setHours(0, 0, 0, 0)),
      $lt: new Date(new Date().setHours(23, 59, 59, 999)),
    },
  });

  const blockedUsers = await User.countDocuments({ status: 'blocked' });

  res.json(
    formatResponse(true, 'Dashboard statistics retrieved', {
      users: {
        totalMembers,
        totalTrainers,
        totalAdmins,
        blockedUsers,
      },
      subscriptions: {
        activeMembers,
        expiredSubscriptions,
        activePlans,
      },
      attendance: {
        todayAttendance,
      },
    })
  );
});

// Generate revenue report
const getRevenueReport = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const query = {
    paymentStatus: 'completed',
  };

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) {
      query.createdAt.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  const subscriptions = await MemberSubscription.find(query).populate('planId');

  const revenue = subscriptions.reduce((sum, sub) => sum + sub.price.finalAmount, 0);

  const byPlan = {};

  subscriptions.forEach((sub) => {
    const planName = sub.planId.planName;
    if (!byPlan[planName]) {
      byPlan[planName] = {
        count: 0,
        totalRevenue: 0,
        averageRevenue: 0,
      };
    }
    byPlan[planName].count += 1;
    byPlan[planName].totalRevenue += sub.price.finalAmount;
  });

  // Calculate averages
  Object.keys(byPlan).forEach((plan) => {
    byPlan[plan].averageRevenue = 
      byPlan[plan].totalRevenue / byPlan[plan].count;
  });

  res.json(
    formatResponse(true, 'Revenue report generated', {
      totalRevenue: revenue,
      totalSubscriptions: subscriptions.length,
      byPlan,
      period: {
        startDate,
        endDate,
      },
    })
  );
});

// Generate attendance report
const getAttendanceReport = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { startDate, endDate } = req.query;

  const query = {};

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

  const records = await Attendance.find(query)
    .skip(skip)
    .limit(limit)
    .populate('memberId', 'firstName lastName email')
    .sort({ date: -1 });

  const total = await Attendance.countDocuments(query);

  const summary = {
    totalAttendance: total,
    checkedIn: records.filter((r) => r.status === 'checked-in').length,
    checkedOut: records.filter((r) => r.status === 'checked-out').length,
    noShow: records.filter((r) => r.status === 'no-show').length,
  };

  res.json(
    formatResponse(true, 'Attendance report generated', {
      records,
      summary,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Generate membership report
const getMembershipReport = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);

  const subscriptions = await MemberSubscription.find()
    .skip(skip)
    .limit(limit)
    .populate('memberId', 'firstName lastName email phone')
    .populate('planId', 'planName price duration')
    .sort({ createdAt: -1 });

  const total = await MemberSubscription.countDocuments();

  const summary = {
    totalSubscriptions: total,
    active: await MemberSubscription.countDocuments({ status: 'active' }),
    expired: await MemberSubscription.countDocuments({ status: 'expired' }),
    cancelled: await MemberSubscription.countDocuments({ status: 'cancelled' }),
    pending: await MemberSubscription.countDocuments({ status: 'pending' }),
  };

  res.json(
    formatResponse(true, 'Membership report generated', {
      subscriptions,
      summary,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Export data (for analytics)
const exportData = asyncHandler(async (req, res) => {
  const { dataType } = req.params;

  let data = {};

  switch (dataType) {
    case 'users':
      data = await User.find().select('-password -refreshTokens');
      break;

    case 'subscriptions':
      data = await MemberSubscription.find()
        .populate('memberId')
        .populate('planId');
      break;

    case 'attendance':
      data = await Attendance.find()
        .populate('memberId');
      break;

    case 'reports':
      data = await MonthlyAttendanceReport.find()
        .populate('memberId');
      break;

    default:
      return res.status(400).json(
        formatResponse(false, 'Invalid data type', null, 'INVALID_DATA_TYPE')
      );
  }

  res.json(
    formatResponse(true, `${dataType} data exported`, {
      dataType,
      recordCount: data.length,
      data,
    })
  );
});

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  toggleUserStatus,
  deleteUser,
  getDashboardStats,
  getRevenueReport,
  getAttendanceReport,
  getMembershipReport,
  exportData,
};
