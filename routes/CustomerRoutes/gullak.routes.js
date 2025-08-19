const express = require("express");
const router = express.Router();
const { validateCustomerToken } = require("../../middlewares/customer.middleware");
const { getGullakInfo, getGullakTransactions} = require("../../controllers/CustomerControllers/gullak.controller");
 
router.get("/getGullakInfo", validateCustomerToken, getGullakInfo);
router.get("/getGullakTransactions",validateCustomerToken,getGullakTransactions);
module.exports = router;
 