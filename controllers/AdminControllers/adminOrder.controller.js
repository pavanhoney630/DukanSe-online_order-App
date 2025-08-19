
const Order = require("../../models/CustomerModels/order.model");
const ShopAuth = require("../../models/ShopModels/shop.model");
// const{ parseDDMMYYYY }= require("../../utils/dateFormat");



function parseDDMMYYYY(dateStr) {
  const [day, month, year] = dateStr.split('/').map(Number);
  return new Date(year, month - 1, day);
}

//✅ Get All Orders
const getOrders = async (req, res) => {
  // ✅ Utility to parse dd/mm/yyyy


  try {
    let {
      page = 1,
      limit = 10,
      search = "", // for orderNumber
      sortOrder = "",
      fromDate,
      toDate,
      deliveryType = "All"
    } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    const filter = {};

    // 🔹 Search by Order Number
    if (search && search.trim() !== "") {
      filter.orderNumber = { $regex: search, $options: "i" };
    }

    // 🔹 Date range filter
    if (fromDate && toDate) {
      const start = parseDDMMYYYY(fromDate);
      const end = parseDDMMYYYY(toDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    }

    // 🔹 Delivery Type filter
    if (deliveryType && deliveryType !== "All") {
      filter.deliveryStatus = deliveryType.toUpperCase();
    }

    // 🔹 Fetch total count and orders together
    const [totalOrders, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .populate("shopId", "shopName")
        .sort(sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          "orderNumber createdAt orderStatus deliveryStatus paymentStatus deliveryType gullakUsed"
        ),
    ]);

    const totalPages = Math.ceil(totalOrders / limit);

    res.json({
      success: true,
      totalOrders,
      totalPages,
      currentPage: page,
      hasPrevious: page > 1,
      hasNext: page < totalPages,
      AllOrders:orders.map((order)=>({
        _id:order._id,
        shopId:{
          _id:order.shopId._id,
          shopName:order.shopId.shopName,
        },
        orderNumber:order.orderNumber,
        createdAt:order.createdAt,
        orderStatus:order.orderStatus,
        deliveryStatus:order.deliveryStatus,
        paymentStatus:order.paymentStatus,
        deliveryType:order.deliveryType,
        gullakUsed:order.gullakUsed,
        orderDate:order.createdAt,
      })),
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


//✅ Get Order By Id
const getCustomerOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate("shopId", "shopName phoneNumber address optionsAvailable")
      .populate("customerId", "customerName phoneNumber addresses selectedAddressIndex");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

  return res.json({
      success: true,
      message:"Get Order By Id fetched successfully",
      orderDetails:{
        _id:order._id,
        orderId:order.orderNumber,
        customerDetails:{
          _id:order.customerId._id,
          customerName:order.customerId.customerName,
          phoneNumber:order.customerId.phoneNumber,
          address:order.customerId.addresses[0].formattedAddress,
          orderType:order.deliveryType,
          orderStatus:order.deliveryStatus,
        },
        kiranaStoreDetails:{
          _id:order.shopId._id,
          kiranaStoreName:order.shopId.shopName,
          orderDate:order.createdAt.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          mobileNumber:order.shopId.phoneNumber,
          address:order.shopId.address[0].formattedAddress,
          orderType:order.shopId.optionsAvailable,
          orderStatus:order.orderStatus,
        },
        paymentDetails:{
          paymeentMethod:order.paymentMethod,
          date:order.createdAt.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          shoppingAmount:`₹ ${order.totalAmount}`,
          paidAmount:`₹ ${order.finalAmount}`,
          paymentStatus:order.paymentStatus,
          redeemedGullakCoins:order.gullakUsed,
        },
    
      }
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

   
      
  module.exports = {
    getOrders,
    getCustomerOrderById,
  };