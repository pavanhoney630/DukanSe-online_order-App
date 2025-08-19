const express = require("express");
const router = express.Router();
const{upload} = require("../../config/cloudinary")
const { registerShop, loginShop, verifyShopOtp, resendShopOtp, getShopProfile, logout, updateShopProfile, addShopAddress } = require("../../controllers/ShopControllers/shop.controller");
const { authShop } = require("../../middlewares/shop.middleware");
//✅ Shop Routes
router.post("/register", registerShop);
router.post("/login", loginShop);
router.post("/verify-otp", verifyShopOtp);
router.post("/resend-otp", resendShopOtp);
router.get("/getShopProfile",authShop, getShopProfile);
router.put("/updateShop",authShop,upload.single("image"), updateShopProfile)
router.post("/addAddress",authShop, addShopAddress)
router.post("/logout",authShop, logout)


module.exports = router;