const express = require('express');
const router = express.Router();
const {
  getAllSellerTickets,
  replyToTicket,
  markTicketAsSolved,
  getTicketMessages,
  getAllCustomerTickets,
  deleteTickets
} = require('../../controllers/AdminControllers/ticket.controller');


// ✅ Get all seller tickets for admin
router.get('/getAllShopTickets', getAllSellerTickets); 
router.get('/getAllCustomerTickets', getAllCustomerTickets);
router.get('/getTicketMessages/:ticketId',getTicketMessages);
router.post('/reply/:ticketId', replyToTicket);
router.put('/reSolve/:ticketId', markTicketAsSolved);
router.delete('/delete/:ticketId', deleteTickets);
 
module.exports = router;