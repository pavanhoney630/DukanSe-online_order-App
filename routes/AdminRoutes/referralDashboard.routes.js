const express = require("express");
const router = express.Router();
const { getTotalReferrals, getTotalGullakCoins, getCoinsClaimed, getTopCustomerReferrals } = require("../../controllers/AdminControllers/referral.controller");
 
//✅ Referral Routes
router.get("/getTotalReferrals", getTotalReferrals);
router.get("/getTotalGullakCoins", getTotalGullakCoins);
router.get("/getCoinsClaimed", getCoinsClaimed);
router.get("/getTopCustomerReferrals", getTopCustomerReferrals);
 
module.exports = router;
