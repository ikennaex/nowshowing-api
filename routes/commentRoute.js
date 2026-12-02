const express = require('express')
const router = express.Router()
;
const { postComment, getComments, getAllComments, editComment, deleteComment } = require('../controllers/commentController');
const { verifyAdmin } = require('../middleware/auth');

router.route("/")
.post(postComment)
.delete(verifyAdmin, deleteComment)  // must be admin to delete comments

router.route("/all") // admin moderation: all comments across all blogs
.get(verifyAdmin, getAllComments)

router.route("/:id") // id of the blog to be updated
.get(getComments)

router.route("/:id/edit") // id of the comment to edit
.put(verifyAdmin, editComment)



// router.route("/:id")
// .get(getCinemaMovieById)
// .put(verifyAdmin, editCinemaMovie) 
// .delete(verifyAdmin, deleteCinemaMovie)


module.exports = router