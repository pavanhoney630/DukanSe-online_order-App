 
const productModel = require("../../models/AdminModels/product.model");
const ShopProductStatus = require("../../models/ShopModels/shopProductStatus.model");
const decodeBarcodeFromURL = require("../../utils/decodeBar"); 
const csv = require("fast-csv");
const axios = require("axios");

// ✅ GET Admin Products with Shop-Specific Status
// const getAdminProductsForShop = async (req, res) => {
//   try {
//     const shopOwnerId = req.shop._id; // or req.shop._id depending on auth middleware
//     let { page = 1, limit = 10, search = "", sortOrder = "" } = req.query;
 
//     page = parseInt(page);
//     limit = parseInt(limit);
//     const skip = (page - 1) * limit;
 
//     const filter = {
//       isDeleted: false,
//       "addedByUser.userType": "AdminAdded"
//     };
 
//     if (search.trim() !== "") {
//       filter.$or = [
//         { productName: { $regex: search, $options: "i" } },
//         { brand: { $regex: search, $options: "i" } },
//         { productType: { $regex: search, $options: "i" } },
//         { productDescription: { $regex: search, $options: "i" } },
//       ];
//     }
 
//     const totalProducts = await productModel.countDocuments(filter);
//     const totalPages = Math.ceil(totalProducts / limit);
//     const hasPrevious = page > 1;
//     const hasNext = page < totalPages;
 
//     const rawProducts = await productModel.find(filter)
//       .select("_id productName productType brand price unitsAvailable productPhotoFront productPhotoBack addedByUser")
//       .sort(sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 })
//       .skip(skip)
//       .limit(limit);
 
//     const productIds = rawProducts.map(p => p._id);
//     const statusMap = await ShopProductStatus.find({ shopId: shopOwnerId, productId: { $in: productIds } });
 
//     const statusLookup = {};
//     statusMap.forEach(entry => {
//       statusLookup[entry.productId.toString()] = entry;
//     });
 
//     const products = rawProducts.map(prod => {
//       const status = statusLookup[prod._id.toString()];
//       return {
//         ...prod._doc,
//         isActiveForShop: status?.isActiveForShop ?? false,
//         price: status?.customPrice !== undefined ? status.customPrice : prod.price,
//         unitsAvailable: status?.customUnitsAvailable !== undefined ? status.customUnitsAvailable : prod.unitsAvailable
//       };
//     });
 
//     return res.status(200).json({
//       success: true,
//       message: "All Admin Added Products Fetched Successfully",
//       totalProducts,
//       totalPages,
//       currentPage: page,
//       previous: hasPrevious,
//       next: hasNext,
//       products
//     });
 
//   } catch (error) {
//     console.error("Error fetching products:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch admin added products",
//     });
//   }
// };
 
const getAdminProductsForShop = async (req, res) => {
  try {
    const shopOwnerId = req.shop._id;
    let { page = 1, limit = 10, search = "", sortOrder = "" } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    const filter = {
      isDeleted: false,
      "addedByUser.userType": "AdminAdded"
    };

    if (search.trim() !== "") {
      filter.$or = [
        { productName: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { productType: { $regex: search, $options: "i" } },
        { productDescription: { $regex: search, $options: "i" } },
      ];
    }

    const totalProducts = await productModel.countDocuments(filter);
    const totalPages = Math.ceil(totalProducts / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    const rawProducts = await productModel.find(filter)
      .select("_id productName productType brand price unitsAvailable productPhotoFront productPhotoBack  addedByUser")
      .sort(sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 })
      .skip(skip)
      .limit(limit);
 
    const allProductIds = rawProducts.map(p => p._id);
 
    // Get ALL related statuses for this shop and these products (including variants)
    const allStatuses = await ShopProductStatus.find({
      shopId: shopOwnerId,
      productId: { $in: allProductIds }
    });
 
    const products = [];
 
    for (const prod of rawProducts) {
      // Product has variants
      if (prod.variants && prod.variants.length > 0) {
        for (const variant of prod.variants) {
          const status = allStatuses.find(
            s => s.productId.toString() === prod._id.toString() &&
                 s.variantId?.toString() === variant._id.toString()
          );
 
          products.push({
            _id: prod._id,
            // variantId: variant._id,
            productName: prod.productName,
            productType: prod.productType,
            brand: prod.brand,
            productPhotoFront: prod.productPhotoFront,
            productPhotoBack: prod.productPhotoBack,
            isActiveForShop: status?.isActiveForShop ?? false,
            price: status?.customPrice ?? variant.price,
            unitsAvailable: status?.customUnitsAvailable ?? variant.unitsAvailable,
            variantName: variant.variantName || "", // optional: include if needed
          });
        }
      } else {
        // No variants
        const status = allStatuses.find(
          s => s.productId.toString() === prod._id.toString() && !s.variantId
        );
 
        products.push({
          _id: prod._id,
          // variantId: "",
          productName: prod.productName,
          productType: prod.productType,
          brand: prod.brand,
          productPhotoFront: prod.productPhotoFront,
          productPhotoBack: prod.productPhotoBack,
          isActiveForShop: status?.isActiveForShop ?? false,
          price: status?.customPrice ?? prod.price,
          unitsAvailable: status?.customUnitsAvailable ?? prod.unitsAvailable
        });
      }
    }
 
    return res.status(200).json({
      success: true,
      message: "All Admin Added Products Fetched Successfully",
      totalProducts,
      totalPages,
      currentPage: page,
      previous: hasPrevious,
      next: hasNext,
      products
    });

  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin added products",
    });
  }
};
 
 
 
 // ✅ TOGGLE Product Active Status for Shop
