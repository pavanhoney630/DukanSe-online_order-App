const socketio = require('socket.io');
const Message = require('../models/AdminModels/supportMessage.model'); // You need to create this
const SupportTicket = require('../models/AdminModels/ticket.model'); // Already exists
 
let io;
 
const initializeSocket = (server) => {
  io = socketio(server, {
    cors: {
      origin: ['http://localhost:5173'], // Change in production
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });
 
  io.on('connection', (socket) => {
    console.log(`✅ [Connected] Socket ID: ${socket.id}`);
 
    socket.onAny((event, ...args) => {
      console.log(`📡 EVENT: ${event}`, args);
    });
 
    /**
     * 🔹 Join a support ticket room
     */
    socket.on('joinRoom', async ({ ticketId, userId, userType }) => {
      if (!ticketId || !userId || !userType) {
        return socket.emit('error', {
          message: 'Missing ticketId, userId, or userType',
        });
      }
 
      socket.join(ticketId);
      console.log(`📥 [JoinRoom] ${userType} (${userId}) joined ${ticketId}`);
 
      try {
        await Message.updateMany(
          { ticketId, receiverId: userId, read: false },
          { $set: { read: true } }
        );
 
        socket.emit('joinedRoom', { success: true, ticketId });
      } catch (err) {
        console.error('❌ Error marking messages as read:', err);
      }
    });
 
    /**
     * 🔹 Send message in a ticket room
     */
    socket.on('sendMessage', async ({ ticketId, senderId, senderType, content }) => {
  try {
    if (!ticketId || !senderId || !senderType || !content) {
      return socket.emit('error', {
        message: 'Missing required fields for message',
      });
    }
 
    // ticketId here should be the _id of the ticket
    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket) {
      return socket.emit('error', { message: 'Ticket not found' });
    }
 
    // Determine receiver info
    let receiverId, receiverType;
 
   if (senderType === 'Admin') {
  // Admin is sending → send to seller or customer
  if (ticket.userType === 'Shop') {
    receiverId = ticket.shopId;   // ✅ Seller's shopId
    receiverType = 'Shop';
  } else {
    receiverId = ticket.customerId;   // ✅ Normal customer tickets
    receiverType = 'Customer';
  }
} else {
  // Seller or Customer sending → send to Admin
  receiverId = ticket.adminId;
  receiverType = 'Admin';
}
 
 
    const newMessage = new Message({
      ticketId: ticket._id, // store _id for relationship
      senderId,
      senderType,
      receiverId,
      receiverType,
      content,
      read: false,
    });
 
    const savedMessage = await newMessage.save();
 
    // Emit to the room named after the _id
    io.to(ticket._id.toString()).emit('receiveMessage', savedMessage);
 
    console.log(`📤 [Message Sent] Ticket: ${ticket._id}`, savedMessage);
  } catch (err) {
    console.error('❌ Failed to send message:', err);
    socket.emit('error', { message: 'Failed to send message' });
  }
});
 
 
 
    /**
     * 🔹 Mark all unread messages as read for a user
     */
    socket.on('markMessagesAsRead', async ({ ticketId, readerId }) => {
      try {
        await Message.updateMany(
          { ticketId, receiverId: readerId, read: false },
          { $set: { read: true } }
        );
 
        socket.emit('messagesMarkedRead', { ticketId });
        console.log(`✅ [Read Status Updated] For Ticket: ${ticketId}, User: ${readerId}`);
      } catch (error) {
        console.error('❌ Error marking messages as read:', error);
      }
    });
 
    /**
     * 🔹 Disconnect handler
     */
    socket.on('disconnect', () => {
      console.log(`❌ [Disconnected] Socket ID: ${socket.id}`);
    });
  });
 
  return io;
};
 
module.exports = {
  initializeSocket,
  getIO: () => io,
};
 