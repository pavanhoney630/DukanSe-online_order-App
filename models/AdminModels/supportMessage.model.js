const mongoose = require('mongoose');
 
const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  senderType: {
    type: String,
    enum: ['Shop', 'Customer', 'Admin'],
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  receiverType: {
    type: String,
    enum: ['Admin', 'Shop', 'Customer'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  ticketId: {
    type: String,
    required: true,
  },
  ticketNumber:{
    type:String,
  },
  read: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });
 
module.exports = mongoose.model('Message', messageSchema);