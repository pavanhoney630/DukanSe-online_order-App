const Customer = require("../../models/CustomerModels/customer.model");

 
// ✅ GET Referral Info (for display in app)
const getReferralInfo = async (req, res) => {
  try {
    const customerId = req.customer._id;
 
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }
 
    const referralCode = customer.phoneNumber.toString(); // Or use customer.referralCode
    const shareMessage = `Hey! Use my Gullak referral code ${referralCode} and get rewards when you place your first order 🚀`;
    const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
 
    res.status(200).json({
      success: true,
      message: "Referral info fetched successfully",
      referral: {
        referralCode,
        copyText: referralCode,
        shareMessage,
        whatsappShareLink,
        gullakPoints: customer.gullakPoints,
        hasPlacedFirstOrder: customer.hasPlacedFirstOrder
      }
    });
  } catch (error) {
    console.error("Get Referral Info Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
 
module.exports = {
  getReferralInfo
};
 
 