// const toggleProductVisibility = async (req, res) => {
//   try {
//     const shopOwnerId = req.shop._id;
//     const { productId } = req.params;
 
//     if (!shopOwnerId) {
//       return res.status(401).json({ success: false, message: "Unauthorized" });
//     }
 
//     const product = await productModel.findById(productId);
//     if (!product || product.isDeleted) {
//       return res.status(404).json({ success: false, message: "Product not found" });
//     }
 
//     // Check shop-specific visibility
//     let visibility = await ShopProductStatus.findOne({ shopId: shopOwnerId, productId });
 
//     if (!visibility) {
//       visibility = await ShopProductStatus.create({
//         shopId: shopOwnerId,
//         productId,
//         isActiveForShop: true
//       });
//     } else {
//       visibility.isActiveForShop = !visibility.isActiveForShop;
//       await visibility.save();
//     }
 
//     return res.status(200).json({
//       success: true,
//       message: `Product is now ${visibility.isActiveForShop ? "Active" : "Inactive"} for this shop`,
//       visibility: {
//         productId,
//         isActiveForShop: visibility.isActiveForShop
//       }
//     });
 
//   } catch (error) {
//     console.error("Toggle Error:", error);
//     return res.status(500).json({ success: false, message: "Failed to toggle product visibility" });
//   }
// };


