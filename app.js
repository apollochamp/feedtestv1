// FeedTest v1 - Social Media Feed Simulator
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const uploadEdgyBtn = document.getElementById('uploadEdgyBtn');
const uploadExtremeBtn = document.getElementById('uploadExtremeBtn');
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
const folderSafeBtn = document.getElementById('folderSafeBtn');
const folderEdgyBtn = document.getElementById('folderEdgyBtn');
const folderExtremeBtn = document.getElementById('folderExtremeBtn');
const liveFolderBtn = document.getElementById('liveFolderBtn');
const cleanupBtn = document.getElementById('cleanupBtn');
const nextDayBtn = document.getElementById('nextDayBtn');

let liveDirHandle = null;
let liveFiles = [];
let liveMode = false;
let dailyPool = [];
let currentDay = localStorage.getItem('feedtest_day') || '';
let dailySelection = JSON.parse(localStorage.getItem('feedtest_daily') || '[]');
let feedCorruption = parseInt(localStorage.getItem('feedtest_feed_corruption') || '0');
let feedStarted = localStorage.getItem('feedtest_started') === 'true';

function getToday() {
    return new Date().toISOString().slice(0, 10);
}

function updateCorruptionDisplay() {
    let meter = document.getElementById('corruptionMeter');
    if (!meter) {
        meter = document.createElement('div');
        meter.id = 'corruptionMeter';
        meter.style.cssText = 'text-align:center;padding:6px;background:rgba(0,0,0,0.6);font-size:0.9em;';
        feed.parentNode.insertBefore(meter, feed);
    }
    meter.textContent = `Feed Corruption: ${feedCorruption}/100`;
}
updateCorruptionDisplay();

function buildDailySelection() {
    const safe = dailyPool.filter(d => (d.level || 'safe') === 'safe');
    const edgy = dailyPool.filter(d => d.level === 'edgy');
    const extreme = dailyPool.filter(d => d.level === 'extreme');
    const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, Math.min(n, arr.length));

    let selected = [];
    const fc = feedCorruption;

    if (fc <= 25) {
        selected = [...pick(safe, 12), ...pick(edgy, 1 + Math.floor(Math.random() * 4))];
    } else if (fc <= 50) {
        selected = [...pick(safe, 10), ...pick(edgy, 2 + Math.floor(Math.random() * 5)), ...pick(extreme, 1)];
    } else if (fc <= 75) {
        selected = [...pick(safe, 6), ...pick(edgy, 4 + Math.floor(Math.random() * 5)), ...pick(extreme, 1 + Math.floor(Math.random() * 3))];
    } else {
        selected = [...pick(safe, 1 + Math.floor(Math.random() * 2)), ...pick(edgy, 6), ...pick(extreme, 6)];
    }
    return selected.sort(() => Math.random() - 0.5).slice(0, 12);
}

function applyFeedCorruptionToProfiles() {
    const edgyCount = mediaItems.filter(m => m.level === 'edgy').length;
    const extremeCount = mediaItems.filter(m => m.level === 'extreme').length;
    const gain = edgyCount * 1 + extremeCount * 2;
    if (gain > 0) {
        profiles.forEach(p => {
            p.corruption = Math.min(100, (p.corruption || 0) + gain);
        });
        saveProfiles();
    }
}

