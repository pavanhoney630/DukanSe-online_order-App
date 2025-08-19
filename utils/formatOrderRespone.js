const formatOrderResponse = (order, includeOtpPrefix = false) => {
  if (!order) return null;
 
  const isCancelled = order.orderStatus === "CANCELLED";
  const cancelledByShopkeeper = order.cancelledBy === "SHOPKEEPER";
  
  const customerDetails = {
    customerId: order.customerId?._id,
    customerName: order.customerId?.customerName || "N/A",
    mobileNumber: order.customerId?.phoneNumber || "N/A",
    address: order.address || "N/A",
    orderType: order.deliveryType,
    orderDate: order.createdAt.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    orderStatus: order.orderStatus,
    deliveryStatus: cancelledByShopkeeper ? "CANCELLED" : order.deliveryStatus,
    ...(isCancelled && {
      cancelReason: order.cancelReason || "N/A",
      ...(order.otherReason && { otherReason: order.otherReason }),
    }),
  };
 
  const productDetails = order.items.map((item) => ({
    _id: item.productId?._id,
    productName: item.productId?.productName || "N/A",
    weight: item.productId?.netWeight || "N/A",
    quantity: item.quantity,
    price: item.price,
    image: item.productId?.productPhotoFront || "N/A",
    variantId: item.variantId || "N/A",
  }));
 
  const paymentDetails = {
    transactionId: order.razorpayPaymentId || "N/A",
    paymentDate: order.updatedAt.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    gateway: order.razorpayLinkStatus || "N/A",
    method: order.paymentMethod || "N/A",
    paymentStatus: order.paymentStatus || "Pending",
  };
 
  const response = {
    orderNumber: order.orderNumber,
    totalAmount: order.totalAmount,
    products: productDetails,
    customerDetails,
    payment: paymentDetails,
  };
 
  if (includeOtpPrefix && order.otp) {
    response.otpFirstTwoDigits = order.otp.slice(0, 2);
  }
 
  return response;
};
  module.exports = formatOrderResponse;
   
   
  