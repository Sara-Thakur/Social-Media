const express = require('express');
const jwt = require('jsonwebtoken');
const supabase = require('../supabase');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_change_in_production';

// Custom hash function for MVP (In a real app, use bcrypt)
const crypto = require('crypto');
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const passwordHash = hashPassword(password);

    const { data, error } = await supabase
      .from('users_profiles')
      .insert([{ username, email, password_hash: passwordHash }])
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    const token = jwt.sign({ id: data.id, username: data.username }, JWT_SECRET, { expiresIn: '7d' });
    
    res.status(201).json({ token, user: { id: data.id, username: data.username, email: data.email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const passwordHash = hashPassword(password);

    const { data, error } = await supabase
      .from('users_profiles')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !data || data.password_hash !== passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: data.id, username: data.username }, JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user: { id: data.id, username: data.username, email: data.email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
