// FeedTest v1 - Social Media Feed Simulator
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const clearBtn = document.getElementById('clearBtn');
const feed = document.getElementById('feed');
const scrollTopBtn = document.getElementById('scrollTopBtn');

// Show/hide scroll-to-top button
feed.addEventListener('scroll', () => {
    if (feed.scrollTop > 300) {
        scrollTopBtn.classList.add('visible');
    } else {
        scrollTopBtn.classList.remove('visible');
    }
});

scrollTopBtn.onclick = () => {
    feed.scrollTo({ top: 0, behavior: 'smooth' });
};

// Keyboard scrolling
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        feed.scrollBy({ top: 300, behavior: 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        feed.scrollBy({ top: -300, behavior: 'smooth' });
    } else if (e.key === 'Home') {
        feed.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (e.key === 'End') {
        feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
    }
});

let mediaItems = [];
let postData = JSON.parse(localStorage.getItem('feedtest_posts') || '{}');

uploadBtn.onclick = () => fileInput.click();

fileInput.onchange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video') || file.name.toLowerCase().endsWith('.mp4') || file.name.toLowerCase().endsWith('.webm');
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        const type = isVideo ? 'video' : 'image';
        mediaItems.push({ url, type, name: file.name, id: Date.now() + Math.random(), isGif });
    });
    renderFeed();
    fileInput.value = '';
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
            media.muted = true;      // required for autoplay in most browsers
            media.playsInline = true;
        }
        // GIFs loop by default as images; this ensures the attribute is set where supported
        if (item.isGif) {
            media.loop = true;
        }
        media.alt = item.name;

        const commentsDiv = document.createElement('div');
        commentsDiv.className = 'comments';

        const commentList = document.createElement('div');
        commentList.className = 'comment-list';
        const data = postData[item.id] || { comments: [], hashtags: [] };
        data.comments.forEach(c => {
            const p = document.createElement('p');
            p.textContent = `💬 ${c}`;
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

        post.appendChild(media);
        post.appendChild(commentsDiv);
        feed.appendChild(post);
    });
}

// Initial render
renderFeed();
