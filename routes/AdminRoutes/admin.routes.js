const express = require("express")
const { upload } = require("../../config/cloudinary")
const { registerAdmin, loginAdmin, getAdminProfile, editAdminProfile, resetPassword, verifyOtp, forgetPassword, logout} = require("../../controllers/AdminControllers/admin.controller")
const { authToken } = require("../../middlewares/admin.middleware")
const router = express.Router()
 
router.post("/register", upload.single("profileImage"), registerAdmin)
router.post("/login", loginAdmin)
router.get("/getProfile", authToken, getAdminProfile)
router.put("/updateProfile", authToken,upload.single("profileImage"), editAdminProfile)
router.post("/forgotPassword", forgetPassword)
router.post("/verifyOTP", verifyOtp)
router.post("/resetPassword", resetPassword)
router.post("/logout", authToken, logout)

 
module.exports = router;