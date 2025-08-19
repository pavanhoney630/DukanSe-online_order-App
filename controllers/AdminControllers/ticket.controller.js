const Ticket = require('../../models/AdminModels/ticket.model');
const Message = require('../../models/AdminModels/supportMessage.model');

 
// ✅ Get all seller tickets for admin
const getAllSellerTickets = async (req, res) => {
  try {
    let{page=1, limit=10, sortOrder="" } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;


    const filterData = {userType:"SHOP"}

    const sort = sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 };

    // Total count for pagination
    const totalTickets = await Ticket.countDocuments(filterData);

    const tickets = await Ticket.find(filterData) // ✅ must be uppercase: SELLER
      .populate({
        path: "shopId",
        model: "ShopAuth",
        select: "shopName ownerName"
      })
      .sort(sort)
      .skip(skip)
      .limit(limit);


      const totalPages = Math.ceil(totalTickets / limit);
      const hasPrevious = page >1;
      const hasNext = page < totalPages;
 
    const formatted = tickets.map(ticket => ({
      _id: ticket._id,
      ticketId: ticket.ticketId,
      store: ticket.shopId?.shopName || "N/A",
      owner: ticket.shopId?.ownerName || "N/A",
      issue: ticket.issue,
      complaint: ticket.description,
      status: ticket.status,
      date: new Date(ticket.createdAt).toLocaleDateString('en-GB'),
    
    }));
 
    return res.status(200).json({ 
      success: true,
      message: "All Shop's Seller Tickets fetched successfully",
      totalTickets,
      totalPages,
      currentPage: page,
      previous: hasPrevious,
      next: hasNext,
       tickets: formatted 
    });
  } catch (error) {
    console.error("Error fetching seller tickets:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch Seller Tickets" });
  }
};
 
// ✅ Get all customer tickets for admin
const getAllCustomerTickets = async (req, res) => {
  try {
    let{ page=1, limit=10, sortOrder="" } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    const filterData = {userType:"CUSTOMER"}
    const sort = sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 };

    const tickets = await Ticket.find(filterData).populate({
      path: "customerId",
      model: "CustomerAuth",
      select: "customerName"
    })
    .populate({
      path: "shopId",
      model: "ShopAuth",
      select: "shopName"
    })
  

    .sort(sort)
    .skip(skip)
    .limit(limit);

    const totalTickets = await Ticket.countDocuments(filterData);

    const totalPages = Math.ceil(totalTickets / limit);
    const hasPrevious = page >1;
    const hasNext = page < totalPages;
 
    const formatted = tickets.map(ticket => ({
      id: ticket._id,
      ticketId: ticket.ticketId,
      issue: ticket.issue,
      complaint: ticket.description,
      status: ticket.status,
      date: new Date(ticket.createdAt).toLocaleDateString('en-GB'),
      store: ticket.shopId?.shopName || "N/A",
      customerName: ticket.customerId?.customerName || "N/A"
    }));
 
   return res.status(200).json({ success: true, 
      message: "All Customer Tickets fetched successfully", 
      totalTickets, 
      totalPages, 
      currentPage: page, 
      previous: hasPrevious, 
      next: hasNext, 
      tickets: formatted 
    });
  } catch (error) {
    console.error("Error fetching customer tickets:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch Customer Tickets" });
  }
};
 

// ✅ Get messages for ticket and mark received ones as read
const getTicketMessages = async (req, res) => {
  try {
    const { ticketId } = req.params; // This is now the _id of Ticket
 
    // ✅ Fetch ticket by _id
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
 
    const adminId = ticket.adminId;
 
    // ✅ Mark all unread messages to the admin as read
    await Message.updateMany(
      {
        ticketId: ticket._id.toString(), // match by ObjectId string
        receiverId: adminId,
        receiverType: 'Admin',
        read: false
      },
      { $set: { read: true } }
    );
 
    // ✅ Get all messages for this ticket
    const messages = await Message.find({ ticketId: ticket._id.toString() })
      .sort({ createdAt: 1 });
 
    return res.status(200).json({
      success: true,
      message:"All Messages Fetched Successfully",
      ticketNumber: ticket.ticketId, // include ticket number in response
      messages
    });
  } catch (err) {
    console.error('Get Messages Error:', err);
    return res.status(500).json({
      success: false,
      message: `Failed to fetch messages for ${req.params.ticketId}`
    });
  }
};


// ✅ Admin replies to a ticket
const replyToTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { content } = req.body;
 
    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }
 
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
 
    const senderId = ticket.adminId;
 
    // Make userType uppercase to avoid case mismatch
    const userType = ticket.userType.trim().toUpperCase();
 
    let receiverId, receiverType;
 
    if (userType === 'CUSTOMER') {
      receiverId = ticket.customerId;
      receiverType = 'Customer';
    } else if (userType === 'SHOP') {
      receiverId = ticket.shopId;
      receiverType = 'Shop';
    } else {
      return res.status(400).json({ success: false, message: 'Invalid userType for ticket' });
    }
    console.log('Raw userType:', ticket.userType);
console.log('Normalized userType:', ticket.userType && ticket.userType.trim().toUpperCase());
 
 
    console.log(`Replying to ticket ${ticket._id} from admin ${senderId} to ${receiverType} ${receiverId}`);
 
    // Mark unread messages from receiver to admin as read
    await Message.updateMany(
      {
        ticketId: ticket._id.toString(),
        receiverId: senderId,
        receiverType: 'Admin',
        read: false,
      },
      { $set: { read: true } }
    );
 
    const message = new Message({
      senderId,
      senderType: 'Admin',
      receiverId,
      receiverType,
      content,
      ticketId: ticket._id.toString(),
      ticketNumber: ticket.ticketId,
      read: false,
    });
 
    await message.save();
 
    return res.status(201).json({ success: true, message: 'Message sent', data: message });
  } catch (err) {
    console.error('Admin reply error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};
 
 
 
// ✅ Mark ticket as solved
const markTicketAsSolved = async (req, res) => {
  const { ticketId } = req.params; // This will now be _id
  try {
    // ✅ Find ticket by _id and update
    const updatedTicket = await Ticket.findByIdAndUpdate(
      ticketId,
      { status: 'Solved' },
      { new: true }
    );
 
    if (!updatedTicket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
 
    return res.status(200).json({
      success: true,
      message: 'Ticket marked as solved',
      resolvedTicket: updatedTicket
    });
  } catch (err) {
    console.error('Mark ticket error:', err);
    return res.status(500).json({
      success: false,
      message: `Failed to update Ticket status for ${ticketId}`
    });
  }
};
 
 


//✅ delete Customer Ticket
const deleteTickets = async (req, res) => {
  try {
    const { ticketId } = req.params;
    // Find the ticket with customer info before deleting
    const ticket = await Ticket.findById(ticketId).populate("userId", "customerName email");
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }
    await Ticket.findByIdAndDelete(ticketId);
    return res.status(200).json({
      success: true,
      message: `Ticket ${ticketId} for customer ${ticket.userId?.customerName || ticket.shopId?.shopName || "unknown"} deleted successfully`
    });
  } catch (error) {
    console.error("Delete Ticket Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete ticket" });
  }
};
module.exports = {
  getAllSellerTickets,
  replyToTicket,
  markTicketAsSolved,
  getTicketMessages,
  getAllCustomerTickets,
  deleteTickets
};