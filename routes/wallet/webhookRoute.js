const express = require('express');
const { handlePaystackWebhook } = require('../../controllers/wallet/webhookController');
const router = express.Router();

// Body is already parsed (and its raw bytes captured for signature
// verification) by the global express.json() in index.js.
router.post('/webhook/paystack', handlePaystackWebhook);

module.exports = router;