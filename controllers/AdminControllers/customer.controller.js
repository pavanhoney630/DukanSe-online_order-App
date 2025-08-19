const mongoose = require("mongoose");
const CustomerAuth = require("../../models/CustomerModels/customer.model");
const Order = require("../../models/CustomerModels/order.model");
const Gullak = require("../../models/CustomerModels/gullak.model");
const { formatDateToDDMMYYYY } = require("../../utils/dateFormat");


// const getAllCustomersInfo = async (req, res) => {
//   try {
//     const customers = await CustomerAuth.find().lean();

//     const results = await Promise.all(customers.map(async (customer) => {
//       // Get total orders for customer
//       const orders = await Order.find({ customerId: customer._id }).lean();
//       const totalOrders = orders.length;

//       // Get Gullak transactions
//       const gullak = await Gullak.findOne({ customerId: customer._id }).lean();
//       const transactions = gullak?.transactions || [];

//       const coinsCredited = transactions
//         .filter(tx => tx.type === "Earned")
//         .reduce((sum, tx) => sum + tx.amount, 0);

//       const coinsRedeemed = transactions
//         .filter(tx => tx.type === "Redeemed")
//         .reduce((sum, tx) => sum + tx.amount, 0);

//       const coinsExpired = transactions
//         .filter(tx => tx.type === "Expired")
//         .reduce((sum, tx) => sum + tx.amount, 0);

//       // Extract area + city from selected address
//       let location = "";
//       if (customer.addresses?.length > 0) {
//         const index = customer.selectedAddressIndex || 0;
//         const formattedAddress = customer.addresses[index]?.formattedAddress || "";
//         const parts = formattedAddress.split(",");
//         if (parts.length >= 4) {
//           location = `${parts[2].trim()}, ${parts[3].trim()}`;
//         } else {
//           location = formattedAddress;
//         }
//       }
//         const Date =  formatDateToDDMMYYYY(customer.createdAt);
//       return {
//         _id: customer._id,
//         customerName: customer.customerName,
//         phoneNumber: customer.phoneNumber,
//         location,
//         totalOrders,
//         coinsCredited,
//         coinsRedeemed,
//         coinsExpired,
//         status: customer.status,
//         Date,
//       };
//     }));

//     res.status(200).json({
//       success: true,
//       data: results
//     });

//   } catch (error) {
//     console.error("Error fetching customers info:", error);
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message
//     });
//   }
// };



const getAllCustomersInfo = async (req, res) => {
  try {
    const customers = await CustomerAuth.find().lean();

    const results = await Promise.all(customers.map(async (customer) => {
      // Get total orders for customer
      const orders = await Order.find({ customerId: customer._id }).lean();
      const totalOrders = orders.length;

      // ❌ Skip customers with zero orders
      if (totalOrders < 1) return null;

      // Get Gullak transactions
      const gullak = await Gullak.findOne({ customerId: customer._id }).lean();
      const transactions = gullak?.transactions || [];

      const coinsCredited = transactions
        .filter(tx => tx.type === "Earned")
        .reduce((sum, tx) => sum + tx.amount, 0);

      const coinsRedeemed = transactions
        .filter(tx => tx.type === "Redeemed")
        .reduce((sum, tx) => sum + tx.amount, 0);

      const coinsExpired = transactions
        .filter(tx => tx.type === "Expired")
        .reduce((sum, tx) => sum + tx.amount, 0);

      // Extract area + city from selected address
      let location = "";
      if (customer.addresses?.length > 0) {
        const index = customer.selectedAddressIndex || 0;
        const formattedAddress = customer.addresses[index]?.formattedAddress || "";
        const parts = formattedAddress.split(",");
        if (parts.length >= 4) {
          location = `${parts[2].trim()}, ${parts[3].trim()}`;
        } else {
          location = formattedAddress;
        }
      }

      const Date = formatDateToDDMMYYYY(customer.createdAt);

      return {
        _id: customer._id,
        customerName: customer.customerName,
        phoneNumber: customer.phoneNumber,
        location,
        totalOrders,
        coinsCredited,
        coinsRedeemed,
        coinsExpired,
        status: customer.status,
        Date,
      };
    }));

    // ✅ Filter out null values (zero-order customers)
    const filteredResults = results.filter(c => c !== null);

    res.status(200).json({
      success: true,
      message: "Customers fetched successfully",
      data: filteredResults
    });

  } catch (error) {
    console.error("Error fetching customers info:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
      error: error.message
    });
  }
};

