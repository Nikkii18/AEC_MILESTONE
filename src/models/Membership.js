const mongoose = require('mongoose');

// Membership Plan Schema
const membershipPlanSchema = new mongoose.Schema(
  {
    planName: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
      unique: true,
      minlength: [3, 'Plan name must be at least 3 characters'],
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      amount: {
        type: Number,
        required: [true, 'Price amount is required'],
        min: [0, 'Price cannot be negative'],
      },
      currency: {
        type: String,
        default: 'USD',
        enum: ['USD', 'EUR', 'INR', 'GBP'],
      },
    },
    duration: {
      value: {
        type: Number,
        required: [true, 'Duration value is required'],
        min: [1, 'Duration must be at least 1'],
      },
      unit: {
        type: String,
        enum: ['days', 'months', 'years'],
        default: 'months',
      },
    },
    features: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: 'Plan status must be active or inactive',
      },
      default: 'active',
    },
    maxMembers: {
      type: Number,
      default: null,
    },
    discount: {
      percentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      validUntil: Date,
    },
  },
  { timestamps: true }
);

// Member Subscription Schema
const memberSubscriptionSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member ID is required'],
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: [true, 'Plan ID is required'],
    },
    startDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'expired', 'cancelled', 'pending'],
        message: 'Subscription status must be active, expired, cancelled, or pending',
      },
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: {
        values: ['pending', 'completed', 'failed', 'refunded'],
        message: 'Payment status must be pending, completed, failed, or refunded',
      },
      default: 'pending',
    },
    price: {
      amount: {
        type: Number,
        required: true,
      },
      currency: {
        type: String,
        default: 'USD',
      },
      discount: {
        type: Number,
        default: 0,
      },
      finalAmount: {
        type: Number,
        required: true,
      },
    },
    transactionId: String,
    renewalDate: Date,
    autoRenewal: {
      type: Boolean,
      default: true,
    },
    cancellationReason: String,
    cancelledAt: Date,
    notes: String,
  },
  { timestamps: true }
);

// Indexes for efficient querying
memberSubscriptionSchema.index({ memberId: 1, status: 1 });
memberSubscriptionSchema.index({ expiryDate: 1 });
memberSubscriptionSchema.index({ status: 1 });

// Virtual to check if subscription is active
memberSubscriptionSchema.virtual('isActive').get(function () {
  return this.status === 'active' && this.expiryDate > new Date();
});

// Pre-save hook to set expiry date based on plan duration
memberSubscriptionSchema.pre('save', async function (next) {
  if (this.isNew) {
    const plan = await mongoose.model('MembershipPlan').findById(this.planId);
    if (plan) {
      const expiryDate = new Date(this.startDate);
      if (plan.duration.unit === 'days') {
        expiryDate.setDate(expiryDate.getDate() + plan.duration.value);
      } else if (plan.duration.unit === 'months') {
        expiryDate.setMonth(expiryDate.getMonth() + plan.duration.value);
      } else if (plan.duration.unit === 'years') {
        expiryDate.setFullYear(expiryDate.getFullYear() + plan.duration.value);
      }
      this.expiryDate = expiryDate;
    }
  }
  next();
});

const MembershipPlan = mongoose.model('MembershipPlan', membershipPlanSchema);
const MemberSubscription = mongoose.model('MemberSubscription', memberSubscriptionSchema);

module.exports = {
  MembershipPlan,
  MemberSubscription,
};
