const Inquiry = require("../models/Inquiry");

exports.createInquiry = async (req, res, next) => {
  try {
    const { name, phone, interest, message = "" } = req.body || {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100
      || typeof phone !== "string" || !phone.trim() || phone.trim().length > 20
      || !["Battery", "Inverter", "Solar"].includes(interest)
      || typeof message !== "string" || message.length > 2000) {
      return res.status(400).json({ success: false, message: "Please provide valid enquiry details" });
    }

    const inquiry = await Inquiry.create({
      name: name.trim(),
      phone: phone.trim(),
      interest,
      message: message.trim()
    });
    res.status(201).json({ success: true, message: "Thanks! Your enquiry has been received", inquiryId: inquiry.id });
  } catch (error) {
    next(error);
  }
};