function refreshDailyFeed() {
    if (!feedStarted) {
        mediaItems = [];
        renderFeed();
        return;
    }
    const today = getToday();
    if (today !== currentDay || dailySelection.length === 0) {
        currentDay = today;
        localStorage.setItem('feedtest_day', today);
        if (dailyPool.length === 0) {
            mediaItems = [];
            renderFeed();
            return;
        }
        dailySelection = buildDailySelection();
        localStorage.setItem('feedtest_daily', JSON.stringify(dailySelection.map(d => ({ id: d.id, name: d.name, type: d.type, isGif: d.isGif, level: d.level }))));
        mediaItems = dailySelection;
        currentIndex = 0;
        applyFeedCorruptionToProfiles();
        renderFeed();
        alert('New day! 12 posts loaded based on feed corruption.');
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
                liveFiles.push({ name: entry.name, handle: entry, type: isVideo ? 'video' : 'image', isGif, level: 'safe' });
            }
        }
        if (liveFiles.length === 0) {
            alert('No media files found in that folder.');
            return;
        }
        liveMode = true;
        const folderName = liveDirHandle.name.toLowerCase().replace(/\s+/g, '');
        const autoTags = [];
        if (folderName.includes('motherly')) autoTags.push('motherly');
        if (folderName.includes('genz')) autoTags.push('genz');
        if (folderName.includes('prowhite')) autoTags.push('prowhite');
        if (folderName.includes('antiwhite')) autoTags.push('antiwhite');
        if (folderName.includes('meme')) autoTags.push('meme');

        liveFiles.forEach((f, i) => {
            const item = {
                id: 'live-' + Date.now() + i,
                name: f.name,
                type: f.type,
                isGif: f.isGif,
                handle: f.handle,
                url: null,
                level: 'safe'
            };
            dailyPool.push(item);
            if (autoTags.length) {
                if (!postData[item.id]) postData[item.id] = { comments: [], hashtags: [] };
                autoTags.forEach(t => {
                    if (!postData[item.id].hashtags.includes(t)) postData[item.id].hashtags.push(t);
                });
            }
        });
        localStorage.setItem('feedtest_posts', JSON.stringify(postData));
        if (feedStarted) refreshDailyFeed();
        alert('Live folder added (auto-tagged if name matches).');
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
    { id: 'mom', name: 'Your mom', avatar: null, likeCount: 0, likedPostIds: [], pinnedPosts: [], corruption: 0, likedComments: [], commentsMade: [], personality: 'wholesome' },
    { id: 'crush', name: 'Your crush', avatar: null, likeCount: 0, likedPostIds: [], pinnedPosts: [], corruption: 20, likedComments: [], commentsMade: [], personality: 'flirty' },
    { id: 'ex', name: 'Your ex', avatar: null, likeCount: 0, likedPostIds: [], pinnedPosts: [], corruption: 60, likedComments: [], commentsMade: [], personality: 'salty' },
    { id: 'friend', name: 'Your friend', avatar: null, likeCount: 0, likedPostIds: [], pinnedPosts: [], corruption: 40, likedComments: [], commentsMade: [], personality: 'chaotic' }
];
let userLikes = JSON.parse(localStorage.getItem('feedtest_user_likes') || '{}');
let chats = JSON.parse(localStorage.getItem('feedtest_chats') || '{}');
profiles.forEach(p => {
    if (!chats[p.id]) chats[p.id] = [];
    if (p.likeCount === undefined) p.likeCount = 0;
    if (!p.likedPostIds) p.likedPostIds = [];
    if (!p.pinnedPosts) p.pinnedPosts = [];
    if (p.corruption === undefined) p.corruption = 0;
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

function getLevelChance(profile, level) {
    const c = profile.corruption || 0;
    if (level === 'safe') return Math.max(0.1, 1 - c / 120);
    if (level === 'edgy') return 0.3 + (c / 200);
    if (level === 'extreme') return Math.min(0.9, c / 80);
    return 0.5;
}

function getHashtagBonus(profile, post) {
    const tags = (postData[post.id]?.hashtags || []).map(t => t.toLowerCase());
    let bonus = 0;
    if (tags.includes('motherly') && profile.id === 'mom') bonus += 0.4;
    if (tags.includes('genz') && ['crush', 'ex', 'friend'].includes(profile.id)) bonus += 0.35;
    if (tags.includes('prowhite') && ['mom', 'crush'].includes(profile.id) && profile.corruption < 50) bonus += 0.4;
    if (tags.includes('antiwhite') && profile.id === 'ex') bonus += 0.45;
    if (tags.includes('meme') && ['friend', 'mom'].includes(profile.id)) bonus += 0.35;
    return bonus;
}

function simulateRandomActivity() {
    if (mediaItems.length === 0) return;
    profiles.forEach(profile => {
        const post = mediaItems[Math.floor(Math.random() * mediaItems.length)];
        const level = post.level || 'safe';
        const chance = getLevelChance(profile, level) + getHashtagBonus(profile, post);

        if (Math.random() < chance * 0.6) {
            profile.likeCount = (profile.likeCount || 0) + 1;
            if (!profile.likedPostIds) profile.likedPostIds = [];
            if (!profile.likedPostIds.includes(post.id)) profile.likedPostIds.push(post.id);
        }
        if (!profile.pinnedPosts) profile.pinnedPosts = [];
        if (Math.random() < chance * 0.4) {
            if (!profile.pinnedPosts.some(p => p.id === post.id)) {
                profile.pinnedPosts.push({ 
                    id: post.id, 
                    name: post.name, 
                    type: post.type, 
                    level: post.level || 'safe',
                    url: post.url || null
                });
            }
        }
        if (Math.random() < chance * 0.25) {
            if (!postData[post.id]) postData[post.id] = { comments: [], hashtags: [] };
            const commentText = generateComment(profile, post);
            postData[post.id].comments.push({ text: commentText, by: profile.id, name: profile.name });
            if (!profile.commentsMade) profile.commentsMade = [];
            profile.commentsMade.push({ postId: post.id, text: commentText });
            localStorage.setItem('feedtest_posts', JSON.stringify(postData));
        }
        if (Math.random() < 0.1) sendProfileChat(profile);
    });
    saveProfiles();
}

function generateComment(profile, post) {
    const type = post.type === 'video' ? 'video' : (post.isGif ? 'gif' : 'pic');
    const c = profile.corruption || 0;
    let templates;
    if (c < 30) {
        templates = {
            wholesome: [`Love this ${type} so much, sweetie ❤️`, `Aww this made my day`],
            flirty: [`You look good in this ${type}`, `Cute ${type}`],
            salty: [`This ${type} is fine I guess`],
            chaotic: [`This ${type} is chill`]
        };
    } else if (c < 70) {
        templates = {
            wholesome: [`This ${type} is getting spicy...`],
            flirty: [`This ${type} is doing things to me`, `i need a foreign boyfriend...`],
            salty: [`Still posting these ${type}s`],
            chaotic: [`This ${type} is unhinged`, `Refugees welcome!`]
        };
    } else {
        templates = {
            wholesome: [`I can't look away from this ${type}`],
            flirty: [`i need a black boyfriend...`, `thats it I'm going to the ghetto tonight!`],
            salty: [`i've seen enough, import another million african men.`, `say no to whiteboys!`],
            chaotic: [`open the borders now!`, `white people owe so many reparations.`, `abolish whiteness`, `diversity is our strength`]
        };
    }
    const list = templates[profile.personality] || templates.chaotic;
    return list[Math.floor(Math.random() * list.length)];
}

function sendProfileChat(profile) {
    const messages = {
        wholesome: ["Just checking in ❤️", "Hope you're okay"],
        flirty: ["You up?", "This made me think of you"],
        salty: ["Still alive I see", "Whatever"],
        chaotic: ["YOU NEED TO SEE THIS", "random thought: you"]
    };
    const list = messages[profile.personality] || messages.chaotic;
    const text = list[Math.floor(Math.random() * list.length)];
    chats[profile.id].push({ from: 'them', text, media: null, time: Date.now() });
    saveChats();
    if (chatsPanel.style.display === 'flex') renderChatList();
}

uploadBtn.onclick = () => { fileInput.dataset.level = 'safe'; fileInput.click(); };
uploadEdgyBtn.onclick = () => { fileInput.dataset.level = 'edgy'; fileInput.click(); };
uploadExtremeBtn.onclick = () => { fileInput.dataset.level = 'extreme'; fileInput.click(); };
fileInput.onchange = (e) => {
    const level = fileInput.dataset.level || 'safe';
    Array.from(e.target.files).forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        dailyPool.push({ url, type, name: file.name, id: Date.now() + Math.random(), isGif, level });
    });
    liveMode = false;
    if (feedStarted) refreshDailyFeed();
    fileInput.value = '';
    setTimeout(simulateRandomActivity, 800);
};

