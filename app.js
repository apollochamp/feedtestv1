// FeedTest v1 - Social Media Feed Simulator
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const clearBtn = document.getElementById('clearBtn');
const feed = document.getElementById('feed');
const profilesView = document.getElementById('profiles');
const feedTab = document.getElementById('feedTab');
const profilesTab = document.getElementById('profilesTab');
const scrollTopBtn = document.getElementById('scrollTopBtn');

// Tabs
feedTab.onclick = () => {
    feed.style.display = 'block';
    profilesView.style.display = 'none';
    feedTab.classList.add('active');
    profilesTab.classList.remove('active');
};
profilesTab.onclick = () => {
    feed.style.display = 'none';
    profilesView.style.display = 'block';
    profilesTab.classList.add('active');
    feedTab.classList.remove('active');
    renderProfiles();
};

// Scroll
feed.addEventListener('scroll', () => {
    if (feed.scrollTop > 300) scrollTopBtn.classList.add('visible');
    else scrollTopBtn.classList.remove('visible');
});
scrollTopBtn.onclick = () => feed.scrollTo({ top: 0, behavior: 'smooth' });

document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') feed.scrollBy({ top: 300, behavior: 'smooth' });
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') feed.scrollBy({ top: -300, behavior: 'smooth' });
    else if (e.key === 'Home') feed.scrollTo({ top: 0, behavior: 'smooth' });
    else if (e.key === 'End') feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
});

// Data
let mediaItems = [];
let postData = JSON.parse(localStorage.getItem('feedtest_posts') || '{}');
let profiles = JSON.parse(localStorage.getItem('feedtest_profiles') || 'null') || [
    { id: 'mom', name: 'Your mom', avatar: null, likedPosts: [], likedComments: [] },
    { id: 'crush', name: 'Your crush', avatar: null, likedPosts: [], likedComments: [] },
    { id: 'ex', name: 'Your ex', avatar: null, likedPosts: [], likedComments: [] },
    { id: 'friend', name: 'Your friend', avatar: null, likedPosts: [], likedComments: [] }
];
let userLikes = JSON.parse(localStorage.getItem('feedtest_user_likes') || '{}');

function saveProfiles() {
    localStorage.setItem('feedtest_profiles', JSON.stringify(profiles));
}
function saveUserLikes() {
    localStorage.setItem('feedtest_user_likes', JSON.stringify(userLikes));
}

// Random likes simulation
function simulateRandomLikes() {
    if (mediaItems.length === 0) return;
    profiles.forEach(profile => {
        if (Math.random() < 0.15) {
            const randomPost = mediaItems[Math.floor(Math.random() * mediaItems.length)];
            if (!profile.likedPosts.includes(randomPost.id)) {
                profile.likedPosts.push(randomPost.id);
            }
        }
    });
    saveProfiles();
}

// Upload
uploadBtn.onclick = () => fileInput.click();
fileInput.onchange = (e) => {
    Array.from(e.target.files).forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        mediaItems.push({ url, type, name: file.name, id: Date.now() + Math.random(), isGif });
    });
    renderFeed();
    fileInput.value = '';
    setTimeout(simulateRandomLikes, 800);
};

shuffleBtn.onclick = () => {
    mediaItems = mediaItems.sort(() => Math.random() - 0.5);
    renderFeed();
};

clearBtn.onclick = () => {
    if (confirm('Clear all media and comments?')) {
        mediaItems = [];
        postData = {};
        localStorage.removeItem('feedtest_posts');
        renderFeed();
    }
};

