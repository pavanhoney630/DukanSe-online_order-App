const mongoose = require("mongoose");
 
const gullakTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Earned', 'Redeemed', 'Expired'],
    required: true,
  },
  source: {
    type: String,
    enum: ['Order', 'Pickup', 'Referral', 'Redemption', 'Expiry'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
  },
  description: String, // Human-readable reason ("1st Order", "5th Pickup Bonus", etc.)
  referenceId: {
    type: mongoose.Schema.Types.ObjectId,
    // Can reference Order, Pickup, or Referral based on source
  },
  orderId: String, // Optional quick reference
  validityDate: Date, // Only for 'earned' types
  status: {
    type: String,
    enum: ['active', 'redeemed', 'expired'],
    default: 'active'
  },
  metadata: mongoose.Schema.Types.Mixed // For any additional data
}, { timestamps: true });
 
const gullakSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CustomerAuth",
    unique: true,
    required: true,
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  pickupStats: {
    count: { type: Number, default: 0 },
    nextRewardAt: { type: Number, default: 1 } // 1 or 5
  },
  referralCode: {
    type: String,
    unique: true,
    sparse: true
  },
  transactions: [gullakTransactionSchema]
}, { timestamps: true });
 
// Indexes for better query performance
gullakSchema.index({ 'transactions.validityDate': 1 });
gullakSchema.index({ 'transactions.status': 1 });
 
module.exports = mongoose.model("Gullak", gullakSchema);
 