const commentModel = require("../models/comments");

const postComment = async (req, res) => {
  try {
    const { blogId, user, text } = req.body;

    const commentDoc = await commentModel.create({ blog: blogId, user, text });
    res
      .status(200)
      .json({ message: "Comment uploaded successfully", commentDoc });
    res.json();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error posting comment" });
  }
};

const getComments = async (req, res) => {
  try {
    const comments = await commentModel
      .find({ blog: req.params.id })
      .sort({ createdAt: -1 });
    res.status(200).json(comments);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch comments", error: err.message });
  }
};

const getAllComments = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const comments = await commentModel
      .find({})
      .populate("blog", "title")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json(comments);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch comments", error: err.message });
  }
};

const editComment = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ message: "Text is required" });
    }

    const comment = await commentModel.findByIdAndUpdate(
      req.params.id,
      { text },
      { new: true },
    );

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    res.status(200).json({ message: "Comment updated successfully", comment });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to update comment", error: err.message });
  }
};

const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.body;

    if (!commentId) {
      return res.status(400).json({ message: "Comment ID is required" });
    }

    const comment = await commentModel.findByIdAndDelete(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to delete comment", error: err.message });
  }
};

module.exports = { postComment, getComments, getAllComments, editComment, deleteComment};
