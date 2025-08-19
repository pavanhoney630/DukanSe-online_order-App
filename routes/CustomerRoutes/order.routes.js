const express = require("express")
const router = express.Router()
const {validateCustomerToken} = require("../../middlewares/customer.middleware")
const {buyOrderFromCart, addShopRating, getCustomerOrderById, getAllOrdersWithShopDetails,getCancelReasonDropdown,cancelOrder} = require("../../controllers/CustomerControllers/order.controller")

router.post("/buyOrderFromCart", validateCustomerToken, buyOrderFromCart)
router.post("/addShopRating/:shopId", validateCustomerToken, addShopRating)
router.get("/getCustomerOrderById/:orderId", validateCustomerToken, getCustomerOrderById)
router.get("/getAllOrdersWithShopDetails", validateCustomerToken, getAllOrdersWithShopDetails)
router.get("/cancel-reasons", getCancelReasonDropdown);
router.post("/cancelOrder/:orderId", validateCustomerToken, cancelOrder);

module.exports = router
