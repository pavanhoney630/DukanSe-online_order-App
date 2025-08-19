const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");


const app = express();
dotenv.config();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cors({
    origin: "*",
    optionsSuccessStatus: 200
  }));
  

//Admin Routes
const adminRoutes = require("./routes/AdminRoutes/admin.routes")
const productRoutes = require("./routes/AdminRoutes/product.routes")
const settingsRoutes = require("./routes/AdminRoutes/settings.routes")
const offer = require("./routes/AdminRoutes/offer.route")
const ticketRoutes = require("./routes/AdminRoutes/ticket.routes")
const shopApprovalRoutes = require("./routes/AdminRoutes/shopApproval.routes")
const gullakDashboardRoutes = require("./routes/AdminRoutes/gullakDashbiard.routes")
const adminFaqRoutes = require("./routes/AdminRoutes/adminFaq.routes")
const adminCustomerRoutes = require("./routes/AdminRoutes/adminCustomer.routes")
const referralDashboardRoutes = require("./routes/AdminRoutes/referralDashboard.routes")
const adminOrderRoutes = require("./routes/AdminRoutes/adminOrder.routes")

//Shop Routes
const shopRoutes = require("./routes/ShopRoutes/shop.routes")
const bankRoutes = require("./routes/ShopRoutes/bankNames.routes")
const KYCroutes = require("./routes/ShopRoutes/KYCDetails.routes")
const bankDetailsRoutes = require("./routes/ShopRoutes/bankDetails.routes")
const getSellerOrderRoutes = require("./routes/ShopRoutes/getSellerOrder.routes")
const shopProductRoutes = require("./routes/ShopRoutes/shopProduct.routes")
const shopFaqRoutes = require("./routes/ShopRoutes/shopFaq.routes")
const shopOrderRoutes = require("./routes/ShopRoutes/shopOrder.routes")
const cityNamesRoutes = require("./routes/ShopRoutes/cityNames.routes")

//CUSTOMER ROUTES
const customerRoutes = require("./routes/CustomerRoutes/customer.routes")
const customerShopRoutes = require("./routes/CustomerRoutes/customerShop.routes")
const cartRoutes = require("./routes/CustomerRoutes/cart.routes")
const productDetailsRoutes = require("./routes/CustomerRoutes/productDetails.routes")
const gullakRoutes = require("./routes/CustomerRoutes/gullak.routes")
const referralRoutes = require("./routes/CustomerRoutes/referral.routes")
const customerFaqRoutes = require("./routes/CustomerRoutes/customerFaq.routes")
const orderRoutes = require("./routes/CustomerRoutes/order.routes")







//Admin
app.use("/api/admin", adminRoutes)
app.use("/api/product", productRoutes)
app.use("/api/settings", settingsRoutes)
app.use("/api/offer", offer)
app.use("/api/adminSupport", ticketRoutes); 
app.use("/api/shopApproval", shopApprovalRoutes);
app.use("/api/gullakDashboard", gullakDashboardRoutes);
app.use("/api/adminFaq", adminFaqRoutes);
app.use("/api/adminCustomer", adminCustomerRoutes);
app.use("/api/adminOrder", adminOrderRoutes);

//Shop 
app.use("/api/shop", shopRoutes)
app.use("/api/bank", bankRoutes)
app.use("/api/kyc", KYCroutes)
app.use("/api/bankDetails", bankDetailsRoutes)
app.use("/api/shopProduct", shopProductRoutes)
app.use("/api/sellerOrders", getSellerOrderRoutes);
app.use("/api/shopFaq", shopFaqRoutes);
app.use("/api/shopOrder", shopOrderRoutes);
app.use("/api/referralDashboard", referralDashboardRoutes);
app.use("/api/cityNames", cityNamesRoutes);

//customer 
app.use("/api/customer", customerRoutes);
app.use("/api/customerShop", customerShopRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/productDetails", productDetailsRoutes);
app.use("/api/referral", referralRoutes);
app.use("/api/gullak", gullakRoutes);
app.use("/api/customerFaq", customerFaqRoutes);
app.use("/api/order", orderRoutes);

module.exports = app;