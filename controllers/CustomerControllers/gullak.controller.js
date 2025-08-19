 const Gullak = require("../../models/CustomerModels/gullak.model");
const Customer= require("../../models/CustomerModels/customer.model");
 const {expireOldCoins} = require("../../utils/gullakRewards");
//✅ Get Gullak Info
const getGullakInfo = async (req, res) => {
  try {
    const customerId = req.customer._id;
 
    const user = await Customer.findById(customerId).select("phoneNumber");
    // console.log("customer",user)
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
 
     await expireOldCoins(userId);
    
    const gullak = await Gullak.findOne({ customerId: customerId });
    // console.log("gullak",gullak)
    if (!gullak) return res.status(404).json({ success: false, message: "No Gullak found" });
 
    // Filter out only active transactions and sort by latest 
    const activeTransactions = gullak.transactions
      .filter(tx => tx.status === "active")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
 
   
    const response = {
      balance: gullak.balance,
      pickupStats: gullak.pickupStats,
      referralCode: user.phoneNumber,
      activeTransactions,
    };
 
    return res.status(200).json({
          success: true,
          message: "Gullak info fetched successfully",
          gullakInfo: response
      });
 
  } catch (error) {
    console.error("Error in getGullakInfo:", error);
    return res.status(500).json({ success: false, message: "failed to fetch gullak info" });
  }
};
 
 //✅ Get Gullak Transactions
const getGullakTransactions = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const { type } = req.query;
 
    if (!['Earned', 'Redeemed', 'Expired'].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid type filter" });
    }
 
    const gullak = await Gullak.findOne({ customerId: customerId });
    // console.log(gullak)
    if (!gullak) {
      return res.status(404).json({ success: false, message: "Gullak not found" });
    }
 
    const filteredTransactions = gullak.transactions
      .filter(tx => tx.type === type)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
 
    const transactions = filteredTransactions.map((tx) => {
      let message = "";
 
      if (tx.source === "Pickup") {
        message =  `Congratulations! You got ${tx.amount} coins for self pickup`;
      } else if (tx.source === "Order") {
        message = `Congratulations! You got ${tx.amount} coins on your order`;
      } else {
        message =  `Congratulations!You got ${tx.amount} coins`;
      }
 
      return {
        message,
        type: tx.type,
        amount: tx.amount,
        source:tx.source,
        validityDate: tx.validityDate,
        createdAt: tx.createdAt,
      };
    });
 
    const totalBalance = gullak.balance;
 
    return res.status(200).json({
        success: true,
        message:"Gullak History Fetched Successfully",
      totalBalance,
      transactions
    });
 
  } catch (err) {
    console.error("Error in getGullakTransactions:", err);
   return res.status(500).json({ success: false, message: "Failed To Fetch Gullak History" });
  }
};
 
 
module.exports = {
    getGullakInfo,
    getGullakTransactions,
}