const Ticket = require('../models/AdminModels/ticket.model');

// ✅ Generate Ticket Id For Shop
const generateTicketIdForShop = async () => {
  const PREFIX = 'SHOP96768';
  const lastTicket = await Ticket.findOne().sort({ createdAt: -1 });
 
  let number = 1;
  if (lastTicket?.ticketId) {
    const lastNum = parseInt(lastTicket.ticketId.slice(PREFIX.length), 10);
    number = lastNum + 1;
  }
 
  const padded = String(number).padStart(3, '0');
  return `${PREFIX}${padded}`;
};

// ✅ Generate Ticket Id For Customer
const generateTicketIdForCustomer = async () => {
  const PREFIX = 'CU96768';
  const lastTicket = await Ticket.findOne().sort({ createdAt: -1 });
 
  let number = 1;
  if (lastTicket?.ticketId) {
    const lastNum = parseInt(lastTicket.ticketId.slice(PREFIX.length), 10);
    number = lastNum + 1;
  }
 
  const padded = String(number).padStart(3, '0');
  return `${PREFIX}${padded}`;
};

module.exports = {
  generateTicketIdForShop,
  generateTicketIdForCustomer,
};
