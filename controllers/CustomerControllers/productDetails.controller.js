const Product = require("../../models/AdminModels/product.model");
const ShopProductStatus = require("../../models/ShopModels/shopProductStatus.model");

const getProductDetails = async (req, res) => {
  try {
    const { productId, shopId } = req.query;
 
    if (!productId || !shopId) {
      return res.status(400).json({
        success: false,
        message: "Product ID and Shop ID are required"
      });
    }
 
    // 🔍 Fetch the product
    const product = await Product.findOne({
      _id: productId,
      isDeleted: false
    })
      .populate({ path: "shopId", select: "shopName" }) // needed for shop-added product only
      .lean();
 
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }
 
    // ✅ Check if it's a shop-added product
    const isShopAddedProduct =
      product.addedByUser?.userType === "shopAdded" &&
      product.shopId?._id?.toString() === shopId;
 
    if (isShopAddedProduct) {
      // ✅ Return shop-added product directly
      return res.status(200).json({
        success: true,
        message: "Shop-added product details fetched successfully",
        data: {
          _id: product._id,
          productName: product.productName,
          brand: product.brand,
          price: product.price,
          unitsAvailable:product.unitsAvailable,
          productType: product.productType,
          packOf: product.packOf,
          netWeight: product.netWeight,
          shelfLife: product.shelfLife,
          nutrientContent: product.nutrientContent,
          productDescription: product.productDescription,
          variants: product.variants || [],
          productImages: {
            frontPhoto: product.productPhotoFront || "",
            backPhoto: product.productPhotoBack || ""
          },
          shopName: product.shopId?.shopName || ""
        }
      });
    }
 
    // 🔍 Else: It's an Admin-added product → Check ShopProductStatus for activation
    const statusList = await ShopProductStatus.find({
      productId,
      shopId,
      isActiveForShop: true
    }).populate({ path: "shopId", select: "shopName" }) // populate shopName from Shop
.lean();
    if (!statusList || statusList.length === 0) {
      return res.status(403).json({
        success: false,
        message: "Product is not activated for this shop"
      });
    }
const shopName = statusList[0]?.shopId?.shopName || "";
    const hasVariants = product.variants && product.variants.length > 0;
    let responseVariants = [];
 
    if (hasVariants) {
      responseVariants = statusList.map((status) => {
        const matchedVariant = product.variants.find(
          (v) => v._id.toString() === status.variantId?.toString()
        );
 
        return {
          variantId: matchedVariant?._id || status.variantId || "",
          label: matchedVariant?.label || "",
          price: status.customPrice ?? matchedVariant?.price ?? 0,
           unitsAvailable: status.customUnitsAvailable ?? 0
        };
      });
    }
 
    return res.status(200).json({
      success: true,
      message: "Admin-added product details fetched successfully",
      data: {
        _id: product._id,
        productName: product.productName,
        brand: product.brand,
        price: !hasVariants ? (statusList[0]?.customPrice ?? 0) : undefined,
    unitsAvailable: !hasVariants ? (statusList[0]?.customUnitsAvailable ?? 0) : undefined,
        productType: product.productType,
        packOf: product.packOf,
        netWeight: product.netWeight,
        shelfLife: product.shelfLife,
        nutrientContent: product.nutrientContent,
        productDescription: product.productDescription,
        variants: hasVariants ? responseVariants : [],
        productImages: {
          frontPhoto: product.productPhotoFront || "",
          backPhoto: product.productPhotoBack || ""
        },
        shopName:shopName,
      }
    });
  } catch (error) {
    console.error("Error in getProductDetails:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product details"
    });
  }
};

module.exports = {
  getProductDetails
};
