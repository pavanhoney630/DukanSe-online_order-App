const mongoose = require("mongoose");
 
const shopNotificationSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ShopAuth",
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
  metadata: {  
    type: Object,
    default: {}
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
 
module.exports = mongoose.model("ShopNotification", shopNotificationSchema);