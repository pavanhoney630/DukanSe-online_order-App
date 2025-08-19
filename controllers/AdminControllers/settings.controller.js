const SettingsModel = require("../../models/AdminModels/settings.model")


//✅ Create Terms and Conditions
const createUserTermsAndCondition = async(req, res) =>{
    try {
        const {description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }

        const existingTermsAndCondition = await SettingsModel.CustomerTermsAndConditionModel.findOne()
        if(existingTermsAndCondition){
            return res.status(400).json({
                success:false,
                message:"Terms and conditions already exists"
            })
        }
        console.log(existingTermsAndCondition)
        const termsAndCondition = await SettingsModel.CustomerTermsAndConditionModel.create({description})
        return res.status(200).json({
            success:true,
            message:"Terms and conditions created successfully",
            termsAndCondition
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to create terms and conditions"
        })
    }
}

//✅ Get Terms and Conditions
const getUserTermsAndCondition = async(req, res) =>{
    try {
        const termsAndCondition = await SettingsModel.CustomerTermsAndConditionModel.findOne()
        if(!termsAndCondition){
            return res.status(404).json({
                success:false,
                message:"Terms and conditions not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Terms and conditions fetched successfully",
            termsAndCondition
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to get terms and conditions"
        })
    }
}

//✅ Update Terms and Conditions
const updateUserTermsAndCondition = async (req, res) => {
    const { description } = req.body;
    if (!description) {
      return res.status(400).json({ message: "Description is required" });
    }
  
    try {
      const updated = await SettingsModel.CustomerTermsAndConditionModel.findOneAndUpdate(
        {},
        { description },
        { new: true }
      );
      return res.status(200).json({
        success: true,
        message: "Terms and Conditions updated successfully",
        updated,
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };


//✅ Create User Privacy Policy
const createUserPrivacyPolicy = async(req, res) =>{
    try {
        const{description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }

        const existingPrivacyPolicy = await SettingsModel.CustomerPrivacyPolicyModel.findOne()
        if(existingPrivacyPolicy){
            return res.status(400).json({
                success:false,
                message:"Privacy policy already exists"
            })
        }

        const newDescription = await SettingsModel.CustomerPrivacyPolicyModel.create({description})
        return res.status(200).json({
            success:true,
            message:"Privacy policy created successfully",
            newDescription
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to create privacy policy"
        })
    }
}

//✅ Get User Privacy Policy
const getUserPrivacyPolicy = async(req, res) =>{
    try {
        const privacyPolicy = await SettingsModel.CustomerPrivacyPolicyModel.findOne()
        if(!privacyPolicy){
            return res.status(404).json({
                success:false,
                message:"Privacy policy not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Privacy policy fetched successfully",
            privacyPolicy
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to get privacy policy"
        })
    }
}

//✅ update User Privacy Policy
const updateUserPrivacyPolicy = async(req, res) =>{
    try {
        const {description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }
        const updatedPrivacyPolicy = await SettingsModel.CustomerPrivacyPolicyModel.findOneAndUpdate({
        },
        {description},
        {new:true}
    )
        if(!updatedPrivacyPolicy){
            return res.status(404).json({
                success:false,
                message:"Privacy policy not found"
            })
        }

        return res.status(200).json({
            success:true,
            message:"Privacy policy updated successfully",
            updatedPrivacyPolicy
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to update terms and conditions"
        })
    }
}

//✅ create Shop Terms and Conditions
const createShopTermsAndCondition = async(req, res) =>{
    try {
        const {description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }

        const existingShopTermsAndCondition = await SettingsModel.ShopTermsAndConditionModel.findOne()
        if(existingShopTermsAndCondition){
            return res.status(400).json({
                success:false,
                message:"Shop terms and conditions already exists"
            })
        }
        const shopTermsAndCondition = await SettingsModel.ShopTermsAndConditionModel.create({description})
        return res.status(200).json({
            success:true,
            message:"Shop terms and conditions created successfully",
            shopTermsAndCondition
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to create shop terms and conditions"
        })
    }
}

//✅ get Shop Terms and Conditions
const getShopTermsAndCondition = async(req, res) =>{
    try {
        const shopTermsAndCondition = await SettingsModel.ShopTermsAndConditionModel.findOne()
        if(!shopTermsAndCondition){
            return res.status(404).json({
                success:false,
                message:"Shop terms and conditions not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Shop terms and conditions fetched successfully",
            shopTermsAndCondition
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to get shop terms and conditions"
        })
    }
}

//✅ Update Shop TermsAnd Condition
const updateShopTermsAndCondition = async(req, res) =>{
    try {
        const {description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }
        const updatedTermsAndCondition = await SettingsModel.ShopTermsAndConditionModel.findOneAndUpdate({
        },
        {description},
        {new:true}
    )
        if(!updatedTermsAndCondition){
            return res.status(404).json({
                success:false,
                message:"Terms and conditions not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Terms and conditions updated successfully",
            updatedTermsAndCondition
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to update terms and conditions"
        })
    }
}

//✅ Create Shop Privacy Policy 
const createShopPrivacyPolicy = async(req, res) =>{
    try {
        const{description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }

        const existingShopPrivacyPolicy = await SettingsModel.ShopPrivacyPolicyModel.findOne()
        if(existingShopPrivacyPolicy){
            return res.status(400).json({
                success:false,
                message:"Shop privacy policy already exists"
            })
        }
        const shopPrivacyPolicy = await SettingsModel.ShopPrivacyPolicyModel.create({description})
        return res.status(200).json({
            success:true,
            message:"Shop privacy policy created successfully",
            shopPrivacyPolicy
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to create shop privacy policy"
        })
    }
}

//✅ Get Shop Privacy Policy
const getShopPrivacyPolicy = async(req, res) =>{
    try {
        const shopPrivacyPolicy = await SettingsModel.ShopPrivacyPolicyModel.findOne()
        if(!shopPrivacyPolicy){
            return res.status(404).json({
                success:false,
                message:"Shop privacy policy not found"
            })
        }
        return res.status(200).json({
            success:true,
            message:"Shop privacy policy fetched successfully",
            shopPrivacyPolicy
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to get shop privacy policy"
        })
    }
}

//✅ Update Shop Privacy Policy

const updateShopPrivacyPolicy = async(req, res) =>{
    try {
        const {description} = req.body
        if(!description){
            return res.status(400).json({
                success:false,
                message:"Description is required"
            })
        }
        const updatedShopPrivacyPolicy = await SettingsModel.ShopPrivacyPolicyModel.findOneAndUpdate({
        },
        {description},
        {new:true}
    )
        if(!updatedShopPrivacyPolicy){
            return res.status(404).json({
                success:false,
                message:"Shop privacy policy not found"
            })
        }
       
        return res.status(200).json({
            success:true,
            message:"Shop privacy policy updated successfully",
            updatedShopPrivacyPolicy
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success:false,
            message:"Failed to update shop privacy policy"
        })
    }
}
module.exports = {
    createUserTermsAndCondition,
    getUserTermsAndCondition,
    updateUserTermsAndCondition,
    createUserPrivacyPolicy,
    getUserPrivacyPolicy,
    updateUserPrivacyPolicy,
    createShopTermsAndCondition,
    getShopTermsAndCondition,
    updateShopTermsAndCondition,
    createShopPrivacyPolicy,
    getShopPrivacyPolicy,
    updateShopPrivacyPolicy
}