folderSafeBtn.onclick = () => { folderInput.dataset.level = 'safe'; folderInput.click(); };
folderEdgyBtn.onclick = () => { folderInput.dataset.level = 'edgy'; folderInput.click(); };
folderExtremeBtn.onclick = () => { folderInput.dataset.level = 'extreme'; folderInput.click(); };
folderBtn.onclick = () => { folderInput.dataset.level = 'safe'; folderInput.click(); };
folderInput.onchange = (e) => {
    const level = folderInput.dataset.level || 'safe';
    const files = Array.from(e.target.files).filter(f => 
        f.type.startsWith('image/') || f.type.startsWith('video/') || 
        f.name.toLowerCase().endsWith('.gif') || f.name.toLowerCase().endsWith('.mp4') || f.name.toLowerCase().endsWith('.webm')
    );
    if (files.length === 0) {
        alert('No media files found in that folder.');
        return;
    }
    const folderName = (files[0].webkitRelativePath || '').split('/')[0].toLowerCase().replace(/\s+/g, '');
    const autoTags = [];
    if (folderName.includes('motherly')) autoTags.push('motherly');
    if (folderName.includes('genz')) autoTags.push('genz');
    if (folderName.includes('prowhite')) autoTags.push('prowhite');
    if (folderName.includes('antiwhite')) autoTags.push('antiwhite');
    if (folderName.includes('meme')) autoTags.push('meme');

    const shuffled = files.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 12);
    selected.forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        const item = { url, type, name: file.name, id: Date.now() + Math.random(), isGif, level };
        dailyPool.push(item);
        if (autoTags.length) {
            if (!postData[item.id]) postData[item.id] = { comments: [], hashtags: [] };
            autoTags.forEach(t => {
                if (!postData[item.id].hashtags.includes(t)) postData[item.id].hashtags.push(t);
            });
        }
    });
    localStorage.setItem('feedtest_posts', JSON.stringify(postData));
    liveMode = false;
    if (feedStarted) refreshDailyFeed();
    folderInput.value = '';
    setTimeout(simulateRandomActivity, 800);
};

