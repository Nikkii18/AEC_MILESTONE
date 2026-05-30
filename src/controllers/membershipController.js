const { MembershipPlan, MemberSubscription } = require('../models/Membership');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, getPaginationParams, getSubscriptionStatus } = require('../utils/tokenUtils');

// Create membership plan (Admin only)
const createMembershipPlan = asyncHandler(async (req, res) => {
  const { planName, description, price, duration, features, discount, maxMembers } = req.body;

  // Check if plan already exists
  const existingPlan = await MembershipPlan.findOne({ planName });
  if (existingPlan) {
    return res.status(400).json(
      formatResponse(false, 'Plan with this name already exists', null, 'PLAN_EXISTS')
    );
  }

  const plan = new MembershipPlan({
    planName,
    description,
    price,
    duration,
    features: features || [],
    discount: discount || { percentage: 0 },
    maxMembers,
    status: 'active',
  });

  await plan.save();

  res.status(201).json(
    formatResponse(true, 'Membership plan created successfully', { plan })
  );
});

// Get all membership plans
const getAllMembershipPlans = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query.page, req.query.limit);
  const { status = 'active' } = req.query;

  const query = {};
  if (status) {
    query.status = status;
  }

  const plans = await MembershipPlan.find(query)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await MembershipPlan.countDocuments(query);

  res.json(
    formatResponse(true, 'Membership plans retrieved', {
      plans,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  );
});

// Get membership plan by ID
const getMembershipPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const plan = await MembershipPlan.findById(id);

  if (!plan) {
    return res.status(404).json(
      formatResponse(false, 'Membership plan not found', null, 'PLAN_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Membership plan retrieved', { plan }));
});

// Update membership plan (Admin only)
const updateMembershipPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { planName, description, price, duration, features, status, discount, maxMembers } =
    req.body;

  const plan = await MembershipPlan.findByIdAndUpdate(
    id,
    {
      planName,
      description,
      price,
      duration,
      features,
      status,
      discount,
      maxMembers,
    },
    { new: true, runValidators: true }
  );

  if (!plan) {
    return res.status(404).json(
      formatResponse(false, 'Membership plan not found', null, 'PLAN_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Membership plan updated successfully', { plan }));
});

// Delete membership plan (Admin only)
const deleteMembershipPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const plan = await MembershipPlan.findByIdAndDelete(id);

  if (!plan) {
    return res.status(404).json(
      formatResponse(false, 'Membership plan not found', null, 'PLAN_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Membership plan deleted successfully'));
});

// Subscribe to membership plan
const subscribeMembershipPlan = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const { planId } = req.body;

  // Check if member exists and is not expired
  const member = await User.findById(memberId);
  if (!member || member.role !== 'member') {
    return res.status(404).json(
      formatResponse(false, 'Member not found', null, 'MEMBER_NOT_FOUND')
    );
  }

  // Check if plan exists
  const plan = await MembershipPlan.findById(planId);
  if (!plan) {
    return res.status(404).json(
      formatResponse(false, 'Membership plan not found', null, 'PLAN_NOT_FOUND')
    );
  }

  // Check for active subscription
  const activeSubscription = await MemberSubscription.findOne({
    memberId,
    status: { $in: ['active', 'pending'] },
  });

  if (activeSubscription) {
    return res.status(400).json(
      formatResponse(false, 'Member already has an active subscription', null, 'ACTIVE_SUBSCRIPTION_EXISTS')
    );
  }

  // Calculate final amount
  const discountAmount = (plan.price.amount * (plan.discount?.percentage || 0)) / 100;
  const finalAmount = plan.price.amount - discountAmount;

  // Calculate expiry date based on plan duration
  const startDate = new Date();
  const expiryDate = new Date(startDate);
  
  const { value: durationValue, unit: durationUnit } = plan.duration;
  if (durationUnit === 'days') {
    expiryDate.setDate(expiryDate.getDate() + durationValue);
  } else if (durationUnit === 'months') {
    expiryDate.setMonth(expiryDate.getMonth() + durationValue);
  } else if (durationUnit === 'years') {
    expiryDate.setFullYear(expiryDate.getFullYear() + durationValue);
  }

  // Create subscription
  const subscription = new MemberSubscription({
    memberId,
    planId,
    startDate,
    expiryDate,
    status: 'pending',
    paymentStatus: 'pending',
    price: {
      amount: plan.price.amount,
      currency: plan.price.currency,
      discount: discountAmount,
      finalAmount,
    },
    autoRenewal: true,
  });

  await subscription.save();

  res.status(201).json(
    formatResponse(true, 'Subscription created successfully', { subscription })
  );
});

