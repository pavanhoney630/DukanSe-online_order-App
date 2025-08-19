const Order = require("../../models/CustomerModels/order.model");
 
 // ✅ Get seller orders
const getSellerOrders = async (req, res) => {
  try {
    const { tab } = req.query;
    const shopId = req.shop._id;
    if (!shopId) {
      return res.status(401).json({ success: false, message: "Unauthorized: shopId not found" });
    }
 
    // 1. Map tab to orderStatus filter
    let statusFilter;
    switch (tab) {
      case "New":
        statusFilter = ["PENDING"];
        break;
      case "Accepted":
        statusFilter = ["ACCEPTED", "PROCESSING", "PACKED", "PLACED", "DELIVERED"];
        break;
      case "Cancelled":
        statusFilter = ["CANCELLED"];
        break;
      default:
        return res.status(400).json({ success: false, message: "Invalid tab name" });
    }
 
    const orders = await Order.find({
      shopId: shopId,
      orderStatus: { $in: statusFilter },
    })
      .populate("userId", "name")
      .populate("items.productId", "productName")
      .sort({ createdAt: -1 });
 
    const formatted = orders.map((order) => ({
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerName: order.userId?.name || "N/A",
      address: order.deliveryType === "SELF_PICKUP" ? "Self Pickup" : order.address,
      itemsOrdered: order.items.map((item) => `${item.productId?.productName} - ${item.quantity} qty`).join(", "),
      deliveryType: order.deliveryType === "HOME_DELIVERY" ? "Home Delivery" : "Self Pickup",
      finalAmount: order.finalAmount,
      orderStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
    }));
 
      return res.status(200).json({
          success: true,
          message: "Seller orders fetched successfully",
          orders: formatted
      });
  } catch (err) {
    console.error("Error fetching seller orders:", err);
      return res.status(500).json({
          success: false,
          message: "failed to fetch seller orders",
      });
  }
};
 
module.exports = { getSellerOrders };