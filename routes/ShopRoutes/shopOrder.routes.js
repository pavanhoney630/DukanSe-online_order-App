const express =  require("express")
const router = express.Router()
const { getOrderDetails, acceptOrder, cancelOrder, markAsPacked, readyForPickup, getCancelReasons, readyForDeliveryOtp, completeOrder } = require("../../controllers/ShopControllers/shopOrder.controller");
const { authShop } = require("../../middlewares/shop.middleware");
//✅ Shop Order Routes
router.get("/getOrderDetails/:orderId", authShop, getOrderDetails);
router.patch("/acceptOrder/:orderId", authShop, acceptOrder);
router.patch("/cancelOrder/:orderId", authShop, cancelOrder);
router.put("/markAsPacked/:orderId", authShop, markAsPacked);
router.put("/readyForPickup/:orderId", authShop, readyForPickup)
router.get("/getCancelReasons", authShop, getCancelReasons);
router.put("/readyForDeliveryOtp/:orderId", authShop,readyForDeliveryOtp);
router.put("/completeOrder/:orderId", authShop, completeOrder);


module.exports = router