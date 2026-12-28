const Installation = require("../models/Installation");

const serviceTypes = ["Installation", "Replacement", "Inspection", "Solar Site Visit"];

exports.createInstallation = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const product = typeof body.product === "string" ? body.product.trim() : "";
    const serviceType = typeof body.serviceType === "string" ? body.serviceType : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const pincode = typeof body.pincode === "string" ? body.pincode.trim() : "";
    const preferredDate = new Date(body.preferredDate);
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || name.length > 100 || !phone || phone.length > 20
      || !product || product.length > 100 || !serviceTypes.includes(serviceType)
      || !address || address.length > 500 || !pincode || pincode.length > 10
      || Number.isNaN(preferredDate.getTime()) || preferredDate < new Date()
      || message.length > 2000) {
      return res.status(400).json({ success: false, message: "Please provide valid installation details" });
    }

    const request = await Installation.create({
      name,
      phone,
      product,
      serviceType,
      address,
      pincode,
      preferredDate,
      message
    });
    res.status(201).json({
      success: true,
      message: "Installation request submitted. DBS will contact you to confirm.",
      requestId: request.id
    });
  } catch (error) {
    next(error);
  }
};
