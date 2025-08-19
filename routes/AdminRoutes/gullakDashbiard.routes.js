const express = require("express");
const router = express.Router();
const { getTotalActiveCoins, getBreakageRate, getCoinsExpiringSoon, getCoinActivityOverview, gullakManagement, CoinActivityDropdown } = require("../../controllers/AdminControllers/gullakDashboard.controller");


router.get("/getTotalActiveCoins", getTotalActiveCoins);
router.get("/getBreakageRate", getBreakageRate);
router.get("/getCoinsExpiringSoon", getCoinsExpiringSoon);
router.get("/getCoinActivityOverview", getCoinActivityOverview);
router.get("/gullakManagement", gullakManagement);
router.get("/coinActivityDropdown", CoinActivityDropdown);

module.exports = router;
