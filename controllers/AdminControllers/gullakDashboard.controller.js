
const Gullak = require("../../models/CustomerModels/gullak.model");
const moment = require("moment");

//✅ Get Total Active Coins
const calculatePercentageChange = (current, previous) => {
    if (previous === 0) return "0.0";
    return (((current - previous) / previous) * 100).toFixed(1);
};

const getStartOfMonth = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
};

const getTotalActiveCoins = async (req, res) => {
    try {
        const startOfMonth = getStartOfMonth();

        const allGullaks = await Gullak.find({});
        let totalActive = 0;
        let thisMonthActive = 0;

        for (let gullak of allGullaks) {
            for (let tx of gullak.transactions) {
                if (tx.type === "Earned" && tx.status === "active") {
                    totalActive += tx.amount;

                    if (new Date(tx.createdAt) >= startOfMonth) {
                        thisMonthActive += tx.amount;
                    }
                }
            }
        }

        const previousActive = totalActive - thisMonthActive;
        const changePercent = calculatePercentageChange(thisMonthActive, previousActive);

        return res.status(200).json({
            success: true,
            message: "Total active coins fetched successfully",
            totalActiveCoins: totalActive,
            thisMonthActiveCoins: thisMonthActive,
            changePercent: `${changePercent}%`,

        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch total active coins",
            error: err.message
        });
    }
};


//✅ Get Breakage Rate
const getBreakageRate = async (req, res) => {
    try {
        const startOfMonth = getStartOfMonth();
        const allGullaks = await Gullak.find({});

        let totalEarned = 0;
        let totalExpired = 0;

        let thisMonthEarned = 0;
        let thisMonthExpired = 0;

        for (let gullak of allGullaks) {
            for (let tx of gullak.transactions) {
                if (tx.type === "Earned") {
                    totalEarned += tx.amount;
                    if (tx.date >= startOfMonth) thisMonthEarned += tx.amount;
                }
                if (tx.type === "Expired") {
                    totalExpired += tx.amount;
                    if (tx.date >= startOfMonth) thisMonthExpired += tx.amount;
                }
            }
        }

        const overallBreakageRate = totalEarned === 0 ? 0 : (totalExpired / totalEarned) * 100;
        const monthlyBreakageRate = thisMonthEarned === 0 ? 0 : (thisMonthExpired / thisMonthEarned) * 100;

        const previousMonthBreakageEarned = totalEarned - thisMonthEarned;
        const previousMonthBreakageExpired = totalExpired - thisMonthExpired;

        const previousMonthBreakageRate =
            previousMonthBreakageEarned === 0
                ? 0
                : (previousMonthBreakageExpired / previousMonthBreakageEarned) * 100;

        const changePercent = calculatePercentageChange(monthlyBreakageRate, previousMonthBreakageRate);

        return res.status(200).json({
            success: true,
            message: "Breakage rate fetched successfully",
            breakageRate: Number(overallBreakageRate.toFixed(2)),
            thisMonthBreakageRate: Number(monthlyBreakageRate.toFixed(2)),
            changePercent: `${changePercent}%`
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch breakage rate",
            error: err.message
        });
    }
};


//✅ Get Coins Expiring Soon
const getCoinsExpiringSoon = async (req, res) => {
    try {
        const allGullaks = await Gullak.find({});

        let expiringSoon = 0;
        let previousWeekExpiring = 0;

        const today = new Date();
        const next7Days = new Date();
        next7Days.setDate(today.getDate() + 7);

        const lastWeekStart = new Date();
        lastWeekStart.setDate(today.getDate() - 7);

        for (let gullak of allGullaks) {
            for (let tx of gullak.transactions) {
                if (
                    tx.type === "Earned" &&
                    tx.status === "active" &&
                    tx.validityDate
                ) {
                    const validDate = new Date(tx.validityDate);

                    // Current Week Expiring (today to next 7 days)
                    if (validDate > today && validDate <= next7Days) {
                        expiringSoon += tx.amount;
                    }

                    // Previous Week Expiring (7 days before today)
                    if (validDate > lastWeekStart && validDate <= today) {
                        previousWeekExpiring += tx.amount;
                    }
                }
            }
        }

        const changePercent = calculatePercentageChange(expiringSoon, previousWeekExpiring);

        return res.status(200).json({
            success: true,
            message: "Coins expiring soon fetched successfully",
            coinsExpiringSoon: expiringSoon,
            lastWeekExpiring: previousWeekExpiring,
            changePercent: `${changePercent}%`
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch expiring coins",
            error: err.message
        });
    }
};

