const Razorpay = require("razorpay");
const Cart = require("../../models/CustomerModels/cart.model");
const Order = require("../../models/CustomerModels/order.model");
const BankDetails = require("../../models/ShopModels/bankDetails.model");
const CustomerNotification = require("../../models/CustomerModels/customerNotification.model");
const ShopNotification = require("../../models/ShopModels/shopNotification.model");
const Customer = require("../../models/CustomerModels/customer.model");
const GullakHistory = require("../../models/CustomerModels/gullak.model");
const ShopAuth = require("../../models/ShopModels/shop.model.js");
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY || "rzp_live_D3D9CzhhPmwAZe",
  key_secret: process.env.RAZORPAY_SECRET || "gTPUidHTVpnljtGjLZHUcFV4",
});
const Product = require("../../models/AdminModels/product.model");
//✅Add Shop Rating
const addShopRating = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { rating } = req.body;
    const customerId = req.customer._id;
    console.log("customerId", customerId)

    console.log("💡 Customer ID:", customerId);

    if (!shopId || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid shopId and rating (1 to 5)",
      });
    }

    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found",
      });
    }

    console.log("📊 Ratings before:", shop.ratings.filter(r => r.customerId).map(r => r.customerId.toString()));

    const existingIndex = shop.ratings.findIndex(
      (entry) => entry.customerId === customerId
    );

    if (existingIndex !== -1) {
      shop.ratings[existingIndex].rating = rating;
      shop.ratings[existingIndex].createdAt = new Date();
    } else {
      shop.ratings.push({ customerId, rating, createdAt: new Date() });
    }

    const totalRatingSum = shop.ratings.reduce((sum, r) => sum + r.rating, 0);
    const totalRatings = shop.ratings.length;
    const averageRating = totalRatingSum / totalRatings;

    shop.averageRating = averageRating;
    await shop.save();

    return res.status(200).json({
      success: true,
      message: "Rating submitted successfully",
      averageRating: averageRating.toFixed(1),
      totalRatings,
    });
  } catch (err) {
    console.error("❌ Error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to submit rating",
    });
  }
};



