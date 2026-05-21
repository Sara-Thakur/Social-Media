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

// GET /api/posts - Get all posts with sorting (latest or popular) and optional community filter
router.get('/', async (req, res) => {
  const { community_id, sort } = req.query; // sort = 'latest' or 'popular'
  
  let query = supabase
    .from('posts')
    .select(`
      *,
      communities(name, slug),
      users_profiles(username),
      votes(type),
      comments(count)
    `);

  if (community_id) {
    query = query.eq('community_id', community_id);
  }

  const { data, error } = await query;

  if (error) return res.status(500).json({ error: error.message });

  // Calculate scores
  const posts = data.map(post => {
    let score = 0;
    post.votes.forEach(v => score += v.type);
    return {
      ...post,
      score,
      comment_count: post.comments[0] ? post.comments[0].count : 0
    };
  });

  // Sort
  if (sort === 'popular') {
    posts.sort((a, b) => b.score - a.score);
  } else {
    // latest
    posts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  res.json(posts);
});

// GET /api/posts/:id - Get a specific post
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('posts')
    .select(`
      *,
      communities(name, slug),
      users_profiles(username),
      votes(type)
    `)
    .eq('id', id)
    .single();

  if (error) return res.status(404).json({ error: 'Post not found' });

  let score = 0;
  data.votes.forEach(v => score += v.type);
  data.score = score;

  res.json(data);
});

// POST /api/posts - Create a post
router.post('/', authenticate, async (req, res) => {
  const { title, content, community_id, image_url } = req.body;
  
  if (!title || !community_id) {
    return res.status(400).json({ error: 'Title and community_id are required' });
  }

  const { data, error } = await supabase
    .from('posts')
    .insert([{ title, content, community_id, image_url, author_id: req.user.id }])
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

// POST /api/posts/:id/vote - Upvote/Downvote a post
router.post('/:id/vote', authenticate, async (req, res) => {
  const { id } = req.params;
  const { type } = req.body; // 1 or -1

  if (type !== 1 && type !== -1) {
    return res.status(400).json({ error: 'Vote type must be 1 or -1' });
  }

  // Check if vote already exists
  const { data: existingVote } = await supabase
    .from('votes')
    .select('*')
    .eq('user_id', req.user.id)
    .eq('post_id', id)
    .single();

  if (existingVote) {
    if (existingVote.type === type) {
      // Remove vote if clicking same button
      const { error } = await supabase.from('votes').delete().eq('id', existingVote.id);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ message: 'Vote removed' });
    } else {
      // Update vote
      const { error } = await supabase.from('votes').update({ type }).eq('id', existingVote.id);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ message: 'Vote updated' });
    }
  } else {
    // Insert new vote
    const { error } = await supabase.from('votes').insert([{ user_id: req.user.id, post_id: id, type }]);
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ message: 'Vote added' });
  }
});

module.exports = router;