function renderFeed() {
    feed.innerHTML = '';
    if (mediaItems.length === 0) {
        feed.innerHTML = '<div class="post"><p style="text-align:center;">Upload some media to start the feed! 📸</p></div>';
        return;
    }
    mediaItems.forEach(item => {
        const post = document.createElement('div');
        post.className = 'post';
        post.dataset.id = item.id;

        const media = document.createElement(item.type === 'video' ? 'video' : 'img');
        media.src = item.url;
        if (item.type === 'video') {
            media.controls = true;
            media.loop = true;
            media.autoplay = true;
            media.muted = true;
            media.playsInline = true;
        }
        if (item.isGif) media.loop = true;
        media.alt = item.name;

        const likeBtn = document.createElement('button');
        likeBtn.className = 'like-btn' + (userLikes[item.id] ? ' liked' : '');
        likeBtn.textContent = userLikes[item.id] ? '❤️' : '🤍';
        likeBtn.onclick = () => {
            userLikes[item.id] = !userLikes[item.id];
            saveUserLikes();
            renderFeed();
        };

        const likedBy = document.createElement('div');
        likedBy.className = 'liked-by';
        const likers = profiles.filter(p => p.likedPosts.includes(item.id));
        if (likers.length > 0) {
            likers.forEach(p => {
                const span = document.createElement('span');
                if (p.avatar) {
                    const img = document.createElement('img');
                    img.src = p.avatar;
                    span.appendChild(img);
                }
                span.appendChild(document.createTextNode(p.name));
                likedBy.appendChild(span);
            });
            likedBy.insertBefore(document.createTextNode('Liked by '), likedBy.firstChild);
        }

        const commentsDiv = document.createElement('div');
        commentsDiv.className = 'comments';

        const commentList = document.createElement('div');
        commentList.className = 'comment-list';
        const data = postData[item.id] || { comments: [], hashtags: [] };
        data.comments.forEach((c, idx) => {
            const p = document.createElement('p');
            p.textContent = `💬 ${c}`;
            const commentLikers = profiles.filter(pr => pr.likedComments && pr.likedComments.includes(item.id + ':' + idx));
            if (commentLikers.length) {
                p.textContent += ` (liked by ${commentLikers.map(pr => pr.name).join(', ')})`;
            }
            commentList.appendChild(p);
        });

        const tags = document.createElement('div');
        tags.className = 'tags';
        tags.textContent = data.hashtags.map(h => `#${h}`).join(' ');

        const commentInput = document.createElement('input');
        commentInput.className = 'comment-input';
        commentInput.placeholder = 'Add a comment...';
        commentInput.onkeypress = (e) => {
            if (e.key === 'Enter' && commentInput.value.trim()) {
                if (!postData[item.id]) postData[item.id] = { comments: [], hashtags: [] };
                const newIdx = postData[item.id].comments.length;
                postData[item.id].comments.push(commentInput.value.trim());
                localStorage.setItem('feedtest_posts', JSON.stringify(postData));
                profiles.forEach(pr => {
                    if (Math.random() < 0.3) {
                        if (!pr.likedComments) pr.likedComments = [];
                        pr.likedComments.push(item.id + ':' + newIdx);
                    }
                });
                saveProfiles();
                commentInput.value = '';
                renderFeed();
            }
        };

        const hashtagInput = document.createElement('input');
        hashtagInput.className = 'hashtag-input';
        hashtagInput.placeholder = 'Add hashtag (no #)';
        const tagBtn = document.createElement('button');
        tagBtn.textContent = 'Tag';
        tagBtn.onclick = () => {
            const tag = hashtagInput.value.trim().replace('#', '');
            if (tag) {
                if (!postData[item.id]) postData[item.id] = { comments: [], hashtags: [] };
                if (!postData[item.id].hashtags.includes(tag)) {
                    postData[item.id].hashtags.push(tag);
                    localStorage.setItem('feedtest_posts', JSON.stringify(postData));
                    hashtagInput.value = '';
                    renderFeed();
                }
            }
        };

        commentsDiv.appendChild(commentList);
        commentsDiv.appendChild(tags);
        commentsDiv.appendChild(commentInput);
        commentsDiv.appendChild(hashtagInput);
        commentsDiv.appendChild(tagBtn);

        post.appendChild(media);
        post.appendChild(likeBtn);
        if (likedBy.childNodes.length) post.appendChild(likedBy);
        post.appendChild(commentsDiv);
        feed.appendChild(post);
    });
}

function renderProfiles() {
    profilesView.innerHTML = '<h2 style="text-align:center;color:#ff6b9d;">Profiles</h2>';
    profiles.forEach(p => {
        const card = document.createElement('div');
        card.className = 'profile-card';

        const avatar = document.createElement('img');
        avatar.src = p.avatar || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="100%" height="100%" fill="%23333"/><text x="50%" y="55%" fill="%23fff" font-size="20" text-anchor="middle" dy=".3em">?</text></svg>';
        avatar.alt = p.name;

        const info = document.createElement('div');
        info.className = 'profile-info';

        const nameInput = document.createElement('input');
        nameInput.value = p.name;
        nameInput.onchange = () => {
            p.name = nameInput.value.trim() || p.name;
            saveProfiles();
        };

        const avatarInput = document.createElement('input');
        avatarInput.type = 'file';
        avatarInput.accept = 'image/*';
        avatarInput.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    p.avatar = ev.target.result;
                    saveProfiles();
                    renderProfiles();
                };
                reader.readAsDataURL(file);
            }
        };

        const likedCount = document.createElement('div');
        likedCount.style.fontSize = '0.85em';
        likedCount.style.opacity = '0.8';
        likedCount.textContent = `Liked ${p.likedPosts.length} posts`;

        info.appendChild(nameInput);
        info.appendChild(document.createElement('br'));
        info.appendChild(avatarInput);
        info.appendChild(likedCount);

        card.appendChild(avatar);
        card.appendChild(info);
        profilesView.appendChild(card);
    });
}

// Initial
renderFeed();
setInterval(simulateRandomLikes, 12000);
