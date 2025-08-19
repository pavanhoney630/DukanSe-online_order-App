const express = require("express");
const router = express.Router();
const { upload } = require("../../config/cloudinary"); 
const { authShop } = require("../../middlewares/shop.middleware");
 
const {
  uploadKycDetails,
  updateKycDetails,
  getKycDetails,
} = require("../../controllers/ShopControllers/KYCDetails.controller");
 
// ✅ Upload KYC Images (first-time only)
router.post(
  "/uploadKycDetails",
  authShop,
  upload.fields([
    { name: "panCardImage", maxCount: 1 },
    { name: "gstDetailsImage", maxCount: 1 },
    { name: "shopLicenseImage", maxCount: 1 },
    { name: "aadharCardImage", maxCount: 1 },
  ]),
  uploadKycDetails
);

router.get("/getKycDetails", authShop, getKycDetails);
 
 
// ✏️ Update KYC Images (must already exist)
router.put(
  "/updateKycDetails",
  authShop,
  upload.fields([
    { name: "panCardImage", maxCount: 1 },
    { name: "gstDetailsImage", maxCount: 1 },
    { name: "shopLicenseImage", maxCount: 1 },
    {name:"aadharCardImage",maxCount:1}
  ]),
  updateKycDetails
);
 
module.exports = router;