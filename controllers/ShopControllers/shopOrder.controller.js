const Order = require("../../models/CustomerModels/order.model");
const CustomerNotification = require("../../models/CustomerModels/customerNotification.model");
const ShopNotification = require("../../models/ShopModels/shopNotification.model");
const formatOrderResponse = require("../../utils/formatOrderRespone");
const ShopAuth = require("../../models/ShopModels/shop.model");

//✅ Get Order Details
const generateOtp = () => Math.floor(1000 + Math.random() * 9000).toString();

const getOrderDetails = async (req, res) => {
  const { orderId } = req.params;
  const shopId = req.shop._id;
  const shop = await ShopAuth.findById(shopId);
  if (!shop) {
    return res.status(404).json({ success: false, message: "Shop not found." });
  }
  try {
    const order = await Order.findById(orderId)
      .populate("customerId", "customerName phoneNumber")
      .populate("shopId", "shopName")
      .populate("items.productId", "productName netWeight productPhotoFront");
 
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
 
    const formatted = formatOrderResponse(order);
    return res.status(200).json({
      success: true,
      message: "Order details fetched successfully.",
      data: formatted,
    });
  } catch (error) {
    console.error("Error to getOrderDetails:", error);
    return res.status(500).json({ success: false, message: "An error occurred while fetching order details." });
  }
};
 
