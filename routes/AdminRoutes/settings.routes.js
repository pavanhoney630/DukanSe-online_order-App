const express = require("express")
const router = express.Router()
const { 
    createUserTermsAndCondition,
    getUserTermsAndCondition,
    updateUserTermsAndCondition,
    createUserPrivacyPolicy,
    getUserPrivacyPolicy,
    updateUserPrivacyPolicy,
    createShopTermsAndCondition,
    getShopTermsAndCondition,
    updateShopTermsAndCondition,
    createShopPrivacyPolicy,
    getShopPrivacyPolicy,
    updateShopPrivacyPolicy
} = require("../../controllers/AdminControllers/settings.controller")

router.post("/createUserTerms", createUserTermsAndCondition)
router.get("/getUserTerms", getUserTermsAndCondition)
router.put("/updateUserTerms", updateUserTermsAndCondition)
router.post("/createUserPrivacy", createUserPrivacyPolicy)
router.get("/getUserPrivacy", getUserPrivacyPolicy)
router.put("/updateUserPrivacy", updateUserPrivacyPolicy)
router.post("/createShopTerms", createShopTermsAndCondition)
router.get("/getShopTerms", getShopTermsAndCondition)
router.put("/updateShopTerms", updateShopTermsAndCondition)
router.post("/createShopPrivacy", createShopPrivacyPolicy)
router.get("/getShopPrivacy", getShopPrivacyPolicy)
router.put("/updateShopPrivacy", updateShopPrivacyPolicy)

module.exports = router