//✅ Get Coin Activity Overview
const getCoinActivityOverview = async (req, res) => {
    try {
      const { filter } = req.query;
      const now = moment();
  
      let startDate, endDate, rangeKeys = [], getKey;
  
      switch (filter) {
        case "week":
          startDate = now.clone().startOf("isoWeek");
          endDate = now.clone().endOf("isoWeek");
          rangeKeys = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
          getKey = (date) => moment(date).format("ddd");
          break;
  
        case "month":
          startDate = now.clone().startOf("month");
          endDate = now.clone().endOf("month");
          const daysInMonth = now.daysInMonth();
          for (let i = 1; i <= daysInMonth; i++) {
            const date = moment(startDate).date(i);
            rangeKeys.push(date.format("D MMM"));
          }
          getKey = (date) => moment(date).format("D MMM");
          break;
  
        case "year":
          startDate = now.clone().startOf("year");
          endDate = now.clone().endOf("year");
          rangeKeys = moment.months();
          getKey = (date) => moment(date).format("MMMM");
          break;
  
        default:
          return res.status(400).json({ message: "Invalid filter. Use 'week', 'month', or 'year'." });
      }
  
      // Fetch all Gullak documents
      const gullaks = await Gullak.find({});
  
      // Initialize overview
      const overview = {};
      rangeKeys.forEach((key) => {
        overview[key] = {
          earned: { totalAmount: 0, count: 0 },
          redeemed: { totalAmount: 0, count: 0 },
          expired: { totalAmount: 0, count: 0 },
        };
      });
  
      // Flatten transactions
      gullaks.forEach((gullak) => {
        gullak.transactions.forEach((tx) => {
          const createdAt = moment(tx.createdAt);
          if (!createdAt.isBetween(startDate, endDate, undefined, '[]')) return;
  
          const key = getKey(createdAt);
          const type = tx.type.toLowerCase(); // earned, redeemed, expired
  
          if (overview[key] && overview[key][type]) {
            overview[key][type].totalAmount += tx.amount;
            overview[key][type].count += 1;
          }
        });
      });
  
      // Calculate total & previous for % change
      let earnedTotal = 0, earnedPrevious = 0;
      let redeemedTotal = 0, redeemedPrevious = 0;
      let expiredTotal = 0, expiredPrevious = 0;
  
      const previousStart = startDate.clone().subtract(1, filter);
      const previousEnd = endDate.clone().subtract(1, filter);
  
      gullaks.forEach((gullak) => {
        gullak.transactions.forEach((tx) => {
          const createdAt = moment(tx.createdAt);
          const amount = tx.amount;
  
          if (createdAt.isBetween(startDate, endDate, undefined, '[]')) {
            if (tx.type === "Earned") earnedTotal += amount;
            else if (tx.type === "Redeemed") redeemedTotal += amount;
            else if (tx.type === "Expired") expiredTotal += amount;
          }
  
          if (createdAt.isBetween(previousStart, previousEnd, undefined, '[]')) {
            if (tx.type === "Earned") earnedPrevious += amount;
            else if (tx.type === "Redeemed") redeemedPrevious += amount;
            else if (tx.type === "Expired") expiredPrevious += amount;
          }
        });
      });
  
      const percentageChange = {
        earned: calculatePercentageChange(earnedTotal, earnedPrevious) + "%",
        redeemed: calculatePercentageChange(redeemedTotal, redeemedPrevious) + "%",
        expired: calculatePercentageChange(expiredTotal, expiredPrevious) + "%",
      };
  
      return res.status(200).json({
        success: true,
        message: "Coin activity overview fetched successfully",
        percentageChange,
        filterUsed: filter,
        activityOverview: overview,
     
      });
    } catch (error) {
      console.error("Coin Activity Overview Error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch coin activity overview",
        error: error.message
      });
    }
  };

//✅ Gullak Management
const gullakManagement = async (req, res) => {
    try {
        let { page = 1, limit = 10, status, type, fromDate, toDate, sortOrder } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);

        const skip = (page - 1) * limit;
        const sort = sortOrder === "desc" ? { createdAt: -1 } : { createdAt: 1 };

        // Fetch all gullaks
        const gullaks = await Gullak.find()
        .sort(sort)
        .skip(skip)
        .limit(limit)
        ;

        let allTransactions = [];

          // Extract and filter transactions
        for (const gullak of gullaks) {
            for (const tx of gullak.transactions) {
                if (status && tx.status !== status) continue;
                if (type && tx.source !== type) continue;
                if (fromDate && new Date(tx.createdAt) < new Date(fromDate)) continue;
                if (toDate && new Date(tx.createdAt)> new Date(toDate)) continue;
                // if (search && !tx._id.toString().toLowerCase().includes(search.toLowerCase())) continue;

                allTransactions.push({
                    transactionId: tx._id.toString(),
                    type: tx.source,
                    description:tx.description,
                    amount: tx.amount,
                    issueDate: tx.createdAt,
                    expiryDate: tx.validityDate,
                    status: tx.status
                });
            }
        }

        // Sort transactions by issue date DESC
        allTransactions.sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate));

        // Add Coin IDs
        allTransactions = allTransactions.map((tx, index) => ({
            coinId: `COIN${(index + 1).toString().padStart(3, "0")}`,
            ...tx
        }));

        // Total matching transactions
        const totalTransactions = allTransactions.length;
        const totalPages = Math.ceil(totalTransactions / limit);
        const hasPrevious = page > 1;
        const hasNext = page < totalPages;

        // Paginate
        const paginatedTransactions = allTransactions.slice(skip, skip + limit);

        res.status(200).json({
            success: true,
            message: "Gullak transactions fetched successfully",
            total: totalTransactions,
            totalPages,
            currentPage: page,
            hasPrevious,
            hasNext,
            transactions: paginatedTransactions
        });
    } catch (err) {
        console.error("Error in gullakManagement:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch gullak transactions",
        });
    }
};

//✅ Coin Activity Dropdown
const CoinActivityDropdown = async (req, res) => {
    try {
      const filter = [
        { label: "This Week", value: "week" },
        { label: "This Month", value: "month" },
        { label: "This Year", value: "year" }
      ];
   
      res.status(200).json({
          success: true,
          message:"Dropdown options fetch successfully",
          gullakDropdown: filter
      });
    } catch (error) {
      console.error("Error fetching ranges:", error);
      res.status(500).json({ success: false, message: "Failed to fetch dropdown options" });
    }
  };


module.exports = {
    getTotalActiveCoins,
    getBreakageRate,
    getCoinsExpiringSoon,
    getCoinActivityOverview,
    gullakManagement,
    CoinActivityDropdown
};