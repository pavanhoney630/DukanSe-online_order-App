const Gullak = require("../models/CustomerModels/gullak.model"); 
 
//✅ Helper Function For Reward For Order
const rewardForOrder = async (order) => { 
  try {
    if (order.orderStatus !== "DELIVERED") return { success: false, message: "Order not delivered" };
 
const userId = order.customerId;
    const orderId = order._id;
    const orderAmount = order.finalAmount;
 
    const rewardAmount = Math.floor(orderAmount * 0.05);
    if (rewardAmount <= 0) return { success: false, message: "No reward for this order" };
 
    const validityDate = new Date();
    validityDate.setDate(validityDate.getDate() + 30);
 
    let gullak = await Gullak.findOne({ user: userId });
    if (!gullak) {
      gullak = await Gullak.create({ user: userId });
    }
 
    const alreadyRewarded = gullak.transactions.some(
      (tx) => tx.source === "Order" && tx.referenceId?.toString() === orderId.toString()
    );
    if (alreadyRewarded) {
      return { success: false, message: "Order already rewarded" };
    }
 
    gullak.transactions.push({
      type: "Earned",
      source: "Order",
      amount: rewardAmount,
      description: "5% reward on order",
      orderId: orderId.toString(),
      referenceId: orderId,
      validityDate,
      status: "active",
    });
 
    gullak.balance += rewardAmount;
    await gullak.save();
 
    return { success: true, message: "Order reward added", amount: rewardAmount };
  } catch (error) {
    console.error("Error awarding Gullak coins:", error);
    return { success: false, message: "Error while rewarding order" };
  }
};
 
 //✅ Helper Function For Reward For Pickup
const rewardForPickup = async (order) => {
  try {
    if (
      order.deliveryType !== "SELF_PICKUP" ||
      order.orderStatus !== "DELIVERED"
    ) {
      return { success: false, message: "Not eligible for pickup reward" };
    }
 
const userId = order.customerId;
    const orderId = order._id;
 
    const validityDate = new Date();
    validityDate.setDate(validityDate.getDate() + 30);
 
    let gullak = await Gullak.findOne({ user: userId });
    if (!gullak) {
      gullak = await Gullak.create({ user: userId });
    }
 
    const alreadyRewarded = gullak.transactions.some(
      (tx) => tx.source === "Pickup" && tx.referenceId?.toString() === orderId.toString()
    );
    if (alreadyRewarded) {
      return { success: false, message: "Pickup reward already claimed" };
    }
 
    gullak.pickupStats.count += 1;
 
    let rewardAmount = 0;
    let description = "";
 
    if (gullak.pickupStats.count === 1) {
      rewardAmount = 10;
      description = "1st Self Pickup Reward";
    } else if (gullak.pickupStats.count % 5 === 0) {
      rewardAmount = 50;
      description = `${gullak.pickupStats.count}th Self Pickup Reward`;
    }
 
    if (rewardAmount > 0) {
      gullak.transactions.push({
        type: "Earned",
        source: "Pickup",
        amount: rewardAmount,
        description,
        referenceId: orderId,
        validityDate,
        status: "active",
      });
 
      gullak.balance += rewardAmount;
      await gullak.save();
 
      return { success: true, message: description, amount: rewardAmount };
    }
 
    await gullak.save();
    return { success: true, message: "Pickup counted, no reward this time" };
  } catch (error) {
    console.error("Error rewarding pickup coins:", error);
    return { success: false, message: "Error while rewarding pickup" };
  }
};
 
 
//✅ Helper Function For Expire Old Coins
const expireOldCoins = async (userId) => {
  try {
    const gullak = await Gullak.findOne({ user: userId });
    if (!gullak) {
      return {
        success: false,
        message: "No Gullak found for user",
        expiredAmount: 0,
        expiredTransactions: [],
      };
    }
 
    const today = new Date();
    let expiredAmount = 0;
    const expiredTransactions = [];
 
    for (let tx of gullak.transactions) {
      const txCreatedAt = new Date(tx.createdAt);
      const diffInDays = Math.floor((today - txCreatedAt) / (1000 * 60 * 60 * 24));
 
      if (
        tx.type === "Earned" &&
        tx.status === "active" &&
        diffInDays > 30 // Only expire if older than 30 days
      ) {
        tx.status = "expired";
        expiredAmount += tx.amount;
 
        expiredTransactions.push({
          amount: tx.amount,
          description: tx.description || "No description",
          issueDate: txCreatedAt.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }),
          expiredAfter: `${diffInDays} days`,
        });
      }
    }
 
    if (expiredAmount > 0) {
      gullak.balance -= expiredAmount;
      if (gullak.balance < 0) gullak.balance = 0;
    }
 
    await gullak.save();
 
    return {
      success: true,
      message: "Expired coins older than 30 days",
      expiredAmount,
      expiredTransactions,
    };
  } catch (error) {
    console.error("Error expiring old Gullak coins:", error);
    return {
      success: false,
      message: "Error expiring coins",
      expiredAmount: 0,
      expiredTransactions: [],
    };
  }
};
 
 
 
 
module.exports = {
    rewardForOrder,
    rewardForPickup,
    expireOldCoins
}