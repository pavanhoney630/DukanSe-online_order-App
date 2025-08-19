const express = require("express");
const router = express.Router();
const { getRegisterPendingShops, approveShop, getAllApprovedShops, getApprovedShopById, updateApprovedShopDetails, deleteApprovedShop} = require("../../controllers/AdminControllers/shopApproval.controller");
const{upload} = require("../../config/cloudinary")


//✅ Shop Approval Routes
router.get("/getNewRegisterShops", getRegisterPendingShops);
router.put("/approve-shop/:shopId", approveShop);
router.get("/getAllApprovedShops", getAllApprovedShops);
router.get("/getApprovedShopById/:shopId", getApprovedShopById);
router.put("/updateApprovedShopDetails/:shopId", upload.single("image"), updateApprovedShopDetails);
router.delete("/deleteApprovedShop/:shopId", deleteApprovedShop);


module.exports = router;
