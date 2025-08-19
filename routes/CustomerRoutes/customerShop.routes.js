const express = require("express");
const router = express.Router();
const { getShopsList,getShopInfo,getShopProducts,getCustomerAddressDropdown } = require("../../controllers/CustomerControllers/customerShop.controller");
const {validateCustomerToken} = require("../../middlewares/customer.middleware");
 
router.get("/getShopsList", validateCustomerToken, getShopsList);
router.get("/getShopInfo/:shopId", validateCustomerToken, getShopInfo);       
router.get("/getShopProducts/:shopId", validateCustomerToken, getShopProducts);
router.get("/getCustomerAddressDropdown", validateCustomerToken, getCustomerAddressDropdown);
module.exports = router;