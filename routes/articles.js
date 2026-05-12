const express = require('express');
const router = express.Router();
const Article = require('../models/Article');
const auth = require('../middleware/auth'); // our security checkpoint

// CREATE article - only contributors can do this
// POST /api/articles
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'contributor')
    return res.status(403).json({ msg: 'Only contributors can create articles' });

  const { title, content } = req.body;
  const article = new Article({
    title, content,
    author: req.user.id,
    authorName: req.user.username
  });
  await article.save();
  res.json(article);
});

// VIEW own articles - contributor sees only their articles
// GET /api/articles/mine
router.get('/mine', auth, async (req, res) => {
  const articles = await Article.find({ author: req.user.id });
  res.json(articles);
});

// VIEW pending articles - only admin can see these
// GET /api/articles/pending
router.get('/pending', auth, async (req, res) => {
  if (req.user.role !== 'admin')
    return res.status(403).json({ msg: 'Admins only' });

  const articles = await Article.find({ status: 'pending' });
  res.json(articles);
});

// APPROVE or REJECT an article - only admin
// PUT /api/articles/:id/status
router.put('/:id/status', auth, async (req, res) => {
  if (req.user.role !== 'admin')
    return res.status(403).json({ msg: 'Admins only' });

  const { status } = req.body; // expects 'approved' or 'rejected'
  const article = await Article.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true } // return the updated article
  );
  res.json(article);
});

// VIEW published articles - anyone can see these (no auth needed)
// GET /api/articles/published
router.get('/published', async (req, res) => {
  const articles = await Article.find({ status: 'approved' });
  res.json(articles);
});

module.exports = router;