const getCustomerDetails = async (req, res) => {
  try {
    const { customerId } = req.params;

    // 1️⃣ Basic customer info
    const customer = await CustomerAuth.findById(customerId).lean();
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    let address = "";
    if (customer.addresses?.length > 0) {
      const idx = customer.selectedAddressIndex || 0;
      address = customer.addresses[idx]?.formattedAddress || "";
    }

    // 2️⃣ Previous Orders
 const orders = await Order.find({ customerId })
      .populate("items.productId", "productName")
          .lean();
        const orderDetails = orders.map((order, i) => ({
      date: formatDateToDDMMYYYY(order.createdAt),
      productName: order.items?.[0]?.productId?.productName || "N/A",
      quantity: order.quantity,
      totalPrice: `₹${order.finalAmount} (${order.paymentMethod})`,
      paymentStatus: order.paymentStatus,
      orderId: order._id
    }));

    // 3️⃣ Referral History
    // const referrals = await Referral.find({ referrerId: customerId }).lean();
    // const referralHistory = referrals.map((ref, i) => ({
    //   slNo: i + 1,
    //   date: formatDateToDDMMYYYY(ref.date),
    //   personName: ref.personName,
    //   referralCode: ref.referralCode,
    //   referredVia: ref.referredVia,
    //   status: ref.status
    // }));

    // 4️⃣ Gullak Ledger
  const gullakData = await Gullak.findOne({ customerId: customerId });

let coinHistory = [];

if (gullakData) {
  const grouped = {};

  gullakData.transactions.forEach(t => {
    const date = t.createdAt.toLocaleDateString("en-GB");
    if (!grouped[date]) grouped[date] = { Earned: 0, Redeemed: 0, Expired: 0 };

    grouped[date][t.type] += t.amount;
  });

  coinHistory = Object.entries(grouped).map(([date, coins]) => ({
    date,
    availableCoins: `${gullakData.balance} Coins`,
    coinsEarned: `${coins.Earned} Coins`,
    coinsRedeemed: `${coins.Redeemed} Coins`,
    coinsExpired: `${coins.Expired} Coins`
  }));
}

    // Final Response
    res.status(200).json({
      success: true,
      data: {
        profile: {
          fullName: customer.customerName,
          gender: customer.gender,
          dob: formatDateToDDMMYYYY(customer.dateOfBirth),
          phoneNumber: customer.phoneNumber,
          email: customer.email,
          address
        },
        previousOrders: orderDetails,
        // referralHistory,
       coinHistory: coinHistory
      }
    });

  } catch (error) {
    console.error("Error fetching customer details:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

const editCustomerInfo = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { customerName, dateOfBirth, phoneNumber } = req.body;

    const customer = await CustomerAuth.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    // ✅ Update only provided fields
    if (customerName) customer.customerName = customerName;
    // if (gender) customer.gender = gender;
    if (phoneNumber) customer.phoneNumber = phoneNumber;

    // ✅ Parse DD/MM/YYYY date format
    const parseDDMMYYYYtoDate = (dateStr) => {
      const [day, month, year] = dateStr.split("/");
      return new Date(`${year}-${month}-${day}`);
    };
    if (dateOfBirth) {
      customer.dateOfBirth = parseDDMMYYYYtoDate(dateOfBirth);
    }

    if (req.file && req.file.path) {
      customer.profileImage = req.file.path; // Cloudinary secure URL
    }

    await customer.save();

    const formattedDOB = customer.dateOfBirth
      ? formatDateToDDMMYYYY(customer.dateOfBirth)
      : null;

    return res.status(200).json({
      success: true,
      message: "Customer info updated successfully",
      updatedCustomer: {
        customerName: customer.customerName,
        // gender: customer.gender,
        dateOfBirth: formattedDOB,
        phoneNumber: customer.phoneNumber,
        profileImage: customer.profileImage,
      },
    });
  } catch (error) {
    console.error("Edit Customer Info Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update customer info" });
  }
};

const flagCustomerAsFraud = async (req, res) => {
  try {
    const { customerId } = req.params;

    const customer = await CustomerAuth.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    // Update status to fraud
    customer.status = customer.status === "active" ? "fraud" : "active";


    // customer.status = "fraud";
 
    await customer.save();

    res.status(200).json({
      success: true,
      message: `Customer status updated to ${customer.status}`,
      updatedCustomer: {
        _id: customer._id,
        customerName: customer.customerName,
        status: customer.status
      }
    });

  } catch (error) {
    console.error("Error flagging customer as fraud:", error);
    res.status(500).json({
      success: false,
      message: "Failed to Flag customer as fraud",
      error: error.message
    });
  }
};

module.exports = {
  getAllCustomersInfo, 
  getCustomerDetails,
    editCustomerInfo,
    flagCustomerAsFraud,
};


