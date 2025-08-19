const express = require("express");
const router = express.Router();
const { upload } = require("../../config/cloudinary");
const { authShop } = require("../../middlewares/shop.middleware");
const {
  uploadBankDetails,
  updateBankDetails,
  getBankDetails,
  getAccountType,
} = require("../../controllers/ShopControllers/bankDetails.controller");
 
//✅ Bank Details Routes
router.post(
  "/addBankDetails",
  authShop,
  upload.single("bankPassbookImage"),
  uploadBankDetails
);

router.get("/getBankDetails", authShop, getBankDetails);
 
router.put(
  "/updateBankDetails",
  authShop,
  upload.single("bankPassbookImage"),
  updateBankDetails
);
 router.get("/getAccountType", authShop, getAccountType);
 
module.exports = router;