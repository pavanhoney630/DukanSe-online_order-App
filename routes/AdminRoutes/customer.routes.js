const express = require("express")
const router = express.Router()
const { getAllCustomersInfo,getCustomerDetails,editCustomerInfo,flagCustomerAsFraud } = require("../../controllers/AdminControllers/customer.controller")
const { upload } = require("../../config/cloudinary")

router.get("/getAllCustomersInfo", getAllCustomersInfo)
router.get("/getCustomerDetails/:customerId", getCustomerDetails);
router.put(
  "/editCustomer/:customerId",  upload.single("profileImage"),  editCustomerInfo);
router.patch("/flagCustomerAsFraud/:customerId", flagCustomerAsFraud);
module.exports = router