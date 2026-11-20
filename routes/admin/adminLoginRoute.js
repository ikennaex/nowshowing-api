const express = require('express')
const { loginAdmin, getAdminProfile } = require('../../controllers/admin/adminLoginController')
const { verifyAdmin } = require('../../middleware/auth')
const { adminLoginLimiter } = require('../../middleware/rateLimiters')
const router = express.Router()

router.post('/', adminLoginLimiter, loginAdmin)
router.get('/profile', verifyAdmin, getAdminProfile)

module.exports = router 