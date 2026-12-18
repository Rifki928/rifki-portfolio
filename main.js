const SUPABASE_URL = 'https://cbovyvmjidvxqyjgoplk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_92XuWUPOZZb0zC6oykoFyA_BDkiq0bq';

const supabaseClient =
    window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
        : null;

const themeIcon = document.getElementById('theme-icon');
const themeBtn = themeIcon ? themeIcon.closest('button') || themeIcon : null;
const contactForm = document.getElementById('contact-form');
const alertBox =
    document.getElementById('contact-alert') || document.getElementById('alert-box');
const submitBtn = document.getElementById('submit-btn');
const messageList = document.getElementById('message-list');

let alertTimeoutId = null;

function showAlert(message, type) {
    if (!alertBox) return;

    if (alertTimeoutId) {
        clearTimeout(alertTimeoutId);
    }

    alertBox.style.display = 'block';
    alertBox.textContent = message;
    alertBox.classList.remove('alert-success', 'alert-error');
    if (type) {
        alertBox.classList.add(type === 'success' ? 'alert-success' : 'alert-error');
    }

    const duration = type === 'success' ? 3500 : 5000;
    alertTimeoutId = setTimeout(() => {
        alertBox.style.display = 'none';
        alertBox.classList.remove('alert-success', 'alert-error');
    }, duration);
}

function syncThemeIcon(isDark) {
    if (!themeIcon) return;
    themeIcon.classList.toggle('fa-sun', isDark);
    themeIcon.classList.toggle('fa-moon', !isDark);
}

function applyTheme(isDark, save = true) {
    document.body.classList.toggle('dark-mode', isDark);
    syncThemeIcon(isDark);
    if (save) {
        try {
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        } catch (_) {}
    }
}

function initTheme() {
    let saved = null;
    try {
        saved = localStorage.getItem('theme');
    } catch (_) {}
    applyTheme(saved === 'dark', false);
}

async function loadMessages() {
    if (!messageList) return;

    if (!supabaseClient) {
        messageList.innerHTML = '<p class="loading-text">Failed to load messages.</p>';
        return;
    }

    try {
        const ordered = await supabaseClient
            .from('messages')
            .select('*')
            .order('created_at', { ascending: false });

        const { data, error } = ordered.error
            ? await supabaseClient.from('messages').select('*')
            : ordered;

        if (error) {
            console.error('Supabase load error:', error);
            messageList.innerHTML = '<p class="loading-text">Failed to load messages.</p>';
            return;
        }

        if (!data || data.length === 0) {
            messageList.innerHTML = '<p class="loading-text">No messages yet.</p>';
            return;
        }

        const rows = ordered.error ? data.slice().reverse() : data;
        messageList.innerHTML = '';

        rows.forEach((item) => {
            const card = document.createElement('div');
            card.className = 'message-item';

            const sender = document.createElement('p');
            sender.className = 'message-sender';
            sender.textContent = `${item.name || 'Anonymous'}:`;

            const body = document.createElement('p');
            body.className = 'message-body';
            body.textContent = item.message || '';

            card.appendChild(sender);
            card.appendChild(body);
            messageList.appendChild(card);
        });
    } catch (err) {
        console.error('Load exception:', err);
        messageList.innerHTML = '<p class="loading-text">Failed to load messages.</p>';
    }
}

if (themeBtn) {
    themeBtn.addEventListener('click', () => {
        const isDark = !document.body.classList.contains('dark-mode');
        applyTheme(isDark, true);
    });
}

if (contactForm) {
    contactForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const phoneInput = document.getElementById('phone');
        const messageInput = document.getElementById('message');

        const name = nameInput ? nameInput.value.trim() : '';
        const email = emailInput ? emailInput.value.trim() : '';
        const phone = phoneInput ? phoneInput.value.trim() : '';
        const message = messageInput ? messageInput.value.trim() : '';

        if (!supabaseClient) {
            showAlert('Failed to send message. Please try again.', 'error');
            return;
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
        }

        const payloadWithPhone = { name, email, message };
        if (phone) {
            payloadWithPhone.phone = phone;
        }

        let { error } = await supabaseClient
            .from('messages')
            .insert([payloadWithPhone]);

        // Fallback jika tabel messages tidak punya kolom phone
        if (error && phone && /phone/i.test(error.message || '')) {
            const fallback = await supabaseClient
                .from('messages')
                .insert([{ name, email, message }]);
            error = fallback.error;
        }

        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
        }

        if (error) {
            console.error('Supabase insert error:', error);
            showAlert('Failed to send message. Please try again.', 'error');
            return;
        }

        showAlert('Message sent successfully!', 'success');
        contactForm.reset();
        await loadMessages();
    });
}

const menuBtn = document.querySelector('.menu-btn');
const navList = document.querySelector('.nav-list');

if (menuBtn && navList) {
    menuBtn.addEventListener('click', () => {
        navList.classList.toggle('open');
        const icon = menuBtn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars');
            icon.classList.toggle('fa-xmark');
        }
    });

    navList.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            navList.classList.remove('open');
            const icon = menuBtn.querySelector('i');
            if (icon) {
                icon.classList.add('fa-bars');
                icon.classList.remove('fa-xmark');
            }
        });
    });
}

initTheme();
loadMessages();