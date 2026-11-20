const express = require('express')
const { handleRegister } = require('../../controllers/auth/registerController')
const { registerLimiter } = require('../../middleware/rateLimiters')
const router = express.Router()

router.post("/register", registerLimiter, handleRegister)


module.exports = router