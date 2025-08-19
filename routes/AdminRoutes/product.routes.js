const express = require("express")
const router = express.Router()
const {upload} = require("../../config/cloudinary")
const {addProduct, getAllProducts, getProductById, updateProductById, deleteProductById} = require("../../controllers/AdminControllers/product.controller")

router.post("/addProduct",upload.fields([
    {name:"productPhotoFront", maxCount: 1},
    {name:"productPhotoBack", maxCount: 1}
]), addProduct)

router.get("/getAllProducts", getAllProducts)
router.get("/getProductById/:id", getProductById)
router.put("/updateProduct/:id",upload.fields([
    {name:"productPhotoFront", maxCount: 1},
    {name:"productPhotoBack", maxCount: 1}
]), updateProductById)
router.put("/deleteProduct/:id", deleteProductById)


module.exports = router