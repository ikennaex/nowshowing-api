const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getVirtualAccounts } = require('../../controllers/admin/virtualAccountController')
const router = express.Router()

router.get('/virtual-accounts', verifyAdmin, getVirtualAccounts)

module.exports = router
