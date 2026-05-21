const API_URL = 'http://localhost:3000/api';

const api = {
  getToken: () => localStorage.getItem('token'),
  setToken: (token) => localStorage.setItem('token', token),
  removeToken: () => localStorage.removeItem('token'),
  
  getUser: () => JSON.parse(localStorage.getItem('user')),
  setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
  removeUser: () => localStorage.removeItem('user'),

  getHeaders: () => {
    const headers = { 'Content-Type': 'application/json' };
    const token = api.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  },

  async request(endpoint, options = {}) {
    options.headers = api.getHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'API Error');
    return data;
  },

  // Auth
  login: (email, password) => api.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (username, email, password) => api.request('/auth/register', { method: 'POST', body: JSON.stringify({ username, email, password }) }),
  
  // Communities
  getCommunities: () => api.request('/communities'),
  getCommunity: (slug) => api.request(`/communities/${slug}`),
  createCommunity: (name, description) => api.request('/communities', { method: 'POST', body: JSON.stringify({ name, description }) }),

  // Posts
  getPosts: (communityId = null, sort = 'latest') => {
    let query = `?sort=${sort}`;
    if (communityId) query += `&community_id=${communityId}`;
    return api.request(`/posts${query}`);
  },
  getPost: (id) => api.request(`/posts/${id}`),
  createPost: (title, content, community_id, image_url) => api.request('/posts', { method: 'POST', body: JSON.stringify({ title, content, community_id, image_url }) }),
  votePost: (id, type) => api.request(`/posts/${id}/vote`, { method: 'POST', body: JSON.stringify({ type }) }),

  // Comments
  getComments: (postId) => api.request(`/comments/post/${postId}`),
  createComment: (postId, content) => api.request(`/comments/post/${postId}`, { method: 'POST', body: JSON.stringify({ content }) }),
};
