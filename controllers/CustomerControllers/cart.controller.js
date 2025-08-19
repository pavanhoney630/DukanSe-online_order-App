const Cart = require("../../models/CustomerModels/cart.model");
const Product = require("../../models/AdminModels/product.model");
const ShopProductStatus = require("../../models/ShopModels/shopProductStatus.model")
const ShopAuth = require("../../models/ShopModels/shop.model")

// ✅ Add product to cart
const addToCart = async (req, res) => {
  try {
    const { quantity, variantId } = req.body;
    const { productId } = req.params;
    const customerId = req.customer.id;

    const parsedQuantity = Number(quantity);
    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid quantity" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    let shopId = product.shopId;
    let price = null;
    let variantLabel = null;

    // Variant logic
    if (product.variants?.length) {
      if (!variantId) {
        return res.status(400).json({
          success: false,
          message: "Variant ID is required for this product",
        });
      }

      const variant = product.variants.find(
        (v) => v._id.toString() === variantId
      );
      if (!variant) {
        return res
          .status(404)
          .json({ success: false, message: "Variant not found" });
      }

      price = variant.price;
      variantLabel = variant.label;
    } else {
      price = product.price;
    }

    //  Fallback: get shopId from ShopProductStatus if not found on product
    if (!shopId) {
      const shopStatus = await ShopProductStatus.findOne({ productId });
      if (!shopStatus) {
        return res.status(400).json({
          success: false,
          message: "No associated shop found for this product",
        });
      }
      shopId = shopStatus.shopId;
      if (shopStatus.customPrice != null) {
        price = shopStatus.customPrice;
      }
    }

    // Find or create cart
    let cart = await Cart.findOne({ customerId });
    if (!cart) {
      cart = new Cart({ customerId, shopCart: [], finalAmount: 0 });
    }

    //Enforce single-shop rule
    const existingShopIds = cart.shopCart.map((entry) =>
      entry.shopId.toString()
    );
    const isDifferentShopInCart =
      existingShopIds.length > 0 && !existingShopIds.includes(shopId.toString());

    if (isDifferentShopInCart) {
      const existingShop = await ShopAuth.findById(existingShopIds[0]);
      const existingShopName = existingShop?.shopName || "another shop";

      return res.status(403).json({
        success: false,
        message: `Products from another shop (${existingShopName}) are already in your cart. Please complete or clear your current order before adding products from a different shop.`,
      });
    }

    // Find shop entry in cart
    let shopEntry = cart.shopCart.find(
      (entry) => entry.shopId.toString() === shopId.toString()
    );

    // If not found, create a new one
    if (!shopEntry) {
      cart.shopCart.push({
        shopId,
        items: [],
        shopItemsTotalAmount: 0,
      });
      shopEntry = cart.shopCart[cart.shopCart.length - 1];
    }

    // ✅ Check if item already exists
    const existingItem = shopEntry.items.find(
      (item) =>
        item.productId.toString() === productId &&
        (product.variants?.length
          ? item.variantId?.toString() === variantId
          : !item.variantId)
    );

    if (existingItem) {
      existingItem.quantity += parsedQuantity;
    } else {
      shopEntry.items.push({
        productId,
        quantity: parsedQuantity,
        price,
        variantId: variantId || undefined,
        variantLabel: variantLabel || undefined,
      });
    }

    // ✅ Recalculate totals
    shopEntry.shopItemsTotalAmount = shopEntry.items.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0
    );

    cart.finalAmount = cart.shopCart.reduce(
      (total, shop) => total + shop.shopItemsTotalAmount,
      0
    );

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Item added to cart",
      cart,
    });
  } catch (error) {
    console.error("Error adding to cart:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to add item to cart",
      error: error.message,
    });
  }
};



