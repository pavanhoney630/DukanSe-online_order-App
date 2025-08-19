const express =  require("express")
const router = express.Router();
const { getProductDetails } = require("../../controllers/CustomerControllers/productDetails.controller");

router.get("/getProductDetails", getProductDetails);

module.exports = router;
