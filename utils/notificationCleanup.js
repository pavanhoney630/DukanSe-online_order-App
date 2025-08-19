const cron = require("node-cron");
const CustomerNotification = require("../models/CustomerModels/customerNotification.model");
const ShopNotification = require("../models/ShopModels/shopNotification.model");
 
// Runs every 1 minute to check for old notifications
cron.schedule("* * * * *", async () => {
  try {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
 
    // Delete old customer notifications
    const deletedCustomer = await CustomerNotification.deleteMany({
      createdAt: { $lt: cutoff }
    });
 
    // Delete old shop notifications
    const deletedShop = await ShopNotification.deleteMany({
      createdAt: { $lt: cutoff }
    });
 
    if (deletedCustomer.deletedCount > 0 || deletedShop.deletedCount > 0) {
      console.log(
        `🗑 Deleted ${deletedCustomer.deletedCount} customer notifications & ${deletedShop.deletedCount} shop notifications older than 5 minutes`
      );
    }
  } catch (err) {
    console.error("❌ Error cleaning up notifications:", err);
  }
});
 
 module.exports = notificationCleanup;