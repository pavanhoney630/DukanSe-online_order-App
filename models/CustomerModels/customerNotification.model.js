const mongoose = require("mongoose");
 
const customerNotificationSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CustomerAuth",
    required: true
  },
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  message: { 
    type: String, 
    required: true,
    trim: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order"
  },
  type: {
    type: String,
    enum: ["ORDER", "PAYMENT", "COMPLAINT", "GULLAK", "CANCEL", "DELIVERY", "SYSTEM"],
    default: "ORDER",
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  metadata: {  // For additional data like referral amounts, etc.
    type: Object,
    default: {}
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
 
module.exports = mongoose.model("CustomerNotification", customerNotificationSchema);
 