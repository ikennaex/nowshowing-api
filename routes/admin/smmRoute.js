const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getSmmOrders, fulfillSmmOrder } = require('../../controllers/admin/smmController')
const router = express.Router()

router.get('/smm-orders', verifyAdmin, getSmmOrders)
router.patch('/smm-orders/:id/fulfill', verifyAdmin, fulfillSmmOrder)

module.exports = router
