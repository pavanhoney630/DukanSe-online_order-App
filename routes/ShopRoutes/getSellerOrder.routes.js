const express = require("express");
const router = express.Router();
const { getSellerOrders } = require("../../controllers/ShopControllers/getSellerOrder.controller");
const { validateCustomerToken } = require("../../middlewares/customer.middleware");

router.get("/seller/orders",validateCustomerToken, getSellerOrders);

module.exports = router;
