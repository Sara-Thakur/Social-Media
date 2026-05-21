const express = require('express');
const supabase = require('../supabase');
const router = express.Router();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_change_in_production';

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) return res.status(403).json({ error: 'Invalid token' });
      req.user = user;
      next();
    });
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

// GET /api/comments/post/:postId - Get comments for a post
router.get('/post/:postId', async (req, res) => {
  const { postId } = req.params;
  
  const { data, error } = await supabase
    .from('comments')
    .select(`
      *,
      users_profiles(username)
    `)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/comments/post/:postId - Add a comment to a post
router.post('/post/:postId', authenticate, async (req, res) => {
  const { postId } = req.params;
  const { content } = req.body;

  if (!content) return res.status(400).json({ error: 'Content is required' });

  const { data, error } = await supabase
    .from('comments')
    .insert([{ content, post_id: postId, author_id: req.user.id }])
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

module.exports = router;
