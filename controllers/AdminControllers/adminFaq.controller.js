const AdminFaq = require("../../models/AdminModels/adminFaq.model")

// ✅ Create FAQ
const createFAQ = async (req, res) => {
    try {
        const { question, answer } = req.body;

        if (!question || !answer) {
            return res.status(400).json({ success: false, message: 'Question and Answer are required' });
        }

        const existing = await AdminFaq.findOne({ question: question.trim() });
        if (existing) {
            return res.status(409).json({ success: false, message: 'FAQ already exists' });
        }

        const faq = await AdminFaq.create({
            question: question.trim(),
            answer: answer.trim()
        });

        return res.status(201).json({ success: true, message: 'FAQ created successfully', faq });
    } catch (err) {
        console.error("Create Admin FAQ Error:", err);
        return res.status(500).json({ success: false, message: "Failed to create FAQ" });
    }
};

// ✅ Get All FAQs for Admin
const getAllAdminFAQs = async (req, res) => {
    try {

        let { page = 1, limit = 10, } = req.query
        page = parseInt(page)
        limit = parseInt(limit)
        const skip = (page - 1) * limit
        const sort = { createdAt: -1 };

        const faqs = await AdminFaq.find({}, { question: 1, answer: 1 })
        .sort(sort)
        .skip(skip)
        .limit(limit);

        const totalFaqs = await AdminFaq.countDocuments();
        const totalPages = Math.ceil(totalFaqs / limit);
        const hasPrevious = page >1;
        const hasNext = page < totalPages;
        return res.status(200).json({ 
            success: true, 
            message: "All FAQ's with question and answer fetched successfully for admin",
            totalFaqs,
            totalPages,
            currentPage: page,
            previous: hasPrevious,
            next: hasNext,
            allFaqs: faqs 
        });
    } catch (err) {
        console.error("Get Admin FAQs Error:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch FAQs for admin" });
    }
};


// ✅ Get All FAQs
const getAllFAQsTitle = async (req, res) => {
    try {
        const faqs = await AdminFaq.find({}, { question: 1 }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, message: 'All FAQs Title fetched successfully', allFaqs: faqs });
    } catch (err) {
        console.error("Get All FAQs Error:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch FAQs" });
    }
};


// ✅ Get FAQ by ID
const getFAQById = async (req, res) => {
    try {
        const { faqId } = req.params;
        const faq = await AdminFaq.findById(faqId);

        if (!faq) {
            return res.status(404).json({ success: false, message: 'FAQ not found' });
        }

        return res.status(200).json({ 
            success: true, 
            message: "FAQ By Id fetched successfully",
            getFaqById: faq 
        });
    } catch (err) {
        console.error("Get FAQ by ID Error:", err);
        return res.status(500).json({ success: false, message: "Failed to fetch FAQ" });
    }
};



// ✅ Update FAQ by ID
const updateFAQById = async (req, res) => {
    try {
        const { faqId } = req.params;
        const { question, answer } = req.body;

        if (!question || !answer) {
            return res.status(400).json({ success: false, message: 'Question and Answer are required' });
        }

        const updatedFAQ = await AdminFaq.findByIdAndUpdate(
            faqId,
            {
                question: question.trim(),
                answer: answer.trim()
            },
            { new: true }
        );

        if (!updatedFAQ) {
            return res.status(404).json({ success: false, message: 'FAQ not found' });
        }

        return res.status(200).json({ success: true, message: 'FAQ Details Updated Successfully', updatedFaq: updatedFAQ });
    } catch (err) {
        console.error("Update FAQ Error:", err);
        return res.status(500).json({ success: false, message: "Failed to update FAQ" });
    }
};

// ✅ Delete FAQ by ID
const deleteFAQById = async (req, res) => {
    try {
        const { faqId } = req.params;

        const deleted = await AdminFaq.findByIdAndDelete(faqId);

        if (!deleted) {
            return res.status(404).json({ success: false, message: 'FAQ not found' });
        }

        return res.status(200).json({ success: true, message: 'FAQ deleted successfully' });
    } catch (err) {
        console.error("Delete FAQ Error:", err);
        return res.status(500).json({ success: false, message: "Failed to delete FAQ" });
    }
};


module.exports = {
    createFAQ,
    getAllFAQsTitle,
    getFAQById,
    getAllAdminFAQs,
    updateFAQById,
    deleteFAQById
};