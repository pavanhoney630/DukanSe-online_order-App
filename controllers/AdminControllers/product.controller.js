const productModel = require("../../models/AdminModels/product.model")
const mongoose = require("mongoose")

//✅ add product
const addProduct = async(req, res) =>{
    try {
        const{productName, productType, brand, packOf, netWeight, shelfLife, nutrientContent, productDescription, price, unitsAvailable, addedByUser,  variants} = req.body

        if(!productName || !productType || !brand || !packOf || !netWeight || !shelfLife || !nutrientContent || !productDescription || !price || !unitsAvailable){
            return res.status(400).json({
                success:false,
                message:"All fields are required"
            })
        }
// let parsedVariants = [];
// if (variants) {
//   try {
//     parsedVariants = JSON.parse(variants);
//   } catch (err) {
//     return res.status(400).json({
//       success: false,
//       message: "Invalid format for variants",
//     });
//   }
// }
        const productPhotoFront = req.files?.productPhotoFront?.[0]?.path
        const productPhotoBack = req.files?.productPhotoBack?.[0]?.path

        // if(!productPhotoFront || !productPhotoBack){
        //     return res.status(400).json({
        //         success:false,
        //         message:"Product photo is required"
        //     })
        // }

        if(isNaN(price) || isNaN(unitsAvailable)){
            return res.status(400).json({
                success:false,
                message:"Price and units available must be a number"
            })
        }
        
        const product = await productModel.create({
            productName,
            productType,
            brand,
            packOf,
            netWeight,
            shelfLife,
            nutrientContent,
            productDescription,
            price,
            unitsAvailable,
            productPhotoFront,
            productPhotoBack,
            addedByUser:{userType:"AdminAdded"},
          //  variants: parsedVariants
        })
        return res.status(200).json({
            success:true,
            message:"Product added successfully",
            product
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to add product"
        })
    }
}

//✅ Get All Products
const getAllProducts = async (req, res) => {
    try {
      let { page = 1, limit = 10, search = "", sortOrder = "" } = req.query;
  
      page = parseInt(page);
      limit = parseInt(limit);
      const skip = (page - 1) * limit;
  
      // Search filter (match against productName, brand, productType, etc.)
      const searchFilter = { isDeleted: false };

      if (search.trim() !== "") {
        searchFilter.$or = [
          { productName: { $regex: search, $options: "i" } },
          { brand: { $regex: search, $options: "i" } },
          { productType: { $regex: search, $options: "i" } },
          { productDescription: { $regex: search, $options: "i" } },
        ];
      }
      
      console.log(searchFilter)
  
      const [totalProducts, products] = await Promise.all([
        productModel.countDocuments(searchFilter),
        productModel.find(searchFilter).select("_id productName price unitsAvailable productPhotoFront isActive addedByUser")
          .sort(sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 })
          .skip(skip)
          .limit(limit),
      ]);
  
      const totalPages = Math.ceil(totalProducts / limit);
      const hasPrevious = page > 1;
      const hasNext = page < totalPages;
  
      return res.status(200).json({
        success: true,
        message: "Products fetched successfully",
        totalProducts,
        totalPages,
        currentPage: page,
        previous: hasPrevious,
        next: hasNext,
        products,
   
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        success: false,
        message: "Failed to get products",
        error: error.message,
      });
    }
  };

  
  //✅Get Product By Id
  const getProductById =  async(req, res) =>{
    try {
        const {id} = req.params
        const product = await productModel.findById(id).select("_id productName price unitsAvailable productPhotoFront productPhotoBack packOf netWeight shelfLife nutrientContent productDescription brand productType")
        if(!product){
            return res.status(404).json({
                success:false,
                message:"Product not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Product fetched successfully By Id",
            product:{
                _id:product._id,
                productName:product.productName,
                brand:product.brand,
                productType:product.productType,
                price:product.price,
                unitsAvailable:product.unitsAvailable,
                productPhotoFront:product.productPhotoFront,
                productPhotoBack:product.productPhotoBack,
                productDetails:{
                    productType:product.productType,
                    brand:product.brand,
                    packOf:product.packOf,
                    netWeight:product.netWeight,
                    shelfLife:product.shelfLife,
                    nutrientContent:product.nutrientContent,
                    productDescription:product.productDescription,
                }
            }
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to get product by id"
        })
    }
  }
  
//✅ Update Product
const updateProductById = async(req, res) =>{
    try {
        const {id} = req.params
        const {productName, productType, brand, packOf, netWeight, shelfLife, nutrientContent, productDescription, price, unitsAvailable, variants} = req.body

        const productPhotoFront = req.files?.productPhotoFront?.[0]?.path
        const productPhotoBack = req.files?.productPhotoBack?.[0]?.path

        const updateData = {}

        if(productName) updateData.productName = productName
        if(productType) updateData.productType = productType
        if(brand) updateData.brand = brand
        if(packOf) updateData.packOf = packOf
        if(netWeight) updateData.netWeight = netWeight
        if(shelfLife) updateData.shelfLife = shelfLife
        if(nutrientContent) updateData.nutrientContent = nutrientContent
        if(productDescription) updateData.productDescription = productDescription
        if(price) updateData.price = price
        if(unitsAvailable) updateData.unitsAvailable = unitsAvailable
        if(productPhotoFront) updateData.productPhotoFront = productPhotoFront
        if(productPhotoBack) updateData.productPhotoBack = productPhotoBack

        if (variants) {
            try {
              const parsedVariants = typeof variants === "string" ? JSON.parse(variants) : variants;
       
              // Optional: Basic validation for each variant
              if (!Array.isArray(parsedVariants)) {
                return res.status(400).json({
                  success: false,
                  message: "Variants should be an array",
                });
              }
       
              for (const variant of parsedVariants) {
                if (!variant.label || typeof variant.price !== "number") {
                  return res.status(400).json({
                    success: false,
                    message: "Each variant must have a 'label' and numeric 'price'",
                  });
                }
              }
       
              updateData.variants = parsedVariants;
            } catch (err) {
              return res.status(400).json({
                success: false,
                message: "Invalid JSON format for variants",
              });
            }
          }
       

        const product = await productModel.findById(id)
        if(!product){
            return res.status(404).json({
                success:false,
                message:"Product not found"
            })
        }
        const updatedProduct = await productModel.findByIdAndUpdate(id, updateData, {new:true})

        return res.status(200).json({
            success:true,
            message:"Product updated successfully",
            updatedProduct
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to update product"
        })
    }
}

//✅ Delete Product
const deleteProductById = async(req, res) =>{
    try {
        const {id} = req.params

        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({
                success:false,
                message:"Invalid product id"
            })
        }
        const product = await productModel.findByIdAndUpdate(id, {isDeleted:true})
        if(!product){
            return res.status(404).json({
                success:false,
                message:"Product not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Product deleted successfully",
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to delete product"
        })
    }
}

module.exports = {addProduct, getAllProducts, getProductById, updateProductById, deleteProductById}