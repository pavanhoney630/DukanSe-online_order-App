const express = require("express");
const router = express.Router();
const{upload} = require("../../config/cloudinary");
const { getAllCustomersInfo, getCustomerDetails,flagCustomerAsFraud, updateCustomerInfo } = require("../../controllers/AdminControllers/adminCustomer.controller");

router.get("/getAllCustomersInfo", getAllCustomersInfo);
router.get("/getCustomerDetails/:customerId", getCustomerDetails);
router.put("/flagAsFraud/:customerId",flagCustomerAsFraud )
router.put("/updateCustomerInfo/:customerId", upload.single("profileImage"), updateCustomerInfo);

module.exports = router;