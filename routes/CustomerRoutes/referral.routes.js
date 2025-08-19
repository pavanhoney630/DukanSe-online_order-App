const express = require("express");
const router = express.Router();
const { getReferralInfo } = require("../../controllers/CustomerControllers/referral.controller");
const { validateCustomerToken } = require("../../middlewares/customer.middleware");
 
//  Authenticated route
router.get("/getReferralInfo", validateCustomerToken, getReferralInfo);
 
module.exports = router;