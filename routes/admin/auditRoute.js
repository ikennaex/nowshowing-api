const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getAuditLog } = require('../../controllers/admin/auditController')
const router = express.Router()

router.get('/audit-log', verifyAdmin, getAuditLog)

module.exports = router
