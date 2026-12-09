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
    { id: 'mom', name: 'Your mom', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'wholesome' },
    { id: 'crush', name: 'Your crush', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'flirty' },
    { id: 'ex', name: 'Your ex', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'salty' },
    { id: 'friend', name: 'Your friend', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'chaotic' }
];
let userLikes = JSON.parse(localStorage.getItem('feedtest_user_likes') || '{}');
let sentPosts = JSON.parse(localStorage.getItem('feedtest_sent') || '[]');

function saveProfiles() {
    localStorage.setItem('feedtest_profiles', JSON.stringify(profiles));
}
function saveUserLikes() {
    localStorage.setItem('feedtest_user_likes', JSON.stringify(userLikes));
}
function saveSent() {
    localStorage.setItem('feedtest_sent', JSON.stringify(sentPosts));
}

// Random likes + comments + sent posts simulation
function simulateRandomActivity() {
    if (mediaItems.length === 0) return;
    profiles.forEach(profile => {
        // Higher like rate (40%)
        if (Math.random() < 0.4) {
            const randomPost = mediaItems[Math.floor(Math.random() * mediaItems.length)];
            if (!profile.likedPosts.includes(randomPost.id)) {
                profile.likedPosts.push(randomPost.id);
            }
        }
        // Chance to leave a comment
        if (Math.random() < 0.25) {
            const randomPost = mediaItems[Math.floor(Math.random() * mediaItems.length)];
            if (!postData[randomPost.id]) postData[randomPost.id] = { comments: [], hashtags: [] };
            const commentText = generateComment(profile, randomPost);
            const commentObj = { text: commentText, by: profile.id, name: profile.name };
            postData[randomPost.id].comments.push(commentObj);
            if (!profile.commentsMade) profile.commentsMade = [];
            profile.commentsMade.push({ postId: randomPost.id, text: commentText });
            localStorage.setItem('feedtest_posts', JSON.stringify(postData));
        }
        // Chance to send the user a post
        if (Math.random() < 0.12) {
            sendProfilePost(profile);
        }
    });
    saveProfiles();
    renderFeed();
}

function generateComment(profile, post) {
    const type = post.type === 'video' ? 'video' : (post.isGif ? 'gif' : 'pic');
    const templates = {
        wholesome: [
            `Love this ${type}! So cute ❤️`,
            `Aww, this made my day`,
            `Beautiful ${type}, honey`,
            `Sending love on this one`
        ],
        flirty: [
            `Okay wow, this ${type} is doing things to me`,
            `You look good in this ${type}`,
            `Save some for the rest of us 😉`,
            `This ${type} is unfairly attractive`
        ],
        salty: [
            `Still posting these ${type}s I see`,
            `Cool ${type}. Whatever.`,
            `Remember when you used to post better stuff`,
            `This ${type} is... fine`
        ],
        chaotic: [
            `LMAOOO this ${type} is unhinged`,
            `I can't believe you posted this ${type}`,
            `Absolute chaos, I love it`,
            `This ${type} is going in the group chat`
        ]
    };
    const list = templates[profile.personality] || templates.chaotic;
    return list[Math.floor(Math.random() * list.length)];
}

