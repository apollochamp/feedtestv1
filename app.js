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
const chatsBtn = document.getElementById('chatsBtn');
const chatsPanel = document.getElementById('chatsPanel');
const folderBtn = document.getElementById('folderBtn');
const folderInput = document.getElementById('folderInput');
const liveFolderBtn = document.getElementById('liveFolderBtn');
const cleanupBtn = document.getElementById('cleanupBtn');

let liveDirHandle = null;
let liveFiles = [];
let liveMode = false;
let dailyPool = [];
let currentDay = localStorage.getItem('feedtest_day') || '';
let dailySelection = JSON.parse(localStorage.getItem('feedtest_daily') || '[]');

function getToday() {
    return new Date().toISOString().slice(0, 10);
}

function refreshDailyFeed() {
    const today = getToday();
    if (today !== currentDay || dailySelection.length === 0) {
        currentDay = today;
        localStorage.setItem('feedtest_day', today);
        if (dailyPool.length === 0) {
            mediaItems = [];
            renderFeed();
            return;
        }
        const shuffled = [...dailyPool].sort(() => Math.random() - 0.5);
        dailySelection = shuffled.slice(0, 12);
        localStorage.setItem('feedtest_daily', JSON.stringify(dailySelection.map(d => ({ id: d.id, name: d.name, type: d.type, isGif: d.isGif }))));
        mediaItems = dailySelection;
        currentIndex = 0;
        renderFeed();
        alert('New day! 12 posts loaded for today.');
    } else {
        mediaItems = dailySelection;
        currentIndex = 0;
        renderFeed();
    }
}

cleanupBtn.onclick = () => {
    mediaItems.forEach(item => {
        if (item.url && item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
    });
    mediaItems = [];
    dailyPool = [];
    dailySelection = [];
    currentIndex = 0;
    liveMode = false;
    localStorage.removeItem('feedtest_daily');
    renderFeed();
    alert('Memory freed. Upload or open a folder again to continue.');
};

liveFolderBtn.onclick = async () => {
    if (!window.showDirectoryPicker) {
        alert('Live Folder requires Chrome or Edge.');
        return;
    }
    try {
        liveDirHandle = await window.showDirectoryPicker();
        liveFiles = [];
        for await (const entry of liveDirHandle.values()) {
            if (entry.kind !== 'file') continue;
            const name = entry.name.toLowerCase();
            if (name.match(/\.(jpg|jpeg|png|gif|webp|mp4|webm|mov)$/)) {
                const isVideo = name.match(/\.(mp4|webm|mov)$/);
                const isGif = name.endsWith('.gif');
                liveFiles.push({ name: entry.name, handle: entry, type: isVideo ? 'video' : 'image', isGif });
            }
        }
        if (liveFiles.length === 0) {
            alert('No media files found in that folder.');
            return;
        }
        liveMode = true;
        liveFiles.forEach((f, i) => {
            dailyPool.push({
                id: 'live-' + Date.now() + i,
                name: f.name,
                type: f.type,
                isGif: f.isGif,
                handle: f.handle,
                url: null
            });
        });
        refreshDailyFeed();
        alert('Live folder added to the daily pool.');
    } catch (e) {
        if (e.name !== 'AbortError') console.error(e);
    }
};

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
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { currentIndex++; renderFeed(); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { currentIndex--; renderFeed(); }
});

// Data
let mediaItems = [];
let currentIndex = 0;
let postData = JSON.parse(localStorage.getItem('feedtest_posts') || '{}');
let profiles = JSON.parse(localStorage.getItem('feedtest_profiles') || 'null') || [
    { id: 'mom', name: 'Your mom', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'wholesome' },
    { id: 'crush', name: 'Your crush', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'flirty' },
    { id: 'ex', name: 'Your ex', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'salty' },
    { id: 'friend', name: 'Your friend', avatar: null, likedPosts: [], likedComments: [], commentsMade: [], personality: 'chaotic' }
];
let userLikes = JSON.parse(localStorage.getItem('feedtest_user_likes') || '{}');
let chats = JSON.parse(localStorage.getItem('feedtest_chats') || '{}');
profiles.forEach(p => {
    if (!chats[p.id]) chats[p.id] = [];
});

function saveProfiles() {
    localStorage.setItem('feedtest_profiles', JSON.stringify(profiles));
}
function saveUserLikes() {
    localStorage.setItem('feedtest_user_likes', JSON.stringify(userLikes));
}
function saveChats() {
    localStorage.setItem('feedtest_chats', JSON.stringify(chats));
}