const toggleProductVisibility = async (req, res) => {
  try {
    const shopOwnerId = req.shop._id;
    const { productId } = req.params;
    const { variantId } = req.query; 
 
    if (!shopOwnerId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const product = await productModel.findById(productId);
    if (!product || product.isDeleted) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
 
    // Prepare query condition based on whether variantId is provided
    const query = {
      shopId: shopOwnerId,
      productId,
    };
 
    if (variantId) {
      query.variantId = variantId;
    }
 
    let visibility = await ShopProductStatus.findOne(query);
 
    if (!visibility) {
      visibility = await ShopProductStatus.create({
        shopId: shopOwnerId,
        productId,
        variantId: variantId || null,
        isActiveForShop: true
      });
    } else {
      visibility.isActiveForShop = !visibility.isActiveForShop;
      await visibility.save();
    }

    return res.status(200).json({
      success: true,
      message: `Product ${variantId ? `(variant)` : ''} is now ${visibility.isActiveForShop ? "Active" : "Inactive"} for this shop`,
      visibility: {
        productId,
        variantId: variantId || null,
        isActiveForShop: visibility.isActiveForShop
      }
    });

  } catch (error) {
    console.error("Toggle Error:", error);
    return res.status(500).json({ success: false, message: "Failed to toggle product visibility" });
  }
};
 

// ✅ PUT update price or units for one product
// const changePriceAndUnits = async (req, res) => {
//   try {
//     const shopId = req.shop._id;
//     const { productId } = req.params;
//     const { customPrice, customUnitsAvailable } = req.body;
 
//     const updateObj = {};
//     if (customPrice !== undefined) updateObj.customPrice = customPrice;
//     if (customUnitsAvailable !== undefined) updateObj.customUnitsAvailable = customUnitsAvailable;
 
//     const updated = await ShopProductStatus.findOneAndUpdate(
//       { shopId, productId },
//       { $set: updateObj },
//       { new: true }
//     );
 
//     if (!updated) {
//       return res.status(404).json({ success: false, message: "Product not found" });
//     }
 
//     res.status(200).json({
//       success: true,
//       productId: updated.productId,
//       customPrice: updated.customPrice,
//       customUnitsAvailable: updated.customUnitsAvailable,
//       message: "Updated successfully"
//     });
//   } catch (error) {
//     console.error("Error updating product", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to update product",
//     });
//   }
// };
 
const changePriceAndUnits = async (req, res) => {
  try {
    const shopId = req.shop._id;
    const { productId } = req.params;
    const { variantId } = req.query; // Optional
    const { customPrice, customUnitsAvailable } = req.body;

    const updateObj = {};
    if (customPrice !== undefined) updateObj.customPrice = customPrice;
    if (customUnitsAvailable !== undefined) updateObj.customUnitsAvailable = customUnitsAvailable;
 
    // Build query based on whether variantId is provided
    const query = {
      shopId,
      productId,
    };
 
    if (variantId) {
      query.variantId = variantId.trim();
    }
 
    // Find and update the correct ShopProductStatus entry
    const updated = await ShopProductStatus.findOneAndUpdate(
      query,
      { $set: updateObj },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Product/Variant not found for this shop" });
    }
 
    res.status(200).json({
      success: true,
      productId: updated.productId,
      variantId: updated.variantId || null,
      customPrice: updated.customPrice,
      customUnitsAvailable: updated.customUnitsAvailable,
      message: "Updated successfully"
    });
 
  } catch (error) {
    console.error("Error updating price/units", error);
    res.status(500).json({
      success: false,
      message: "Failed to update product/variant",
    });
  }
};   
 
 

 


// ✅ Add Product By Shop
const addProductByShop =  async (req, res) => {
  try {
    const shopOwnerId = req.shop._id;

    if(!shopOwnerId){
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { 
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
      barCodeImage: barcodeImageFromBody,
      variants
    } = req.body;

    let parsedVariants = [];
if (variants) {
  try {
    parsedVariants = JSON.parse(variants);
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: "Invalid format for variants",
    });
  }
}
 
    const productPhotoFront = req.files?.productPhotoFront?.[0]?.path || null;
    const productPhotoBack = req.files?.productPhotoBack?.[0]?.path || null;
    const barcodeImage = req.files?.barCodeImage?.[0]?.path || barcodeImageFromBody || null;
 
    if (!barcodeImage || !barcodeImage.startsWith("http")) {
      return res.status(400).json({
        success: false,
        message: "Valid barcode image URL is required",
      });
    }
 
    // Try to decode barcode early
    let decodedBarcode;
    try {
      decodedBarcode = await decodeBarcodeFromURL(barcodeImage);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: `Failed to extract barcode: ${error.message}`,
      });
    }
 
    // Check for existing product
    const productExists = await productModel.findOne({ barCodeValue: decodedBarcode });
    if (productExists) {
      return res.status(409).json({
        success: false,
        message: "Product with this barcode already exists",
      });
    }
 
    // Create product
    const newProduct = await productModel.create({
      productName,
      productType,
      brand,
      packOf,
      netWeight,
      shelfLife,
      nutrientContent,
      productDescription,
      price: Number(price),
      unitsAvailable,
      barCodeValue: decodedBarcode,
      productPhotoFront,
      productPhotoBack,
      barCodeImage: barcodeImage,
      shopId:shopOwnerId,
      addedByUser: { userType: "shopAdded" },
      variants: parsedVariants
    });
 
    return res.status(201).json({
      success: true,
      message: "Product By Shop Added Successfully",
      product: newProduct,
    });
 
  } catch (error) {
    console.error("Add Product Error:", error);
    return res.status(500).json({
      success: false,
      message:"Failed to Add Product By Shop",
    });
  }
};

 //✅ Bulk Import Products
