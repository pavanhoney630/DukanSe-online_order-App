const express = require("express");
const router = express.Router();
const {customerRaiseTicketFromFAQId, getAllCustomerTickets, getTicketMessagesForCustomer, sendMessage } = require("../../controllers/CustomerControllers/customerFaq.controller");
const{validateCustomerToken} = require("../../middlewares/customer.middleware");

//✅ Customer Faq Routes

// router.get("/getCustomerFaqById/:faqId",validateCustomerToken, getCustomerFAQById);
router.post("/raiseTicket/:faqId", validateCustomerToken, customerRaiseTicketFromFAQId);
router.get("/getTicketMessages/:ticketId", validateCustomerToken, getTicketMessagesForCustomer);
router.post("/sendMessage/:ticketId", validateCustomerToken, sendMessage);
router.get("/getAllCustomerTickets", validateCustomerToken, getAllCustomerTickets);

module.exports = router;
