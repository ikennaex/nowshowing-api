const express = require('express')
const { authToken } = require('../../../middleware/auth')
const {deleteAccount, requestDeleteAccountWeb, confirmDeleteAccountWeb} = require('../../../controllers/user/profile/deleteUserController')
const router = express.Router()

router.delete('/account/delete', authToken, deleteAccount)
router.post('/account/delete-request', requestDeleteAccountWeb)
// Reached via the link emailed by delete-request — a browser navigation, not
// an app screen, so this stays outside the authenticated JSON API surface.
router.get('/account/confirm-delete', confirmDeleteAccountWeb)
module.exports = router