//✅ Accept Order
const acceptOrder = async (req, res) => {
  const { orderId } = req.params;
  const shopId = req.shop._id;
  const shop = await ShopAuth.findById(shopId);
  if (!shop) {
    return res.status(404).json({ success: false, message: "Shop not found." });
  }
  try {
    const order = await Order.findById(orderId)
      .populate("customerId", "customerName phoneNumber")
      .populate("items.productId", "productName netWeight productPhotoFront");
 
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
 
    if (order.orderStatus !== "PENDING") {
      return res.status(400).json({ success: false, message: "Order already accepted or cancelled." });
    }
 
    order.orderStatus = "PROCESSING"; 
    order.acceptedAt = new Date();
    await order.save();
 
    // Notify customer
    await CustomerNotification.create({
      customerId: order.customerId._id,
      title: "Order Accepted",
      message: `Your order ${order.orderNumber} has been accepted and is being processed.`,
      orderId: order._id,
      type: "ORDER",
    });
 
    const formatted = formatOrderResponse(order);
    return res.status(200).json({
      success: true,
      message: "Order accepted successfully.",
      orderDetails: formatted,
    });
  } catch (error) {
    console.error("Accept order error:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

// 🟩 Cancel an order (with reason)
const cancelOrder = async (req, res) => {
  const { orderId } = req.params;
  const { cancelReason } = req.body;
 
  try {
    const order = await Order.findById(orderId)
      .populate("customerId", "customerName phoneNumber")
      .populate("items.productId", "productName netWeight productPhotoFront");
 
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
 
    if (["DELIVERED", "CANCELLED"].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: `Order already ${order.orderStatus.toLowerCase()}.` });
    }
 
    order.orderStatus = "CANCELLED";
    order.deliveryStatus = "CANCELLED";
    order.cancelReason = cancelReason;
    order.cancelDate = new Date();
    await order.save();
 
    // Notify customer
    await CustomerNotification.create({
      customerId: order.customerId._id,
      title: "Order Cancelled",
      message: `Your order ${order.orderNumber} has been cancelled. Reason: ${cancelReason}`,
      orderId: order._id,
      type: "CANCEL",
    });
 
    const formatted = formatOrderResponse(order);
    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: formatted,
    });
  } catch (error) {
    console.error("Cancel order error:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};
 

// 🟩 Cancel Reason Dropdown
const cancelReasonDropdown = async (req, res) => {
  try {
    const cancelReasons = [
      "I want to change the Product",
      "Not available on the delivery time",
      "Price High",
      "I ordered wrong Product",
      "Vehicle Mechanical Issue",
      "Not Feeling Well",
      "Emergency or Personal Reason",
      "Rescheduling After Sometime",
      "Other",
    ];
    return res.status(200).json({ cancelReasons });
  } catch (error) {
    console.error("Error fetching cancel reasons:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// 🟩 Get list of allowed cancellation reasons (UI support)
const getCancelReasons = async (req, res) => {
  try {
    const cancelReasons = [
      "Customer requested cancellation",
      "Out of stock",
      "Unable to deliver on time",
      "Wrong pricing / listing",
      "Other",
    ];
    return res.status(200).json({ success: true, cancelReasons });
  } catch (error) {
    console.error("Error fetching cancel reasons:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

 
// 🟩 Mark order as packed (from PROCESSING to PACKED)
const markAsPacked = async (req, res) => {
  const { orderId } = req.params;
  const shopId = req.shop._id;
  const shop = await ShopAuth.findById(shopId);
  if (!shop) {
    return res.status(404).json({ success: false, message: "Shop not found." });
  }
  try {
    const order = await Order.findById(orderId)
      .populate("customerId", "customerName phoneNumber")
      .populate("items.productId", "productName netWeight productPhotoFront");
 
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
 
    if (order.orderStatus !== "PROCESSING") {
      return res.status(400).json({ success: false, message: "Order not in processing state." });
    }
 
    order.orderStatus = "PACKED";
    await order.save();
 
    // Notify customer
    await CustomerNotification.create({
      customerId: order.customerId._id,
      title: "Order Packed",
      message: `Your order ${order.orderNumber} has been packed.`,
      orderId: order._id,
      type: "ORDER",
    });
 
    const formatted = formatOrderResponse(order);
    return res.status(200).json({
      success: true,
      message: "Order marked as packed.",
      data: formatted,
    });
  } catch (error) {
    console.error("Error in markAsPacked:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};
 

  //✅ Ready For Pickup
  const readyForPickup = async (req, res) => {
    const { orderId } = req.params;
    const shopId = req.shop._id;
    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }
    try {
      const order = await Order.findById(orderId)
        .populate("customerId", "customerName phoneNumber")
        .populate("shopId", "shopName")
        .populate("items.productId", "productName netWeight productPhotoFront");

        console.log("order", order)
   
      if (!order || order.deliveryType !== "SELF_PICKUP" || order.orderStatus !== "PACKED") {
        return res.status(400).json({ success: false, message: "Invalid pickup request." });
      }
   
      const otp = generateOtp();
      order.otp = otp;
      order.isOtpVerified = false;
      order.orderStatus = "READY_FOR_PICKUP";
      await order.save();
   
      // Notify customer and shop
      await CustomerNotification.create({
        customerId: order.customerId._id,
        title: "Pickup OTP Generated",
        message: `Use the last 2 digits of this OTP (${otp.slice(-2)}) to pick up order ${order.orderNumber}.`,
        orderId: order._id,
        type: "ORDER",
      });
   
      await ShopNotification.create({
        shopId: order.shopId._id,
        title: "Pickup OTP",
        message: `Customer OTP for order ${order.orderNumber}: ${otp}`,
        orderId: order._id,
        type: "ORDER",
      });
   
      const formatted = formatOrderResponse(order, true);
      return res.status(200).json({
        success: true,
        message: "Order Ready For Pickup And  OTP generated Successfully.",
        data: formatted,
        otpLastTwoDigits: otp.slice(-2),  // shown to customer
      });
    } catch (error) {
      console.error("Error in readyForPickup:", error);
      return res.status(500).json({ success: false, message: "Error generating OTP." });
    }
  };
   
  // 🟩 Generate OTP for delivery (HOME_DELIVERY)
  const readyForDeliveryOtp = async (req, res) => {
    const { orderId } = req.params;
    const shopId = req.shop._id;
    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }
    try {
      const order = await Order.findById(orderId)
        .populate("customerId", "customerName phoneNumber")
        .populate("shopId", "shopName")
        .populate("items.productId", "productName netWeight productPhotoFront");
   
      if (!order || order.deliveryType !== "HOME_DELIVERY" || order.orderStatus !== "PACKED") {
        return res.status(400).json({ success: false, message: "Invalid delivery request." });
      }
   
      const otp = generateOtp();
      order.otp = otp;
      order.isOtpVerified = false;
      order.orderStatus = "READY_FOR_PICKUP";
      await order.save();
   
      // Notify customer and shop
      await CustomerNotification.create({
        customerId: order.customerId._id,
        title: "Delivery OTP Generated",
        message: `Use the last 2 digits of this OTP (${otp.slice(-2)}) to receive order ${order.orderNumber}.`,
        orderId: order._id,
        type: "DELIVERY",
      });
   
      await ShopNotification.create({
        shopId: order.shopId._id,
        title: "Delivery OTP",
        message: `Customer OTP for order ${order.orderNumber}: ${otp}`,
        orderId: order._id,
        type: "DELIVERY",
      });
   
      const formatted = formatOrderResponse(order, true);
      return res.status(200).json({
        success: true,
        message: "Delivery OTP generated.",
        data: formatted,
        otpLastTwoDigits: otp.slice(-2),
        otpFirstTwoDigits: otp.slice(0, 2),
      });
    } catch (error) {
      console.error("Error in readyForDeliveryOtp:", error);
      return res.status(500).json({ success: false, message: "Error generating OTP." });
    }
  };
   
  // 🟩 Complete the order after OTP verification (Delivery or Pickup)
  const completeOrder = async (req, res) => {
    const { orderId } = req.params;
    const { lastTwoDigits } = req.body || {};
    const shopId = req.shop._id;
    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }
   
    try {
      const order = await Order.findById(orderId)
        .populate("customerId", "customerName phoneNumber")
        .populate("items.productId", "productName netWeight productPhotoFront");
   
      if (!order || order.orderStatus !== "READY_FOR_PICKUP" || !order.otp) {
        return res.status(400).json({ success: false, message: "Order is not eligible for delivery." });
      }
   
      // OTP check
      if (order.otp.slice(-2) !== lastTwoDigits) {
        return res.status(400).json({ success: false, message: "OTP verification failed." });
      }
   
      order.orderStatus = "DELIVERED";
      order.deliveryStatus = "DELIVERED";
      order.isOtpVerified = true;
      order.pickedAt = new Date();
      await order.save();
   
      // Notify customer
      await CustomerNotification.create({
        customerId: order.customerId._id,
        title: "Order Delivered",
        message: `Your order ${order.orderNumber} has been successfully delivered.`,
        orderId: order._id,
        type: "DELIVERY",
      });
   
      const formatted = formatOrderResponse(order);
      return res.status(200).json({
        success: true,
        message: "Order marked as delivered.",
        data: formatted,
      });
    } catch (error) {
      console.error("Complete order error:", error);
      return res.status(500).json({ success: false, message: "Error completing order." });
    }
  };
   

  module.exports = {
    getOrderDetails,
    acceptOrder,
    cancelOrder,
    getCancelReasons,
    readyForDeliveryOtp,
    completeOrder,
    markAsPacked,
    readyForPickup,
  };
 