//✅ Buy Order From Cart And Pay Seller
const buyOrderFromCart = async (req, res) => {
  try {
    const customerId = req.customer.id;
    const {
      deliveryType,
      paymentMethod,
      useGullak = false,
      selectedAddress,
    } = req.body;

    const normalizedDeliveryType =
      deliveryType === "SelfPickup" ? "SELF_PICKUP" : "HOME_DELIVERY";

    const validPaymentMethods = ["Cash", "CARD", "PHONE_PAY", "GOOGLE_PAY"];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method. Use 'Cash', 'CARD', 'PHONE_PAY' or 'GOOGLE_PAY'",
      });
    }

    if (!["HOME_DELIVERY", "SELF_PICKUP"].includes(normalizedDeliveryType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery type. Use 'HOME_DELIVERY' or 'PICKUP'",
      });
    }

    const cart = await Cart.findOne({ customerId })
      .populate({
        path: "shopCart.shopId",
        model: "ShopAuth",
      })
      .populate({
        path: "shopCart.items.productId",
        model: "Product",
      });

    if (!cart || cart.shopCart.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    const shopCart = cart.shopCart[0]; // assuming one shop per cart
    const items = shopCart.items.map((i) => ({
      productId: i.productId._id,
      quantity: i.quantity,
      price: i.price,
    }));

    const itemTotal = items.reduce((sum, i) => sum + i.quantity * i.price, 0);
    const convenienceFee = 6;
    const platformFee = 3;
    const deliveryFee = normalizedDeliveryType === "HOME_DELIVERY" ? 40 : 0;

    const customer = await Customer.findById(customerId);
    let appliedGullak = 0;
    if (useGullak && customer.gullakPoints > 0) {
      appliedGullak = Math.min(customer.gullakPoints, itemTotal);
    }

    const finalAmount =
      itemTotal + convenienceFee + platformFee + deliveryFee - appliedGullak;

    const shopId = shopCart.shopId._id;
    const sellerBank = await BankDetails.findOne({ shopId });

    const finalAddress =
      selectedAddress || customer.location?.formattedAddress || "";
    if (normalizedDeliveryType === "HOME_DELIVERY" && !finalAddress) {
      return res.status(400).json({
        success: false,
        message: "Delivery address is required for home delivery",
      });
    }

    const totalOrders = await Order.countDocuments();
    const orderNumber = `ORD-${String(totalOrders + 1).padStart(6, "0")}`;

    let paymentLink = null;

    // Handle Online Payment
    if (paymentMethod !== "Cash") {
      if (!sellerBank) {
        return res.status(404).json({
          success: false,
          message: "Seller bank details not found for online payment",
        });
      }

      try {
        paymentLink = await razorpay.paymentLink.create({
          amount: Math.round(finalAmount * 100),
          currency: "INR",
          description: `Order payment – ₹${finalAmount}`,
          customer: {
            name: customer.name,
            email: customer.email,
            contact: customer.phoneNumber,
          },
          notify: { sms: true, email: true },
          callback_method: "get",
        });
      } catch (error) {
        console.error("Razorpay error:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to create payment link",
        });
      }
    }

    const order = await Order.create({
      customerId,
      shopId,
      items,
      deliveryType: normalizedDeliveryType,
      address: finalAddress,
      totalAmount: itemTotal,
      convenienceFee,
      platformFee,
      deliveryFee,
      gullakDiscount: appliedGullak,
      finalAmount,
      paymentMethod,
      status: paymentMethod === "Cash" ? "PLACED" : "PENDING",
      paymentStatus: "Pending",
      orderNumber,
      ...(paymentMethod !== "Cash" && {
        razorpayLinkId: paymentLink.id,
        razorpayLinkStatus: "created",
        sellerBankDetails: {
          bankName: sellerBank.bankName,
          accountHolderName: sellerBank.accountHolderName,
          accountNumber: sellerBank.accountNumber,
          ifsc: sellerBank.ifsc,
          accountType: sellerBank.accountType,
        },
      }),
    });

    // Convert to plain object and remove unwanted fields
    const filteredOrder = order.toObject();

    const fieldsToRemove = [
      "otherReason",
      "cancelDate",
      "otp",
      "isOtpVerified",
      "pickedAt",
      "deliveredAt",
      "acceptedAt",
    ];

    // Conditionally remove gullak fields if not used
    if (!useGullak) {
      fieldsToRemove.push("gullakDiscount", "gullakUsed");
    }


    fieldsToRemove.forEach(field => delete filteredOrder[field]);

    // Clear the cart after placing the order
    cart.shopCart = [];
    await cart.save();

    // Notifications
    await Promise.all([
      CustomerNotification.create({
        customerId: customerId,
        title: `Order Placed (${paymentMethod})`,
        message: `Your ${paymentMethod} order #${orderNumber} has been placed.`,
        orderId: order._id,
        type: "ORDER",
      }),
      ShopNotification.create({
        shopId,
        title: `New ${paymentMethod} Order`,
        message: `You have a new ${paymentMethod} order #${orderNumber} for ₹${finalAmount}`,
        orderId: order._id,
        type: "ORDER",
      }),
    ]);

    // Handle Gullak
    if (appliedGullak > 0) {
      customer.gullakPoints -= appliedGullak;
      await Promise.all([
        GullakHistory.create({
          customerId: customer._id,
          type: "REDEEMED",
          coins: appliedGullak,
          description: `Redeemed for ${paymentMethod} order #${orderNumber}`,
          validTill: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        }),
        CustomerNotification.create({
          customerId: customerId,
          title: "Gullak Points Redeemed",
          message: `You redeemed ${appliedGullak} Gullak points for your ${paymentMethod} order`,
          orderId: order._id,
          type: "GULLAK",
        }),
      ]);
    }

    // Handle Referral Bonus
    if (!customer.hasPlacedFirstOrder && customer.referredBy) {
      const referrer = await Customer.findById(customer.referredBy);
      if (referrer) {
        referrer.gullakPoints += 50;
        customer.hasPlacedFirstOrder = true;

        await Promise.all([
          referrer.save(),
          GullakHistory.create({
            customerId: referrer._id,
            type: "EARNED",
            coins: 50,
            description: `Referral bonus for ${customer.name}'s first ${paymentMethod} order`,
            validTill: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
          }),
          CustomerNotification.create({
            customerId: referrer._id,
            title: "Referral Bonus",
            message: `You earned 50 Gullak points for referring ${customer.name}`,
            type: "GULLAK",
          }),
        ]);
      }
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: `Order placed successfully. ${paymentMethod === "Cash" ? "Payment pending on delivery." : "Complete the payment via the link."}`,
      newOrder: filteredOrder
    });
  } catch (error) {
    console.error("Order placement error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process order",
    });
  }
};


