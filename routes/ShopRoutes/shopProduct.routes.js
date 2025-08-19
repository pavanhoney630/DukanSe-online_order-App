const express = require("express");
const router = express.Router();
const { getAdminProductsForShop,toggleProductVisibility,addProductByShop,  updateShopProductInfo,bulkImportProducts,getProductsForSeller,changePriceAndUnits} = require("../../controllers/ShopControllers/shopProduct.controller");
const { authShop } = require("../../middlewares/shop.middleware");
const {upload} = require("../../config/cloudinary");
 
// Route to fetch admin-added products for shop view
router.get("/getAdminAddedProducts", authShop, getAdminProductsForShop,);
 
router.put("/toggle-visibility/:productId", authShop, toggleProductVisibility);
 
router.post(
  "/addShopProduct",
  authShop,
  upload.fields([
    { name: "productPhotoFront", maxCount: 1 },
    { name: "productPhotoBack", maxCount: 1 },
    { name: "barCodeImage", maxCount: 1 },
  ]),
  addProductByShop
);
router.put("/updateProductDetails/:productId", authShop,updateShopProductInfo);
router.put("/changePriceAndUnits/:productId", authShop, changePriceAndUnits);
router.post("/bulkImportProducts", authShop,upload.single("file"), bulkImportProducts);
router.get("/getProductsForSeller", authShop, getProductsForSeller);


module.exports = router;