//✅ Get cart
const getCart = async (req, res) => {
  try {
    const customerId = req.customer.id;
 
    const cart = await Cart.findOne({ customerId });
 
    if (!cart || cart.shopCart.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Cart is empty",
        cart: {
          shopCart: [],
          finalAmount: 0,
          totalItemCount: 0,
        },
      });
    }
 
    let totalItemCount = 0;
 
    // Manual population of productId inside items[]
    const formattedShopCart = await Promise.all(
      cart.shopCart.map(async (shopEntry) => {
        const shop = await ShopAuth.findById(shopEntry.shopId).select(
          "shopName image"
        );
 
        const populatedItems = await Promise.all(
          shopEntry.items.map(async (item) => {
            const product = await Product.findById(item.productId).select(
              "productName price productPhotoFront netWeight"
            );
 
            const formattedItem = {
              productId: product?._id,
              productName: product?.productName,
              productPhoto: product?.productPhotoFront,
              quantity: item.quantity,
              price: item.price,
              totalPrice: item.quantity * item.price,
            };
 
            if (item.variantId) {
              formattedItem.variantId = item.variantId;
              formattedItem.variantLabel = item.variantLabel;
            } else {
              formattedItem.weight = product?.netWeight || null;
            }
 
            return formattedItem;
          })
        );
 
        totalItemCount += populatedItems.length;
 
        return {
          _id: shopEntry._id,
          shopId: shopEntry.shopId,
          shopName: shop?.shopName,
          shopImage: shop?.image,
          shopItemCount: populatedItems.length,
          items: populatedItems,
          shopItemsTotalAmount: shopEntry.shopItemsTotalAmount,
        };
      })
    );
 
    return res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      cart: {
        shopCart: formattedShopCart,
        finalAmount: cart.finalAmount,
        totalItemCount,
      },
    });
  } catch (error) {
    console.error("Get Cart Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get cart",
      error: error.message,
    });
  }
};
 
