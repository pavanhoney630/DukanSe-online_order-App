const Ticket = require('../../models/AdminModels/ticket.model'); // seller ticket model
const Admin = require('../../models/AdminModels/admin.model'); // for fetching adminId
const CustomerAuth = require('../../models/CustomerModels/customer.model'); // to get store and owner
const ShopAuth = require('../../models/ShopModels/shop.model');
const { generateTicketIdForCustomer } = require('../../utils/generateTickets');
const Message = require('../../models/AdminModels/supportMessage.model');
const AdminFAQ = require('../../models/AdminModels/adminFaq.model');


 
 //✅ Raise Ticket From FAQ Id
 const customerRaiseTicketFromFAQId = async (req, res) => {
  try {
    const { faqId } = req.params;
    const customerId = req.customer?._id;
    const { storeName, description: customDescription = '' } = req.body;
 
    const faq = await AdminFAQ.findById(faqId);
    if (!faq) return res.status(404).json({ success: false, message: 'FAQ not found' });
 
    const store = await ShopAuth.findOne({ shopName: storeName });
    const admin = await Admin.findOne();
    const customer = await CustomerAuth.findById(customerId).select('name');
 
    if (!store || !admin || !customer) {
      return res.status(404).json({ success: false, message: 'Required data not found' });
    }
 
    const finalDescription = faq.question === "Other Issues" ? customDescription.trim() : faq.answer;
 
    if(faq.question === "Other Issues" && !customDescription.trim()){
      return res.status(400).json({ success: false, message: 'Description is required for Other Issues' });
    }
    const existingTicket = await Ticket.findOne({
      issue: faq.question,
      shopId: store._id,
      description: finalDescription,
      status: { $ne: 'Solved' }
    });
 
    if (existingTicket) {
      return res.status(400).json({
        success: false,
        message: 'Open ticket for same issue already exists. Wait until it is resolved.'
      });
    }
 
    const ticketId = await generateTicketIdForCustomer();
 
    const ticket = await Ticket.create({
      ticketId,
      issue: faq.question,
      description: finalDescription,
      customerId: customerId,
      userType: 'CUSTOMER',
      shopId: store._id,
      store: store.shopName,
      ownerName: store.ownerName,
      adminId: admin._id
    });
 
    return res.status(201).json({ success: true, message: 'Customer Ticket raised successfully', ticket });
 
  } catch (err) {
    console.error("Customer Raise Ticket Error:", err);
    return res.status(500).json({ success: false, message: 'Failed to raise customer ticket' });
  }
};

// ✅ Get Customer Tickets
const getAllCustomerTickets = async (req, res) => {
  try {
    const customerId = req.auth?.id || req.customer?._id;
 
    if (!customerId) {
      return res.status(400).json({ success: false, message: 'Customer ID not found in request' });
    }
 
    const tickets = await Ticket.find({ customerId })
      .select('_id ticketId issue status shopId store customerId customerName createdAt updatedAt')
      .sort({ createdAt: -1 });
 
    // Remap the response so ticketId → ticketNum
    const formattedTickets = tickets.map(ticket => ({
      ...ticket.toObject(),
      ticketId: ticket.ticketId,
      issue: ticket.issue,
      status: ticket.status,
      store: ticket.store,
      ownerName: ticket.ownerName,
      date: (ticket.createdAt).toLocaleDateString('en-GB',{
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    }));
 
    return res.status(200).json({
      success: true,
      message:"All Customer Tickets fetched successfully", 
      tickets: formattedTickets 
    });
  } catch (err) {
    console.error('Customer Get Tickets Error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch Customer tickets' });
  }
};
 

//✅ Receive Message By Admin
const getTicketMessagesForCustomer = async (req, res) => {
  const { ticketId } = req.params;
  try {
    
    if (!req.customer || !req.customer._id) {
      return res.status(401).json({ success: false, message: 'Unauthorized access' });
    }
 
    const customerId = req.customer._id;
 
    // ✅ Mark all messages sent by Support to this seller in this ticket as read
    await Message.updateMany(
      {
        ticketId,
        senderType: 'Admin',
        receiverId: customerId,
        read: false,
      },
      { $set: { read: true } }
    );
 
    // ✅ Get all messages sorted
    const messages = await Message.find({ ticketId }).sort({ createdAt: 1 }).select("-__v");
 
    return res.status(200).json({ 
      success: true, 
      message:"All Messages Fetched Successfully", 
      messages 
    });
  } catch (err) {
    console.error('Get Messages Error:', err);
    return res.status(500).json({success:false, message: `Failed to fetch messages  for ${ticketId}` });
  }
}

// ✅ Send a new message in a ticket thread
const sendMessage = async (req, res) => {
  try {
    const { ticketId } = req.params;  // ticketId will now be the MongoDB _id
    const { content } = req.body;
    const senderId = req.auth?.id || req.customer?._id;
 
    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }
 
    // Find the ticket using MongoDB _id
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
 
    // Create the message object
    const message = new Message({
      senderId,
      senderType: 'Customer',
      receiverId: ticket.adminId,
      receiverType: 'Admin',
      content,
      ticketId,
      read: false
    });
 
    await message.save();
 
    // Send the response with ticketId as CU format
    return res.status(201).json({
      success: true,
      message:`Message Sent Successfully ${ticket.adminId}`,
      message,
      // ticketId: ticket._id
      ticketNumber: ticket.ticketId 
    });
  } catch (err) {
    console.error('Customer Send Message Error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};
 


 
module.exports = {
  // getCustomerFAQById,
  customerRaiseTicketFromFAQId,
  getAllCustomerTickets,
  getTicketMessagesForCustomer,
  sendMessage
};