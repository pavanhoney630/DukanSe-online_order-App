const express = require("express");
const router = express.Router();
const { getFAQById, shopRaiseTicketFromFAQId, sendMessageFromShopToAdmin, getTicketMessagesForShop, getAllShopTickets } = require("../../controllers/ShopControllers/shopFaq.controller");
const{authShop} = require("../../middlewares/shop.middleware");

//✅ Shop Faq Routes

// router.get("/getFaqById/:faqId", authShop, getFAQById);
router.post("/raiseTicketFromFaqId/:faqId", authShop, shopRaiseTicketFromFAQId);
router.get("/getAllShopTickets", authShop, getAllShopTickets);
router.post("/sendMessageFromShopToAdmin/:ticketId", authShop, sendMessageFromShopToAdmin);
router.get("/getTicketMessagesForShop/:ticketId", authShop, getTicketMessagesForShop);

module.exports = router;
