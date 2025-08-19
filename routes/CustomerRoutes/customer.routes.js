const express = require("express");
const router = express.Router();
const { validateCustomerToken } = require("../../middlewares/customer.middleware")
const { loginCustomer,
  verifyCustomerOtp,
  resendOtp,
  googleLogin,
  getCustomerProfile,
  updateCustomerProfile,
  addCustomerAddress,
  removeCustomerAddress,
  getAllCustomerAddresses,
  getCustomerAddressDropdown,
  logout
 } = require("../../controllers/CustomerControllers/customer.controller");
const { upload } = require("../../config/cloudinary"); // Adjust path if needed


router.post("/login", loginCustomer);
router.post("/verify-otp", verifyCustomerOtp);
router.post("/resend-otp", resendOtp);
router.post("/google-login", googleLogin);
router.get("/getProfile", validateCustomerToken, getCustomerProfile);
router.put("/updateProfile", validateCustomerToken, upload.single("profileImage"), updateCustomerProfile);
router.post("/addAddress", validateCustomerToken, addCustomerAddress);
router.delete("/deleteAddress/:addressId", validateCustomerToken, removeCustomerAddress);
router.get("/getAllCustomerAddress", validateCustomerToken, getAllCustomerAddresses);
router.get("/getCustomerAddressDropdown", validateCustomerToken, getCustomerAddressDropdown);
router.post("/logout", validateCustomerToken, logout);
module.exports = router;