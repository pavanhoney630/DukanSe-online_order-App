const mongoose = require('mongoose');
 
const ticketSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    unique: true,
    required: true,
  },
  issue: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    trim: true,
    // required: true,
  },
  status: {
    type: String,
    enum: ['Ongoing', 'Solved'],
    default: 'Ongoing',
  },
 
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    // required: true,
    ref: 'CustomerAuth'  
  },
  
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ShopAuth',  
    required: true
  },
  
  userType: {
    type: String,
    enum: ['Customer', 'Shop'],  
  },
  

  store: {
    type: String,
  },
 
  ownerName: {
    type: String,
  },
 
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminAuth',
    required: true,
  }
}, { timestamps: true });
 
module.exports = mongoose.model('SupportTicket', ticketSchema);
 