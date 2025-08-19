const express = require("express");
const router = express.Router();
const { getOrders, getCustomerOrderById } = require("../../controllers/AdminControllers/adminOrder.controller");

router.get("/getOrders", getOrders);
router.get("/getOrderById/:orderId", getCustomerOrderById);

module.exports = router;