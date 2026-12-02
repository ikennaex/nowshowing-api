const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getReport } = require('../../controllers/admin/reportsController')
const router = express.Router()

router.get('/reports/:type', verifyAdmin, getReport)

module.exports = router