const bulkImportProducts = async (req, res) => {
  try {
    const shopOwnerId = req.shop._id;
    console.log("Body:", req.body);
    console.log("File:", req.file);
 
    if(!shopOwnerId){
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const file = req.file;
    if (!file || !file.path) {
      return res.status(400).json({ success: false, message: "CSV file is required." });
    }
 
    const fileUrl = file.path; 
    const products = [];
 
    const response = await axios.get(fileUrl, { responseType: "stream" });
 
    response.data
      .pipe(csv.parse({ headers: true }))
      .on("error", (error) => {
        console.error("CSV parse error:", error);
        return res.status(500).json({ success: false, message: "CSV parsing error", error });
      })
      .on("data", (row) => {
        // Basic validation — skip incomplete rows
        if (!row.productName || !row.productType || !row.price) return;
 
        products.push({
          productName: row.productName,
          productType: row.productType,
          brand: row.brand || "",
          productDescription: row.productDescription || "",
          price: Number(row.price) || 0,
          packOf: Number(row.packOf) || 1,
          netWeight: row.netWeight || "",
          shelfLife: row.shelfLife || "",
          nutrientContent: row.nutrientContent || "",
          barCodeValue: row.barCodeValue || undefined,
          barCodeImage: row.barCodeImage || "",
          productPhotoFront: row.productPhotoFront || "",
          productPhotoBack: row.productPhotoBack || "",
          unitsAvailable: Number(row.unitsAvailable) || 0,
          addedByUser: {
            userType: "shopAdded"
          },
          shopId:shopOwnerId,
        });
      })
      .on("end", async () => {
        try {
          if (products.length === 0) {
            return res.status(400).json({
              success: false,
              message: "No valid product data found in CSV.",
            });
          }
 
          await productModel.insertMany(products);
 
          return res.status(200).json({
            success: true,
            message: "CSV File  uploaded and products inserted.",
            insertedCount: products.length,
          });
        } catch (error) {
          console.error("DB insert error:", error);
          return res.status(500).json({
            success: false,
            message: "Database insert failed",
            error,
          });
        }
      });
  } catch (error) {
    console.error("Unexpected error:", error);
    return res.status(500).json({ success: false, message: "Failed to bulk import products using CSV File"});
  }
};
 
 
 //✅ Update Shop Product Info
 const updateShopProductInfo = async (req, res) => {
  try {
    const shopOwnerId = req.shop._id;
    const { productId } = req.params;
    const { price, customUnitsAvailable } = req.body;
    const { variantId } = req.query;
 
    if (price === undefined && customUnitsAvailable === undefined) {
      return res.status(400).json({
        success: false,
        message: "At least one field (price or customUnitsAvailable) is required"
      });
    }
 
    // Find the product added by this shop
    const product = await productModel.findOne({
      _id: productId,
      shopId: shopOwnerId,
      "addedByUser.userType": "shopAdded",
      isDeleted: false
    });
 
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or not added by this shop"
      });
    }
 
    // Update unitsAvailable if provided
    if (customUnitsAvailable !== undefined) {
      product.unitsAvailable = Number(customUnitsAvailable);
    }
 
    // Handle products with variants
    if (product.variants && product.variants.length > 0) {
      if (!variantId) {
        return res.status(400).json({
          success: false,
          message: "Variant ID is required to update price for variant-based product"
        });
      }
 
      const variant = product.variants.id(variantId);
      if (!variant) {
        return res.status(404).json({
          success: false,
          message: "Variant not found in product"
        });
      }
 
      if (price !== undefined) {
        variant.price = Number(price);
      }
 
      await product.save();
 
      return res.status(200).json({
        success: true,
        message: "Variant price updated successfully",
        data: {
          productId: product._id,
          variantId: variant._id,
          updatedPrice: variant.price,
          updatedUnitsAvailable: product.unitsAvailable
        }
      });
 
    } else {
      // Product has no variants, update price at product level
      if (price !== undefined) {
        product.price = Number(price);
      }
 
      await product.save();
 
      return res.status(200).json({
        success: true,
        message: "Product price updated successfully",
        data: {
          productId: product._id,
          updatedPrice: product.price,
          updatedUnitsAvailable: product.unitsAvailable
        }
      });
    }
 
  } catch (error) {
    console.error("Update Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update product information",
    });
  }
};
 


//Just For testinmg Purpose thes controller is made
// ✅ GET Products for Shop
const getProductsForSeller = async (req, res) => {
  try {
    const shopId = req.shop._id;
    const { name } = req.query;
 
    const nameFilter = name
      ? { productName: { $regex: name, $options: "i" } }
      : {};
 
    if (!shopId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
 
    // 1. Fetch shop's own added products
    const sellerProducts = await productModel.find({
      shopId,
      isDeleted: false,
      "addedByUser.userType": "shopAdded", // fixed value
      ...nameFilter,
    })
      .select("productName netWeight price productPhotoFront packOf shelfLife nutrientContent productDescription brand productType unitsAvailable")
      .lean();
 
    // 2. Fetch admin-added product IDs which are active for this shop
    const activeStatuses = await ShopProductStatus.find({
      shopId,
      isActiveForShop: true,
    }).select("productId");
 
    const activeProductIds = activeStatuses.map((status) => status.productId);
 
    // 3. Fetch admin products based on IDs and conditions
    const adminProducts = await productModel.find({
      _id: { $in: activeProductIds },
      isDeleted: false,
      "addedByUser.userType": "AdminAdded",
      ...nameFilter,
    })
      .select("productName netWeight price productPhotoFront packOf shelfLife nutrientContent productDescription brand productType ")
      .lean();
 
    // 4. Combine and send response
    const allProducts = [...sellerProducts, ...adminProducts];
 
    return res.status(200).json({
      success: true,
      message: "All Products of shop Fetched Successfully",
      totalProducts: allProducts.length,
      currentPage: 1, // No pagination here
      data: allProducts
    });
  } catch (error) {
    console.error("Error in getProductsForSeller:", error);
    return res
      .status(500)
      .json({
        success: false,
        message: "Failed to fetch products for shop",
        error: error.message
        
       });
  }
};
 
 
 
module.exports = {
  getAdminProductsForShop,
  changePriceAndUnits,
  toggleProductVisibility,
  addProductByShop,
  updateShopProductInfo,
  bulkImportProducts,
  getProductsForSeller
};
 