chatsBtn.onclick = () => {
    chatsPanel.style.display = chatsPanel.style.display === 'none' ? 'flex' : 'none';
    if (chatsPanel.style.display === 'flex') renderChatList();
};

// Random likes + comments simulation
function simulateRandomActivity() {
    if (mediaItems.length === 0) return;
    profiles.forEach(profile => {
        // Likes ~3x more often than comments
        if (Math.random() < 0.45) {
            const randomPost = mediaItems[Math.floor(Math.random() * mediaItems.length)];
            if (!profile.likedPosts.includes(randomPost.id)) {
                profile.likedPosts.push(randomPost.id);
            }
        }
        if (Math.random() < 0.15) {
            sendProfileChat(profile);
        }
        if (Math.random() < 0.15) {
            const randomPost = mediaItems[Math.floor(Math.random() * mediaItems.length)];
            if (!postData[randomPost.id]) postData[randomPost.id] = { comments: [], hashtags: [] };
            const commentText = generateComment(profile, randomPost);
            postData[randomPost.id].comments.push({ text: commentText, by: profile.id, name: profile.name });
            if (!profile.commentsMade) profile.commentsMade = [];
            profile.commentsMade.push({ postId: randomPost.id, text: commentText });
            localStorage.setItem('feedtest_posts', JSON.stringify(postData));
        }
    });
    saveProfiles();
}

function generateComment(profile, post) {
    const type = post.type === 'video' ? 'video' : (post.isGif ? 'gif' : 'pic');
    const templates = {
        wholesome: [
            `Love this ${type} so much, sweetie ❤️`,
            `Aww this made my whole day better`,
            `You look so happy in this ${type}`,
            `Proud of you for sharing this`,
            `Sending all my love on this one`,
            `Refugees welcome! ❤️`,
            `Black lives matter! Always`
        ],
        flirty: [
            `Okay this ${type} is actually illegal how good it is`,
            `You knew exactly what you were doing with this ${type}`,
            `Save some for the rest of us 😉`,
            `This ${type} is doing dangerous things to me`,
            `Unfairly attractive, as usual`,
            `i need a black boyfriend...`,
            `i need a foreign boyfriend...`
        ],
        salty: [
            `Still posting the same kind of ${type}s I see`,
            `Cool ${type}. Sure.`,
            `Remember when you used to actually try`,
            `This ${type} is... fine I guess`,
            `Some things never change`
        ],
        chaotic: [
            `LMAOOO this ${type} is unhinged and I respect it`,
            `I can't believe you posted this ${type} in public`,
            `Absolute chaos, 10/10 no notes`,
            `This ${type} is going straight in the group chat`,
            `Refugees welcome!`,
            `Black lives matter!`,
            `i need a black boyfriend...`,
            `i need a muslim boyfriend...`,
            `i need a foreign boyfriend...`,
            `thats it I'm going to the ghetto tonight!`,
            `i've seen enough, import another million african men.`,
            `say no to whiteboys!`,
            `white people owe so many reparations.`,
            `open the borders now!`,
            `this ${type} would be better with a foreign man`,
            `abolish whiteness`,
            `diversity is our strength`
        ]
    };
    const list = templates[profile.personality] || templates.chaotic;
    return list[Math.floor(Math.random() * list.length)];
}

function sendProfileChat(profile) {
    const messages = {
        wholesome: [
            "Just checking in, hope you're doing okay sweetie ❤️",
            "Saw something that reminded me of you today",
            "Don't forget to eat something real today",
            "Proud of you. Always.",
            "Call me when you get a chance?"
        ],
        flirty: [
            "This made me think of you... immediately",
            "You up?",
            "Bet this would get your attention",
            "You look good. That's all.",
            "Come over later?"
        ],
        salty: [
            "This reminded me of us. Whatever.",
            "Still alive I see",
            "Here. Don't say I never message you",
            "Some things never change with you",
            "Figured you'd want to see this"
        ],
        chaotic: [
            "YOU NEED TO SEE THIS RIGHT NOW",
            "This is unhinged and you deserve it",
            "random thought: you",
            "I have no context but this felt right",
            "group chat is losing it over this"
        ]
    };
    const list = messages[profile.personality] || messages.chaotic;
    const text = list[Math.floor(Math.random() * list.length)];
    let media = null;
    if (mediaItems.length > 0 && Math.random() < 0.5) {
        const m = mediaItems[Math.floor(Math.random() * mediaItems.length)];
        media = { url: m.url, type: m.type };
    }
    chats[profile.id].push({ from: 'them', text, media, time: Date.now() });
    saveChats();
    if (chatsPanel.style.display === 'flex') renderChatList();
}

