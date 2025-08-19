const express = require("express")
const router = express.Router()

const { createFAQ, getAllFAQsTitle, getFAQById, getAllAdminFAQs, updateFAQById, deleteFAQById } = require("../../controllers/AdminControllers/adminFaq.controller")

router.post("/addFaq", createFAQ)
router.get("/getAllFaqsTitle", getAllFAQsTitle)
router.get("/getFaqById/:faqId", getFAQById)
router.get("/getAllAdminFaqs", getAllAdminFAQs)
router.put("/updateFaqById/:faqId", updateFAQById)
router.delete("/deleteFaqById/:faqId", deleteFAQById)

module.exports = router