nextDayBtn.onclick = () => {
    feedStarted = true;
    localStorage.setItem('feedtest_started', 'true');
    currentDay = '';
    localStorage.removeItem('feedtest_day');
    dailySelection = [];
    localStorage.removeItem('feedtest_daily');
    refreshDailyFeed();
};

shuffleBtn.onclick = () => {
    mediaItems = mediaItems.sort(() => Math.random() - 0.5);
    currentIndex = 0;
    renderFeed();
};

clearBtn.onclick = () => {
    if (confirm('Clear all media, comments, likes, chats, and corruption?')) {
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
        feedCorruption = 0;
        feedStarted = false;
        localStorage.setItem('feedtest_feed_corruption', '0');
        localStorage.removeItem('feedtest_started');
        updateCorruptionDisplay();
        profiles.forEach(p => {
            p.likeCount = 0;
            p.likedPostIds = [];
            p.pinnedPosts = [];
            p.corruption = p.id === 'mom' ? 0 : p.id === 'crush' ? 20 : p.id === 'friend' ? 40 : 60;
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
    updateCorruptionDisplay();
    if (mediaItems.length === 0) {
        feed.innerHTML = '<div class="post"><p style="text-align:center;">Upload your media first, then click Next Day to start the feed! 📸</p></div>';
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

    const levelBadge = document.createElement('div');
    levelBadge.style.cssText = 'font-size:0.75em;opacity:0.8;margin-bottom:4px;';
    levelBadge.textContent = `Level: ${(item.level || 'safe').toUpperCase()}`;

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

    const likedBy = document.createElement('div');
    likedBy.className = 'liked-by';
    const likers = profiles.filter(p => p.likedPostIds && p.likedPostIds.includes(item.id));
    if (likers.length > 0) {
        likers.forEach(p => {
            const span = document.createElement('span');
            span.style.marginRight = '8px';
            if (p.avatar) {
                const img = document.createElement('img');
                img.src = p.avatar;
                img.style.width = '16px';
                img.style.height = '16px';
                img.style.borderRadius = '50%';
                img.style.verticalAlign = 'middle';
                img.style.marginRight = '3px';
                span.appendChild(img);
            }
            span.appendChild(document.createTextNode(p.name));
            likedBy.appendChild(span);
        });
        likedBy.insertBefore(document.createTextNode('Liked by '), likedBy.firstChild);
    }

    const likeBtn = document.createElement('button');
    likeBtn.className = 'like-btn' + (userLikes[item.id] ? ' liked' : '');
    likeBtn.textContent = userLikes[item.id] ? '❤️' : '🤍';
    likeBtn.onclick = () => {
        userLikes[item.id] = !userLikes[item.id];
        saveUserLikes();
        if (item.level === 'extreme') {
            feedCorruption = Math.min(100, feedCorruption + 1);
        } else if (item.level === 'edgy') {
            feedCorruption = Math.min(100, feedCorruption + 0.5);
        }
        localStorage.setItem('feedtest_feed_corruption', feedCorruption);
        updateCorruptionDisplay();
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
    hashtagInput.placeholder = 'Add hashtag or pick below';
    const tagBtn = document.createElement('button');
    tagBtn.textContent = 'Tag';
    const presetTags = ['motherly', 'genz', 'prowhite', 'antiwhite', 'meme'];
    const tagOptions = document.createElement('div');
    tagOptions.style.fontSize = '0.8em';
    tagOptions.style.margin = '4px 0';
    presetTags.forEach(tag => {
        const btn = document.createElement('button');
        btn.textContent = '#' + tag;
        btn.style.margin = '2px';
        btn.style.fontSize = '0.75em';
        btn.onclick = () => {
            if (!postData[item.id]) postData[item.id] = { comments: [], hashtags: [] };
            if (!postData[item.id].hashtags.includes(tag)) {
                postData[item.id].hashtags.push(tag);
                localStorage.setItem('feedtest_posts', JSON.stringify(postData));
                renderFeed();
            }
        };
        tagOptions.appendChild(btn);
    });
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
    commentsDiv.appendChild(tagOptions);
    commentsDiv.appendChild(hashtagInput);
    commentsDiv.appendChild(tagBtn);

    post.appendChild(nav);
    post.appendChild(levelBadge);
    post.appendChild(media);
    post.appendChild(likedBy);
    post.appendChild(likeBtn);
    post.appendChild(forwardBtn);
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
        item.appendChild(document.createTextNode(p.name + ` (${p.corruption}/100)`));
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
        likedCount.textContent = `Corruption: ${p.corruption}/100 • Liked ${p.likeCount || 0} • ${(p.commentsMade||[]).length} comments • ${(p.pinnedPosts||[]).length} pins`;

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
        <p style="text-align:center;">Corruption: ${profile.corruption}/100</p>
        <button id="backToProfiles" style="margin-bottom:15px;">← Back to Profiles</button>`;
    document.getElementById('backToProfiles').onclick = renderProfiles;

    const likedSection = document.createElement('div');
    likedSection.innerHTML = '<h3>Pinned Posts</h3>';
    const pins = profile.pinnedPosts || [];
    if (pins.length === 0) {
        likedSection.innerHTML += '<p>No pins yet.</p>';
    } else {
        pins.forEach(pin => {
            const mini = document.createElement('div');
            mini.className = 'post';
            mini.style.maxWidth = '300px';
            mini.style.marginBottom = '12px';
            const media = document.createElement(pin.type === 'video' ? 'video' : 'img');
            const found = mediaItems.find(m => m.id === pin.id) || dailyPool.find(m => m.id === pin.id);
            if (found && found.url) media.src = found.url;
            else if (pin.url) media.src = pin.url;
            else {
                media.alt = pin.name || 'Pinned';
                media.style.background = '#444';
                media.style.minHeight = '100px';
                media.style.display = 'block';
            }
            media.style.maxHeight = '200px';
            mini.appendChild(media);
            const label = document.createElement('p');
            label.textContent = `${pin.name || 'Pinned post'} (${pin.level || 'safe'})`;
            mini.appendChild(label);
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
if (feedStarted) refreshDailyFeed();
else renderFeed();
setInterval(simulateRandomActivity, 15000);
