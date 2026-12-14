const express = require('express')
const { verifyAdmin } = require('../../middleware/auth')
const { getVtuTransactions } = require('../../controllers/admin/vtuTransactionController')
const { getVtuConfigs, upsertVtuConfig, deleteVtuConfig } = require('../../controllers/admin/vtuConfigController')
const { getVtuNetworks, getVtuPlans } = require('../../controllers/admin/vtuLookupController')
const router = express.Router()

router.get('/vtu/transactions', verifyAdmin, getVtuTransactions)

router.get('/vtu/config', verifyAdmin, getVtuConfigs)
router.put('/vtu/config', verifyAdmin, upsertVtuConfig)
router.delete('/vtu/config/:id', verifyAdmin, deleteVtuConfig)

// Backs the network/plan dropdowns on the pricing override form.
router.get('/vtu/lookup/networks', verifyAdmin, getVtuNetworks)
router.get('/vtu/lookup/plans', verifyAdmin, getVtuPlans)

module.exports = router
