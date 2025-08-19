const mongoose = require("mongoose");
 
// User privacy policy
const CustomerPrivacyPolicySchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
  },
  { timestamps: true }
);
 
// Shop privacy policy
const ShopPrivacyPolicySchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
  },
  { timestamps: true }
);
 
// User terms and conditions
const CustomerTermsAndConditionSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
  },
  { timestamps: true }
);
 
// Shop terms and conditions
const ShopTermsAndConditionSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
  },
  { timestamps: true }
);


const CustomerTermsAndConditionModel =
  mongoose.models.TermsAndConditions ||
  mongoose.model("CustomerTermsAndConditions", CustomerTermsAndConditionSchema);
 
  const ShopTermsAndConditionModel =
  mongoose.models.TermsAndConditions ||
  mongoose.model("ShopTermsAndConditions", ShopTermsAndConditionSchema);
 
const CustomerPrivacyPolicyModel =
  mongoose.models.CustomerPrivacyPolicy ||
  mongoose.model("CustomerPrivacyPolicy", CustomerPrivacyPolicySchema);
 
const ShopPrivacyPolicyModel =
  mongoose.models.ShopPrivacyPolicy ||
  mongoose.model("ShopPrivacyPolicy", ShopPrivacyPolicySchema);
  

 
module.exports = { 
  CustomerTermsAndConditionModel,
  ShopTermsAndConditionModel,
  CustomerPrivacyPolicyModel,
  ShopPrivacyPolicyModel,
}
 