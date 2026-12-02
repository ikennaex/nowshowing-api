const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getVtuTransactions } = require('../../controllers/admin/vtuTransactionController')
const { getVtuConfigs, upsertVtuConfig, deleteVtuConfig } = require('../../controllers/admin/vtuConfigController')
const router = express.Router()

router.get('/vtu/transactions', verifyAdmin, getVtuTransactions)

router.get('/vtu/config', verifyAdmin, getVtuConfigs)
router.put('/vtu/config', verifyAdmin, upsertVtuConfig)
router.delete('/vtu/config/:id', verifyAdmin, deleteVtuConfig)

module.exports = router