//✅ Get Customer Order By Id
const getCustomerOrderById = async (req, res) => {
  const { orderId } = req.params;
  const customerId = req.customer._id;
 
  try {
    const order = await Order.findOne(
      {
        _id: orderId,
        customerId,
      }
    )
      .select("-otherReason -cancelDate -platformFee -convenienceFee")
      .populate("customerId", "customerName phoneNumber")
      .populate("shopId", "shopName")
      .populate(
        "items.productId",
        "productName netWeight productPhotoFront"
      );
 
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found for this customer.",
      });
    }
 
    let orderObj = order.toObject();
 
    // Remove gullak fields if not used
    if (!orderObj.gullakUsed) {
      delete orderObj.gullakDiscount;
      delete orderObj.gullakUsed;
    }
 
    // Remove all keys with null values
    Object.keys(orderObj).forEach((key) => {
      if (orderObj[key] === null) {
        delete orderObj[key];
      }
    });
 
    return res.status(200).json({
      success: true,
      message: "Delivered order details fetched successfully.",
      order: orderObj,
    });
  } catch (error) {
    console.error("Error in getCustomerOrderById:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching the order details.",
    });
  }
};
 
 
//✅ Get All Orders With Shop Details
const getAllOrdersWithShopDetails = async (req, res) => {
  try {
    // Fetch all orders (modify filter if needed)
    const orders = await Order.find()
      .populate("shopId", "shopName  optionsAvailable")
      .populate("items.productId");
 
    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "No orders found.",
      });
    }
 
    // Process each order and its items
    const result = await Promise.all(
      orders.map(async (order) => {
        const shopDetails = order.shopId
          ? {
              shopName: order.shopId.shopName,
               optionsAvailable: order.shopId. optionsAvailable,
              shopId: order.shopId._id.toString(),
            }
          : null;
 
        // For each item, check product details and shopId fallback logic
        const items = await Promise.all(
          order.items.map(async (item) => {
            const product = item.productId;
            if (!product) return null;
 
            // Determine the actual shopId for the product
            let productShopId = product.shopId;
            let productShopDetails = null;
 
            if (!productShopId) {
              // Find shopId from ShopProductStatus for this product
              const sps = await ShopProductStatus.findOne({
                productId: product._id,
              }).populate("shopId", "shopName  optionsAvailable");
 
              if (sps && sps.shopId) {
                productShopId = sps.shopId._id;
                productShopDetails = {
                  shopName: sps.shopId.shopName,
                   optionsAvailable: sps.shopId. optionsAvailable,
                  shopId: sps.shopId._id.toString(),
                };
              }
            } else {
              // Use shopId from product document, fetch shop details if not already loaded
              if (!shopDetails || shopDetails.shopId !== productShopId.toString()) {
                const shop = await ShopAuth.findById(productShopId, "shopName  optionsAvailable");
                if (shop) {
                  productShopDetails = {
                    shopName: shop.shopName,
                     optionsAvailable: shop. optionsAvailable,
                    shopId: shop._id.toString(),
                  };
                }
              } else {
                productShopDetails = shopDetails;
              }
            }
 
            // Get product variant info if variants exist and if order item price matches any variant
            let variantInfo = null;
            if (product.variants && product.variants.length) {
              // Find variant whose price matches item.price (you may adjust matching criteria)
              const variant = product.variants.find(
                (v) => v.price === item.price
              );
              if (variant) {
                variantInfo = {
                  label: variant.label,
                  price: variant.price,
                };
              } else {
                // If no matching variant, fallback
                variantInfo = {
                  label: null,
                  price: item.price,
                };
              }
            }
 
            return {
              productId: product._id.toString(),
              productName: product.productName,
              variantLabel: variantInfo ? variantInfo.label : null,
              variantPrice: variantInfo ? variantInfo.price : product.price,
              netWeight: variantInfo ? null : product.netWeight,
              productShopDetails, // the shop info for product
              quantity: item.quantity,
            };
          })
        );
 
        return {
          orderId: order._id.toString(),
          deliveryType:order.deliveryType,
          otp:order.otp,
          orderStatus: order.orderStatus,
          deliveryStatus: order.deliveryStatus,
          shopDetails,
          items: items.filter((i) => i !== null),
        };
      })
    );
 
    return res.status(200).json({
      success: true,
      message: "Orders with shop and product details fetched successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Error in getAllOrdersWithShopDetails:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching orders.",
    });
  }
};

// ✅ Dropdown API for Order Cancel Reasons
const getCancelReasonDropdown = async (req, res) => {
  try {
    const cancelReasons = [
      "I want to change the product",
      "Not available at the delivery time",
      "Price is too high",
      "I ordered the wrong product",
      "I found a better deal elsewhere",
      "Delivery is taking too long",
      "Product no longer needed",
      "Other",
    ];

    return res.status(200).json({
      success: true,
      cancelReasons,
    });
  } catch (error) {
    console.error("Error fetching cancel reasons:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// ✅ Cancel Order Controller
const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { cancelReason, otherReason } = req.body;
    const customerId = req.customer._id; // assuming auth middleware sets req.customer

    // 1️⃣ Find the order
    const order = await Order.findOne({ _id: orderId, customerId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or does not belong to you",
      });
    }

    // 2️⃣ Check if order is already delivered or cancelled
    if (order.orderStatus === "DELIVERED") {
      return res.status(400).json({
        success: false,
        message: "Delivered order cannot be cancelled",
      });
    }
    if (order.orderStatus === "ORDER CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Order is already cancelled",
      });
    }

    // 3️⃣ Update order status & cancellation details
    order.orderStatus = "ORDER CANCELLED";
    order.deliveryStatus = "CANCELLED";
    order.cancelReason = cancelReason;
    order.otherReason = cancelReason === "Other" ? otherReason : null;
    order.cancelDate = new Date();

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  buyOrderFromCart,
  addShopRating,
  getCustomerOrderById,
  getAllOrdersWithShopDetails,
  getCancelReasonDropdown,
  cancelOrder,
};