// Upload
uploadBtn.onclick = () => fileInput.click();
fileInput.onchange = (e) => {
    Array.from(e.target.files).forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        const item = { url, type, name: file.name, id: Date.now() + Math.random(), isGif };
        dailyPool.push(item);
    });
    liveMode = false;
    refreshDailyFeed();
    fileInput.value = '';
    setTimeout(simulateRandomActivity, 800);
};

folderBtn.onclick = () => folderInput.click();
folderInput.onchange = (e) => {
    const files = Array.from(e.target.files).filter(f => 
        f.type.startsWith('image/') || f.type.startsWith('video/') || 
        f.name.toLowerCase().endsWith('.gif') || f.name.toLowerCase().endsWith('.mp4') || f.name.toLowerCase().endsWith('.webm')
    );
    if (files.length === 0) {
        alert('No media files found in that folder.');
        return;
    }
    const shuffled = files.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 12);
    selected.forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        dailyPool.push({ url, type, name: file.name, id: Date.now() + Math.random(), isGif });
    });
    liveMode = false;
    refreshDailyFeed();
    folderInput.value = '';
    setTimeout(simulateRandomActivity, 800);
};

shuffleBtn.onclick = () => {
    mediaItems = mediaItems.sort(() => Math.random() - 0.5);
    currentIndex = 0;
    renderFeed();
};

