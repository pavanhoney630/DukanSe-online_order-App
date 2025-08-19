const express = require("express")
const { upload } = require("../../config/cloudinary")

const { authToken } = require("../../middlewares/admin.middleware")
const { createOffer, getAllOffers, getProducts, updateOffer, getOfferById, deleteOffer, getOfferForDropDown, getCustomerTypeDropDown } = require("../../controllers/AdminControllers/offer.controller")
const router = express.Router()
 

router.post("/createOffer", upload.single("bannerImage"), createOffer)
router.get("/getAllOffers",  getAllOffers)
router.put("/updateOffer/:offerId", upload.single("bannerImage"), updateOffer)
router.get("/getAllProducts",  getProducts)
router.get("/getOffersById/:offerId",  getOfferById)
router.delete("/deleteOffer/:offerId", deleteOffer);
router.get("/getAllOfferFor",  getOfferForDropDown);
router.get("/getAllCustomerType",  getCustomerTypeDropDown);

 
module.exports = router;