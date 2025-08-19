const express = require("express");
const router = express.Router();
 
const { addBank, getAllBanks } = require("../../controllers/ShopControllers/bankNames.controller");
 
// ✅ POST: Add new bank
router.post("/addBanks", addBank);
 
// ✅ GET: Fetch all banks for dropdown
router.get("/getAllbanks", getAllBanks);
 
module.exports = router;