// Activate subscription (Admin after payment)
const activateSubscription = asyncHandler(async (req, res) => {
  const { subscriptionId } = req.params;

  const subscription = await MemberSubscription.findByIdAndUpdate(
    subscriptionId,
    {
      status: 'active',
      paymentStatus: 'completed',
    },
    { new: true }
  );

  if (!subscription) {
    return res.status(404).json(
      formatResponse(false, 'Subscription not found', null, 'SUBSCRIPTION_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Subscription activated successfully', { subscription }));
});

// Get member subscription
const getSubscription = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;

  const subscription = await MemberSubscription.findOne({ memberId })
    .populate('planId', 'planName price duration features')
    .populate('memberId', 'firstName lastName email phone');

  if (!subscription) {
    return res.status(404).json(
      formatResponse(false, 'No subscription found', null, 'SUBSCRIPTION_NOT_FOUND')
    );
  }

  const subscriptionStatus = getSubscriptionStatus(subscription.expiryDate);

  res.json(
    formatResponse(true, 'Subscription retrieved', {
      subscription,
      status: subscriptionStatus,
    })
  );
});

// Renew subscription
const renewSubscription = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;

  const subscription = await MemberSubscription.findOne({ memberId });

  if (!subscription) {
    return res.status(404).json(
      formatResponse(false, 'No subscription found', null, 'SUBSCRIPTION_NOT_FOUND')
    );
  }

  // Create new subscription
  const plan = await MembershipPlan.findById(subscription.planId);

  const discountAmount = (plan.price.amount * (plan.discount?.percentage || 0)) / 100;
  const finalAmount = plan.price.amount - discountAmount;

  const newSubscription = new MemberSubscription({
    memberId,
    planId: subscription.planId,
    startDate: new Date(),
    status: 'active',
    paymentStatus: 'completed',
    price: {
      amount: plan.price.amount,
      currency: plan.price.currency,
      discount: discountAmount,
      finalAmount,
    },
    autoRenewal: true,
  });

  await newSubscription.save();

  // Mark old subscription as expired
  subscription.status = 'expired';
  await subscription.save();

  res.status(201).json(
    formatResponse(true, 'Subscription renewed successfully', { subscription: newSubscription })
  );
});

// Cancel subscription
const cancelSubscription = asyncHandler(async (req, res) => {
  const memberId = req.user.userId;
  const { reason } = req.body;

  const subscription = await MemberSubscription.findOne({ memberId });

  if (!subscription) {
    return res.status(404).json(
      formatResponse(false, 'No subscription found', null, 'SUBSCRIPTION_NOT_FOUND')
    );
  }

  subscription.status = 'cancelled';
  subscription.cancellationReason = reason;
  subscription.cancelledAt = new Date();

  await subscription.save();

  res.json(formatResponse(true, 'Subscription cancelled successfully'));
});

module.exports = {
  createMembershipPlan,
  getAllMembershipPlans,
  getMembershipPlan,
  updateMembershipPlan,
  deleteMembershipPlan,
  subscribeMembershipPlan,
  activateSubscription,
  getSubscription,
  renewSubscription,
  cancelSubscription,
};
