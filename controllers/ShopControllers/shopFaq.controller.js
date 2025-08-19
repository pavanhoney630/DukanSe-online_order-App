const Ticket = require('../../models/AdminModels/ticket.model'); // seller ticket model
const Admin = require('../../models/AdminModels/admin.model'); // for fetching adminId
const ShopAuth = require('../../models/ShopModels/shop.model'); // to get store and owner
const AdminFAQ = require('../../models/AdminModels/adminFaq.model');
const { generateTicketIdForShop } = require('../../utils/generateTickets');
const Message = require('../../models/AdminModels/supportMessage.model');
const mongoose = require('mongoose');

//✅ Raise Ticket From FAQ Id
const shopRaiseTicketFromFAQId = async (req, res) => {
  try {
    const { faqId } = req.params;
    const { description } = req.body;



    const shop = await ShopAuth.findById(req.shop?.id);
    const faq = await AdminFAQ.findById(faqId);
    const admin = await Admin.findOne();

    if (!faq || !shop || !admin) {
      return res.status(404).json({ success: false, message: 'Data not found' });
    }

    if (faq.question === "Other Issues" && !description) {
      return res.status(400).json({ success: false, message: 'Description is required for Other Issues' });
    }
    const finalDescription = faq.question === "Other Issues" ? description : faq.answer;

    const existingTicket = await Ticket.findOne({
      issue: faq.question,
      shopId: shop._id,
      status: { $ne: 'Solved' }
    });

    if (existingTicket) {
      // For "Other Issues", compare custom descriptions
      if (faq.question === "Other Issues") {
        const sameDescription = (existingTicket.description || '').trim().toLowerCase();
        const newDescription = finalDescription.trim().toLowerCase();

        if (sameDescription === newDescription) {
          return res.status(400).json({
            success: false,
            message: "Open ticket with the same issue already exists"
          });
        }
      } else {
        // For predefined questions, block even if description differs
        return res.status(400).json({
          success: false,
          message: "Tickcet for this issue already exists, please wait for it to be resolved"
        });
      }
    }

    const ticketId = await generateTicketIdForShop();

    const ticket = await Ticket.create({
      ticketId,
      issue: faq.question,
      description: finalDescription,
      userType: 'SHOP',
      shopId: shop._id,
      store: shop.store,
      ownerName: shop.ownerName,
      adminId: admin._id
    });

    return res.status(201).json({
      success: true,
      message: 'Shop Ticket raised successfully',
      ticket
    });

  } catch (err) {
    console.error("Shop Raise Ticket Error:", err);
    return res.status(500).json({
      success: false,
      message: 'Failed to raise shop ticket'
    });
  }
};

//✅ Get Tickets for logged in shop
const getAllShopTickets = async (req, res) => {
  try {
    const sellerId = req.shop._id;
 
    const tickets = await Ticket.find({ shopId: sellerId }).select("_id ticketId issue status createdAt adminId").sort({ createdAt: -1 });
 

    const formattedTickets = tickets.map(ticket => ({
      _id: ticket._id,
      ticketId: ticket.ticketId,
      issue: ticket.issue,
      status: ticket.status,
      date: (ticket.createdAt).toLocaleDateString('en-GB', {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    }))
    return res.status(200).json({ 
      success: true,
      message:"All Tickets Fetched Successfully", 
      tickets: formattedTickets
    });
  } catch (err) {
    console.error('Get Tickets Error:', err);
    return res.status(500).json({success:false, message: 'Failed to fetch tickets' });
  }
};

//✅ Receive Message By Admin
const getTicketMessagesForShop = async (req, res) => {
  const { ticketId } = req.params;
  try {

    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket id' });
    }
 
    if (!req.shop || !req.shop._id) {
      return res.status(401).json({ success: false, message: 'Unauthorized access' });
    }

    const shopId = req.shop._id;

    // ✅ Mark all messages sent by Support to this seller in this ticket as read
    await Message.updateMany(
      {
        ticketId,
        senderType: 'Admin',
        receiverId: shopId,
        read: false,
      },
      { $set: { read: true } }
    );

    // ✅ Get all messages sorted
    const messages = await Message.find({ ticketId }).sort({ createdAt: -1 }).select("-__v");

    return res.status(200).json({
      success: true,
      message: "All Messages Fetched Successfully",
      messages
    });
  } catch (err) {
    console.error('Get Messages Error:', err);
    return res.status(500).json({ success: false, message: `Failed to fetch messages  for ${ticketId}` });
  }
}

// ✅ Send a new message in a ticket thread
const sendMessageFromShopToAdmin = async (req, res) => {
  try {
    const { ticketId } = req.params; 
    const { content } = req.body;
    const senderId = req.shop._id;
 
    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }
 
    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket id' });
    }
 
    // Find the ticket by _id
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
 
    // Create the message with ticketId as _id and ticketNumber as the custom ticketId
    const message = new Message({
      senderId,
      senderType: 'Shop', // or dynamically assign based on user type
      receiverId: ticket.adminId,
      receiverType: 'Admin',
      content,
      ticketId: ticket._id.toString(),       // store the MongoDB ObjectId as string
      ticketNumber: ticket.ticketId,         // store the custom ticketId here
      read: false,
    });
 
    await message.save();
 
    return res.status(201).json({ 
      success: true,
      message:"Message Sent Successfully to ${ticket.adminId}",
      message 
    });
  } catch (err) {
    console.error('Send Message Error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};
 

module.exports = {
  shopRaiseTicketFromFAQId,
  getAllShopTickets,
  getTicketMessagesForShop,
  sendMessageFromShopToAdmin,
};