function sendProfilePost(profile) {
    const captions = {
        wholesome: [
            "Thought you might like this ❤️",
            "Saw this and thought of you, sweetie",
            "Sending something nice your way"
        ],
        flirty: [
            "This made me think of you...",
            "You should see this",
            "Bet this would get your attention"
        ],
        salty: [
            "This reminded me of us. Whatever.",
            "Figured you'd want to see this",
            "Here. Don't say I never send you anything"
        ],
        chaotic: [
            "YOU NEED TO SEE THIS RIGHT NOW",
            "This is unhinged and you deserve it",
            "Sending this before I forget"
        ]
    };
    const list = captions[profile.personality] || captions.chaotic;
    const caption = list[Math.floor(Math.random() * list.length)];

    let attachedMedia = null;
    if (mediaItems.length > 0 && Math.random() < 0.6) {
        attachedMedia = mediaItems[Math.floor(Math.random() * mediaItems.length)];
    }

    const sent = {
        id: 'sent-' + Date.now() + Math.random(),
        from: profile.id,
        fromName: profile.name,
        avatar: profile.avatar,
        caption: caption,
        media: attachedMedia ? { url: attachedMedia.url, type: attachedMedia.type, isGif: attachedMedia.isGif } : null,
        timestamp: Date.now()
    };
    sentPosts.unshift(sent);
    if (sentPosts.length > 30) sentPosts.pop();
    saveSent();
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
    setTimeout(simulateRandomActivity, 800);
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

    // Render sent posts from profiles first
    sentPosts.forEach(sent => {
        const post = document.createElement('div');
        post.className = 'post';
        post.style.border = '2px solid #ff6b9d';

        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.alignItems = 'center';
        header.style.gap = '8px';
        header.style.marginBottom = '8px';
        header.style.fontWeight = 'bold';
        if (sent.avatar) {
            const img = document.createElement('img');
            img.src = sent.avatar;
            img.style.width = '32px';
            img.style.height = '32px';
            img.style.borderRadius = '50%';
            header.appendChild(img);
        }
        header.appendChild(document.createTextNode(sent.fromName + ' sent you a post'));
        post.appendChild(header);

        const caption = document.createElement('p');
        caption.textContent = sent.caption;
        caption.style.fontStyle = 'italic';
        post.appendChild(caption);

        if (sent.media) {
            const media = document.createElement(sent.media.type === 'video' ? 'video' : 'img');
            media.src = sent.media.url;
            if (sent.media.type === 'video') {
                media.controls = true;
                media.loop = true;
                media.muted = true;
            }
            media.style.maxHeight = '400px';
            post.appendChild(media);
        }

        feed.appendChild(post);
    });

    if (mediaItems.length === 0 && sentPosts.length === 0) {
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
            if (typeof c === 'string') {
                p.textContent = `💬 ${c}`;
            } else {
                p.textContent = `💬 ${c.name}: ${c.text}`;
            }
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
        card.style.cursor = 'pointer';
        card.onclick = () => showProfileDetail(p);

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
        likedCount.textContent = `Liked ${p.likedPosts.length} posts • ${ (p.commentsMade||[]).length } comments`;

        info.appendChild(nameInput);
        info.appendChild(document.createElement('br'));
        info.appendChild(avatarInput);
        info.appendChild(likedCount);

        card.appendChild(avatar);
        card.appendChild(info);
        profilesView.appendChild(card);
    });
}

function showProfileDetail(profile) {
    profilesView.innerHTML = `<h2 style="text-align:center;color:#ff6b9d;">${profile.name}</h2>
        <button id="backToProfiles" style="margin-bottom:15px;">← Back to Profiles</button>`;
    document.getElementById('backToProfiles').onclick = renderProfiles;

    const likedSection = document.createElement('div');
    likedSection.innerHTML = '<h3>Liked Posts</h3>';
    const likedPosts = mediaItems.filter(m => profile.likedPosts.includes(m.id));
    if (likedPosts.length === 0) {
        likedSection.innerHTML += '<p>No likes yet.</p>';
    } else {
        likedPosts.forEach(item => {
            const mini = document.createElement('div');
            mini.className = 'post';
            mini.style.maxWidth = '300px';
            const media = document.createElement(item.type === 'video' ? 'video' : 'img');
            media.src = item.url;
            media.style.maxHeight = '200px';
            mini.appendChild(media);
            likedSection.appendChild(mini);
        });
    }
    profilesView.appendChild(likedSection);

    const commentsSection = document.createElement('div');
    commentsSection.innerHTML = '<h3>Comments Made</h3>';
    const made = profile.commentsMade || [];
    if (made.length === 0) {
        commentsSection.innerHTML += '<p>No comments yet.</p>';
    } else {
        made.forEach(c => {
            const p = document.createElement('p');
            p.textContent = `💬 ${c.text}`;
            commentsSection.appendChild(p);
        });
    }
    profilesView.appendChild(commentsSection);
}

// Initial
renderFeed();
setInterval(simulateRandomActivity, 8000); // more frequent activity