//✅ Get cart item count
const getCartItemCount = async (req, res) => {
  try {
    const customerId = req.customer.id;

    const cart = await Cart.findOne({ customerId });

    if (!cart || cart.shopCart.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        message: "Cart is empty",
      });
    }

    const distinctItemCount = cart.shopCart.length;
    console.log("distinctItemCount", distinctItemCount);``

    return res.status(200).json({
      success: true,
      message: "Distinct cart item count fetched successfully",
      count: distinctItemCount,
    });
  } catch (error) {
    console.error("Cart count error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get cart item count",
      error: error.message,
    });
  }
};

 
// ✅ Increment product quantity in cart
const incrementCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    let { variantId } = req.query;
 
    // Normalize variantId
    if (!variantId || variantId === "undefined" || variantId === "null") {
      variantId = null;
    }
 
    const customerId = req.customer.id;
 
    const cart = await Cart.findOne({ customerId });
    if (!cart) {
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });
    }
 
    let itemFound = false;
 
    // Loop through shopCart and update if matching item found
    for (let shopEntry of cart.shopCart) {
      for (let item of shopEntry.items) {
        const isSameProduct = item.productId.toString() === productId;
 
        const itemVariantId = item.variantId ? item.variantId.toString() : null;
        const requestedVariantId = variantId ? variantId.toString() : null;
 
        const isMatch = isSameProduct && itemVariantId === requestedVariantId;
 
        if (isMatch) {
          item.quantity += 1;
          itemFound = true;
        }
      }
 
      // If any items exist in this shop, update that shop’s total
      if (shopEntry.items.length > 0) {
        shopEntry.shopItemsTotalAmount = shopEntry.items.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0
        );
      }
    }
 
    if (!itemFound) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }
 
    // Update final cart total
    cart.finalAmount = cart.shopCart.reduce(
      (sum, shop) => sum + shop.shopItemsTotalAmount,
      0
    );
 
    await cart.save();
 
    return res.status(200).json({
      success: true,
      message: "Item quantity incremented",
      cart,
    });
  } catch (error) {
    console.error("Increment Cart Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
 
 

 
// ✅ Decrement product quantity in cart
const decrementCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    let { variantId } = req.query;
 
    const customerId = req.customer.id;
 
    // Normalize variantId
    if (!variantId || variantId === "undefined" || variantId === "null") {
      variantId = null;
    }
 
    const cart = await Cart.findOne({ customerId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }
 
    let itemFound = false;
 
    // Loop through shopCart in reverse to safely remove entries
    for (let i = cart.shopCart.length - 1; i >= 0; i--) {
      const shopEntry = cart.shopCart[i];
 
      // Loop through items in reverse
      for (let j = shopEntry.items.length - 1; j >= 0; j--) {
        const item = shopEntry.items[j];
 
        const isSameProduct = item.productId.toString() === productId;
        const itemVariantId = item.variantId ? item.variantId.toString() : null;
        const requestedVariantId = variantId ? variantId.toString() : null;
 
        const isMatch = isSameProduct && itemVariantId === requestedVariantId;
 
        if (isMatch) {
          itemFound = true;
 
          if (item.quantity > 1) {
            item.quantity -= 1;
          } else {
            // Remove item from shop if quantity drops to 0
            shopEntry.items.splice(j, 1);
          }
        }
      }
 
      // If no items remain for this shop, remove the shop
      if (shopEntry.items.length === 0) {
        cart.shopCart.splice(i, 1);
      } else {
        // Update shop's total
        shopEntry.shopItemsTotalAmount = shopEntry.items.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0
        );
      }
    }
 
    if (!itemFound) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }
 
    // Recalculate final cart total
    cart.finalAmount = cart.shopCart.reduce(
      (sum, shop) => sum + shop.shopItemsTotalAmount,
      0
    );
 
    await cart.save();
 
    return res.status(200).json({
      success: true,
      message: "Item quantity decremented",
      cart,
    });
  } catch (error) {
    console.error("Decrement Cart Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
 
// ✅ Remove item from cart
const removeParticularItemFromCart  = async (req, res) => {
  try {
    const { productId } = req.params;
    let { variantId } = req.query;
    const customerId = req.customer.id;
 
    // Normalize variantId
    if (!variantId || variantId === "undefined" || variantId === "null") {
      variantId = null;
    }
 
    const cart = await Cart.findOne({ customerId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }
 
    let itemFound = false;
 
    // Traverse through each shopCart
    for (let i = cart.shopCart.length - 1; i >= 0; i--) {
      const shopEntry = cart.shopCart[i];
 
      // Filter out the item from this shop's items
      const originalItemsLength = shopEntry.items.length;
      shopEntry.items = shopEntry.items.filter((item) => {
        const isSameProduct = item.productId.toString() === productId;
        const itemVariantId = item.variantId ? item.variantId.toString() : null;
        const requestedVariantId = variantId ? variantId.toString() : null;
 
        const isMatch = isSameProduct && itemVariantId === requestedVariantId;
 
        if (isMatch) itemFound = true;
 
        return !isMatch; // Keep all items that do NOT match
      });
 
      // If all items are removed, remove the whole shopCart entry
      if (shopEntry.items.length === 0) {
        cart.shopCart.splice(i, 1);
      } else {
        // Update shop total
        shopEntry.shopItemsTotalAmount = shopEntry.items.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0
        );
      }
    }
 
    if (!itemFound) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }
 
    // Recalculate cart total
    cart.finalAmount = cart.shopCart.reduce(
      (sum, shop) => sum + shop.shopItemsTotalAmount,
      0
    );
 
    await cart.save();
 
    return res.status(200).json({
      success: true,
      message: "Item removed from cart",
      cart,
    });
  } catch (error) {
    console.error("Remove item error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
 

//✅ Save for later
const saveForLater = async (req, res) => {
  try {
    const customerId = req.customer.id;
    const { productId } = req.params;

    const cart = await Cart.findOne({ customerId });

    if (!cart) {
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (itemIndex === -1) {
      return res
        .status(404)
        .json({ success: false, message: "Item not found in cart" });
    }

    const itemToSave = cart.items[itemIndex];

    cart.items.splice(itemIndex, 1);

    cart.savedForLater.push(itemToSave);

    cart.totalAmount = cart.items.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0
    );

    await cart.save();

   return res.status(200).json({
      success: true,
      message: "Item moved to Save For Later",
      cart,
    });
  } catch (error) {
   return res
      .status(500)
      .json({ success: false, message: "Server Error", error: error.message });
  }
};

//✅ Move to cart
const moveToCart = async (req, res) => {
  try {
    const customerId = req.customer.id;
    const { productId } = req.params;

    const cart = await Cart.findOne({ customerId });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const savedItemIndex = cart.savedForLater.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (savedItemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Item not found in saved for later",
      });
    }

    //Get saved item
    const savedItem = cart.savedForLater[savedItemIndex];

    const existingCartItem = cart.items.find(
      (item) => item.productId.toString() === productId
    );

    if (existingCartItem) {
      existingCartItem.quantity += savedItem.quantity;
    } else {
      cart.items.push({
        productId: savedItem.productId,
        quantity: savedItem.quantity,
        price: savedItem.price,
      });
    }

    cart.savedForLater.splice(savedItemIndex, 1);

    cart.totalAmount = cart.items.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0
    );

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Item moved to cart",
      cart,
    });
  } catch (error) {
    console.error("Move to cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to move item to cart",
      error: error.message,
    });
  }
};
 
// ✅ Clear cart
const clearCart = async (req, res) => {
  try {
    const customerId = req.customer.id;
    const cart = await Cart.find({ customerId });
 
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });
 
    await Cart.deleteMany({ customerId });
 
   return res.status(200).json({ success: true, message: "All Carts Items Removed Successfully", });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to clear cart",
      error: error.message,
    })
  }
};
 
module.exports = {
  addToCart,
  getCart,
  getCartItemCount,
  incrementCartItem,
  decrementCartItem,
  removeParticularItemFromCart,
  clearCart,
  saveForLater,
  moveToCart,
};
