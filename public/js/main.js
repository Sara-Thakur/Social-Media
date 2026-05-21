function initApp() {
  const user = api.getUser();
  const authSection = document.getElementById('authSection');
  
  if (user) {
    authSection.innerHTML = `
      <span class="navbar-text me-3">Welcome, <strong>${user.username}</strong></span>
      <button class="btn btn-outline-light btn-sm" onclick="logout()">Logout</button>
    `;
  } else {
    authSection.innerHTML = `
      <a href="/login.html" class="btn btn-outline-light btn-sm me-2">Login</a>
      <a href="/register.html" class="btn btn-primary btn-sm">Sign Up</a>
    `;
  }
}

function logout() {
  api.removeToken();
  api.removeUser();
  window.location.href = '/';
}

function timeSince(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return Math.floor(seconds) + " seconds ago";
}

function createPostCard(post) {
  return `
    <div class="card card-post mb-3 d-flex flex-row post-card-element" id="post-${post.id}" data-score="${post.score || 0}" data-date="${new Date(post.created_at).getTime()}">
      <div class="bg-light p-2 vote-arrows border-end" style="min-width: 50px;">
        <i class="bi bi-arrow-up-circle upvote" onclick="vote('${post.id}', 1, event)" title="Upvote"></i>
        <span class="fw-bold my-1 text-center w-100" id="score-${post.id}">${post.score || 0}</span>
        <i class="bi bi-arrow-down-circle downvote" onclick="vote('${post.id}', -1, event)" title="Downvote"></i>
      </div>
      <div class="card-body" style="cursor: pointer;" onclick="window.location.href='/post.html?id=${post.id}'">
        <small class="text-muted mb-2 d-block">
          <strong><a href="/community.html?slug=${post.communities.slug}" class="text-dark text-decoration-none" onclick="event.stopPropagation()">r/${post.communities.name}</a></strong>
          • Posted by u/${post.users_profiles.username} ${timeSince(post.created_at)}
        </small>
        <h5 class="card-title">${post.title}</h5>
        <p class="card-text text-truncate">${post.content || ''}</p>
        ${post.image_url ? `<img src="${post.image_url}" class="img-fluid rounded mb-2" style="max-height: 300px; object-fit: cover;" />` : ''}
        <div class="text-muted mt-2">
          <i class="bi bi-chat-left-text"></i> ${post.comment_count || 0} Comments
        </div>
      </div>
    </div>
  `;
}

async function vote(postId, type, event) {
  event.stopPropagation();
  if (!api.getToken()) {
    alert("Please log in to vote!");
    return;
  }
  
  try {
    await api.votePost(postId, type);
    const scoreEl = document.getElementById(`score-${postId}`);
    const postCard = document.getElementById(`post-${postId}`);
    
    if (scoreEl && postCard) {
      let currentScore = parseInt(scoreEl.innerText);
      let newScore = currentScore + type;
      scoreEl.innerText = newScore;
      postCard.setAttribute('data-score', newScore);
      
      const container = document.getElementById('postsContainer');
      if (container) {
        const popularBtn = document.getElementById('sortPopular');
        const isPopular = popularBtn && popularBtn.classList.contains('active');
        
        if (isPopular) {
          const posts = Array.from(container.querySelectorAll('.post-card-element'));
          posts.sort((a, b) => parseInt(b.getAttribute('data-score')) - parseInt(a.getAttribute('data-score')));
          posts.forEach(post => container.appendChild(post));
        }
      }
    }
  } catch (err) {
    alert(err.message);
  }
}

async function loadSidebarCommunities() {
  try {
    const communities = await api.getCommunities();
    const list = document.getElementById('sidebarCommunities');
    if (list) {
      list.innerHTML = communities.slice(0, 5).map(c => 
        `<li class="list-group-item d-flex justify-content-between align-items-center">
          <a href="/community.html?slug=${c.slug}" class="text-decoration-none text-dark">r/${c.name}</a>
        </li>`
      ).join('');
    }
    
    const dropdown = document.getElementById('communitiesDropdownContainer');
    if (dropdown) {
      dropdown.innerHTML = `
        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
          Communities
        </a>
        <ul class="dropdown-menu">
          ${communities.map(c => `<li><a class="dropdown-item" href="/community.html?slug=${c.slug}">r/${c.name}</a></li>`).join('')}
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item fw-bold" href="/create-community.html">Create New...</a></li>
        </ul>
      `;
    }
  } catch (err) {
    console.error("Failed to load communities");
  }
}