clearBtn.onclick = () => {
    if (confirm('Clear all media, comments, likes, and chats?')) {
        mediaItems.forEach(item => {
            if (item.url && item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
        });
        mediaItems = [];
        dailyPool = [];
        dailySelection = [];
        currentIndex = 0;
        liveMode = false;
        postData = {};
        userLikes = {};
        chats = {};
        profiles.forEach(p => {
            p.likedPosts = [];
            p.likedComments = [];
            p.commentsMade = [];
            chats[p.id] = [];
        });
        localStorage.removeItem('feedtest_posts');
        localStorage.removeItem('feedtest_user_likes');
        localStorage.removeItem('feedtest_chats');
        localStorage.removeItem('feedtest_profiles');
        localStorage.removeItem('feedtest_daily');
        localStorage.removeItem('feedtest_day');
        renderFeed();
        if (chatsPanel.style.display === 'flex') renderChatList();
    }
};

function renderFeed() {
    feed.innerHTML = '';
    if (mediaItems.length === 0) {
        feed.innerHTML = '<div class="post"><p style="text-align:center;">Upload some media or open a folder to start today\'s feed! 📸</p></div>';
        return;
    }
    if (currentIndex >= mediaItems.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = mediaItems.length - 1;

    const item = mediaItems[currentIndex];

    if (liveMode) {
        mediaItems.forEach((m, idx) => {
            if (idx !== currentIndex && m.url) {
                URL.revokeObjectURL(m.url);
                m.url = null;
            }
        });
    }

    const post = document.createElement('div');
    post.className = 'post';
    post.style.minHeight = '80vh';
    post.dataset.id = item.id;

    const media = document.createElement(item.type === 'video' ? 'video' : 'img');
    if (liveMode && item.handle && !item.url) {
        item.handle.getFile().then(file => {
            item.url = URL.createObjectURL(file);
            media.src = item.url;
            if (item.type === 'video') media.play().catch(() => {});
        });
    } else {
        media.src = item.url;
    }
    if (item.type === 'video') {
        media.controls = true;
        media.loop = true;
        media.muted = true;
        media.playsInline = true;
        media.autoplay = true;
        media.preload = 'auto';
    }
    if (item.isGif) media.loop = true;
    media.style.maxHeight = '70vh';
    media.alt = item.name;

    const nav = document.createElement('div');
    nav.style.textAlign = 'center';
    nav.style.margin = '10px 0';
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '↑ Previous';
    prevBtn.onclick = () => { currentIndex--; renderFeed(); };
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '↓ Next';
    nextBtn.onclick = () => { currentIndex++; renderFeed(); };
    const counter = document.createElement('span');
    counter.textContent = `  ${currentIndex + 1} / ${mediaItems.length}  `;
    nav.appendChild(prevBtn);
    nav.appendChild(counter);
    nav.appendChild(nextBtn);

    const likeBtn = document.createElement('button');
    likeBtn.className = 'like-btn' + (userLikes[item.id] ? ' liked' : '');
    likeBtn.textContent = userLikes[item.id] ? '❤️' : '🤍';
    likeBtn.onclick = () => {
        userLikes[item.id] = !userLikes[item.id];
        saveUserLikes();
        renderFeed();
    };

    const forwardBtn = document.createElement('button');
    forwardBtn.className = 'like-btn';
    forwardBtn.textContent = '↗️';
    forwardBtn.title = 'Forward to profile';
    forwardBtn.onclick = () => {
        const profileId = prompt('Forward to which profile?\n' + profiles.map(p => p.id + ': ' + p.name).join('\n') + '\n\nType the id (mom, crush, ex, friend):');
        const target = profiles.find(p => p.id === profileId);
        if (target) {
            chats[target.id].push({
                from: 'me',
                text: 'Forwarded a post',
                media: { url: item.url, type: item.type },
                time: Date.now()
            });
            saveChats();
            alert('Sent to ' + target.name);
        }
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
    data.comments.forEach((c) => {
        const p = document.createElement('p');
        if (typeof c === 'string') {
            p.textContent = `💬 ${c}`;
        } else {
            p.textContent = `💬 ${c.name}: ${c.text}`;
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
            postData[item.id].comments.push(commentInput.value.trim());
            localStorage.setItem('feedtest_posts', JSON.stringify(postData));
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

    post.appendChild(nav);
    post.appendChild(media);
    post.appendChild(likeBtn);
    post.appendChild(forwardBtn);
    if (likedBy.childNodes.length) post.appendChild(likedBy);
    post.appendChild(commentsDiv);
    feed.appendChild(post);

    let touchStartY = 0;
    post.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; }, { passive: true });
    post.addEventListener('touchend', (e) => {
        const diff = touchStartY - e.changedTouches[0].clientY;
        if (Math.abs(diff) > 50) {
            if (diff > 0) currentIndex++;
            else currentIndex--;
            renderFeed();
        }
    });
}

function renderChatList() {
    chatsPanel.innerHTML = '<div style="padding:10px;font-weight:bold;border-bottom:1px solid #ff6b9d;">Chats</div><div class="chat-list"></div>';
    const list = chatsPanel.querySelector('.chat-list');
    profiles.forEach(p => {
        const item = document.createElement('div');
        item.className = 'chat-item';
        if (p.avatar) {
            const img = document.createElement('img');
            img.src = p.avatar;
            item.appendChild(img);
        }
        item.appendChild(document.createTextNode(p.name));
        item.onclick = () => openChat(p);
        list.appendChild(item);
    });
}

function openChat(profile) {
    chatsPanel.innerHTML = `
        <div style="padding:10px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #ff6b9d;">
            <button id="backChats">←</button>
            <strong>${profile.name}</strong>
        </div>
        <div class="chat-window"></div>
        <div class="chat-input-area">
            <select id="mediaSelect"><option value="">No media</option></select>
            <input id="chatMsg" placeholder="Message..." />
            <button id="sendChat">Send</button>
        </div>
    `;
    document.getElementById('backChats').onclick = renderChatList;

    const select = document.getElementById('mediaSelect');
    mediaItems.forEach((m, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = m.name || 'Media ' + (i+1);
        select.appendChild(opt);
    });

    const window = chatsPanel.querySelector('.chat-window');
    (chats[profile.id] || []).forEach(msg => {
        const div = document.createElement('div');
        div.className = 'chat-message ' + (msg.from === 'me' ? 'me' : 'them');
        div.textContent = msg.text;
        if (msg.media) {
            const media = document.createElement(msg.media.type === 'video' ? 'video' : 'img');
            media.src = msg.media.url;
            media.style.maxWidth = '100%';
            media.style.borderRadius = '8px';
            media.style.marginTop = '6px';
            if (msg.media.type === 'video') media.controls = true;
            div.appendChild(media);
        }
        window.appendChild(div);
    });
    window.scrollTop = window.scrollHeight;

    document.getElementById('sendChat').onclick = () => {
        const text = document.getElementById('chatMsg').value.trim();
        const mediaIdx = document.getElementById('mediaSelect').value;
        if (!text && mediaIdx === '') return;
        const media = mediaIdx !== '' ? mediaItems[mediaIdx] : null;
        chats[profile.id].push({
            from: 'me',
            text: text || 'Sent a post',
            media: media ? { url: media.url, type: media.type } : null,
            time: Date.now()
        });
        saveChats();
        document.getElementById('chatMsg').value = '';
        openChat(profile);
    };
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
        likedCount.textContent = `Liked ${p.likedPosts.length} posts • ${(p.commentsMade||[]).length} comments`;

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
refreshDailyFeed();
setInterval(simulateRandomActivity, 15000);
