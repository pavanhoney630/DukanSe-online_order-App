const Customer = require("../../models/CustomerModels/customer.model");
const Gullak = require("../../models/CustomerModels/gullak.model");



const calculatePercentageChange = (current, previous) => {
    if (previous === 0) return "0.0";
    return (((current - previous) / previous) * 100).toFixed(1);
};
 
const getStartOfMonth = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
};
 
// ✅ Total Referrals
const getTotalReferrals = async (req, res) => {
    try {
        const startOfMonth = getStartOfMonth();
 
        const total = await Customer.countDocuments({ referredBy: { $ne: null } });
        const thisMonth = await Customer.countDocuments({ referredBy: { $ne: null }, createdAt: { $gte: startOfMonth } });
 
        const previous = total - thisMonth;
        const changePercent = calculatePercentageChange(thisMonth, previous);
 
        return res.status(200).json({
            success: true,
            message: "Total referrals fetched successfully",
            totalReferrals: total,
            thisMonthReferrals: thisMonth,
            changePercent: `${changePercent}%`
        });
    } catch (err) {
        console.error("Error in getTotalReferrals:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch total referrals" });
    }
};
 
// ✅ Total Gullak Coins
const getTotalGullakCoins = async (req, res) => {
    try {
        const startOfMonth = getStartOfMonth();
 
        const allGullaks = await Gullak.find({});
        let totalCoins = 0;
        let thisMonthCoins = 0;
 
        for (let gullak of allGullaks) {
            totalCoins += gullak.balance;
 
            gullak.transactions.forEach(tx => {
                if (tx.type === "Earned" && new Date(tx.createdAt) >= startOfMonth) {
                    thisMonthCoins += tx.amount;
                }
            });
        }
 
        const previousCoins = totalCoins - thisMonthCoins;
        const changePercent = calculatePercentageChange(thisMonthCoins, previousCoins);
 
        return res.status(200).json({
            success: true,
            message: "Total gullak coins fetched successfully",
            totalGullakCoins: totalCoins,
            thisMonthGullakCoins: thisMonthCoins,
            changePercent: `${changePercent}%`
        });
    } catch (err) {
        console.error("Error in getTotalGullakCoins:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch total gullak coins" });
    }
};
 
// ✅ Coins Claimed
const getCoinsClaimed = async (req, res) => {
    try {
        const startOfMonth = getStartOfMonth();
 
        const allGullaks = await Gullak.find({});
        let totalClaimed = 0;
        let thisMonthClaimed = 0;
 
        for (let gullak of allGullaks) {
            gullak.transactions.forEach(tx => {
                if (tx.type === "Redeemed") {
                    totalClaimed += tx.amount;
                    if (new Date(tx.createdAt) >= startOfMonth) {
                        thisMonthClaimed += tx.amount;
                    }
                }
            });
        }
 
        const previousClaimed = totalClaimed - thisMonthClaimed;
        const changePercent = calculatePercentageChange(thisMonthClaimed, previousClaimed);
 
        return res.status(200).json({
            success: true,
            message: "Coins claimed fetched successfully",
            coinsClaimed: totalClaimed,
            thisMonthClaimed,
            changePercent: `${changePercent}%`
        });
    } catch (err) {
        console.error("Error in getCoinsClaimed:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch coins claimed" });
    }
};

// ✅ Top Customer Referrals
const getTopCustomerReferrals = async (req, res) => {
    try {
      // 1️⃣ Find all customers that were referred by someone
      const referredCustomers = await Customer.find({ referredBy: { $ne: null } });
      console.log("Referred Customers:", referredCustomers);
      
      // 2️⃣ Count how many times each referrer appears
      const referralCount = {};
      referredCustomers.forEach(customer => {
        const referrerId = customer.referredBy.toString();
        referralCount[referrerId] = (referralCount[referrerId] || 0) + 1;
      });
   
      // 3️⃣ Sort referrers by referral count and pick top 5
      const topReferrers = Object.entries(referralCount)
        .sort((a, b) => b[1] - a[1]) // sort by count descending
        .slice(0, 5); // take top 5
   
      // 4️⃣ Fetch details & Gullak coins for each top referrer
      const topCustomers = await Promise.all(
        topReferrers.map(async ([referrerId, referrals]) => {
          const referrer = await Customer.findById(referrerId);
          console.log("Referrer:", referrer);
          const gullak = await Gullak.findOne({ customerId: referrerId });
          console.log("Gullak:", gullak);
          return {
            customerName: referrer?.customerName || "Unknown",
            coins: gullak?.balance || 0,
            referrals
          };
        })
      );
   
      // 5️⃣ Return result
      res.status(200).json({
        success: true,
        message: "Top customer referrals fetched successfully",
        topCustomers
      });
   
    } catch (err) {
      console.error("Error in getTopCustomerReferrals:", err);
      res.status(500).json({ success: false, message: "Failed to fetch top customer referrals" });
    }
  };
   
 
module.exports = {
    getTotalReferrals,
    getTotalGullakCoins,
    getCoinsClaimed,
    getTopCustomerReferrals
};
 