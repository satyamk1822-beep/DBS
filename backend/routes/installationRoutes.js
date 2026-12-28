const express = require("express");
const { createInstallation } = require("../controllers/installationController");

const router = express.Router();

router.post("/", createInstallation);

module.exports = router;
