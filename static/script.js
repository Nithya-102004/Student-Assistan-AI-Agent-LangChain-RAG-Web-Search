document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chat-messages');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const attachBtn = document.getElementById('attach-btn');
    const fileUpload = document.getElementById('file-upload');
    const typingIndicator = document.getElementById('typing-indicator');
    const newChatBtn = document.getElementById('new-chat-btn');
    const historyList = document.getElementById('history-list');
    const chatHeaderTitle = document.getElementById('chat-header-title');
    const logoutBtn = document.getElementById('logout-btn');

    let currentChatId = crypto.randomUUID();
    let currentMessages = [];
    let chatTitle = "New Chat";

    // ── Auth token helper ──────────────────────────────────────────────────────
    function getToken() {
        return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token') || '';
    }

    // ─── Greeting message for a fresh session ─────────────────────────────────
    const GREETING = `Hello! I am your Student Assistant AI Agent. I can help you with information from your uploaded documents or search the web for the latest insights. How can I assist you today?`;

    // Load history sidebar on startup
    loadHistory();

    // ── Logout ─────────────────────────────────────────────────────────────────
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/logout', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${getToken()}` }
                });
            } catch { /* ignore */ }
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
            sessionStorage.removeItem('auth_token');
            sessionStorage.removeItem('auth_user');
            window.location.replace('/static/login.html');
        });
    }



    // ─── Attach button ────────────────────────────────────────────────────────
    attachBtn.addEventListener('click', () => fileUpload.click());

    fileUpload.addEventListener('change', async () => {
        if (fileUpload.files.length === 0) return;

        const file = fileUpload.files[0];
        const formData = new FormData();
        formData.append('file', file);

        addMessage(`Uploading ${file.name}...`, 'assistant', false);
        showTyping(true);

        try {
            const response = await fetch('/upload', { method: 'POST', body: formData });
            const data = await response.json();
            showTyping(false);

            if (response.ok) {
                addMessage(data.message, 'assistant');
            } else {
                addMessage(`Error: ${data.detail}`, 'assistant');
            }
        } catch (error) {
            console.error('Upload error:', error);
            showTyping(false);
            addMessage("Failed to upload file. Check server connection.", 'assistant');
        }

        fileUpload.value = '';
    });

    // ─── Auto-resize textarea ─────────────────────────────────────────────────
    userInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = this.scrollHeight + 'px';
    });

    // ─── Send button / Enter key ──────────────────────────────────────────────
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // ─── New Chat button ──────────────────────────────────────────────────────
    newChatBtn.addEventListener('click', () => startNewChat());

    // ═══════════════════════════════════════════════════════════════════════════
    // CORE FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * Starts a brand-new chat session.
     * Saves the current chat first (if it has messages), then resets state & UI.
     */
    async function startNewChat() {
        if (currentMessages.length > 0) {
            await saveCurrentChat();
        }

        // Reset state
        currentChatId = crypto.randomUUID();
        currentMessages = [];
        chatTitle = "New Chat";

        // Reset header title
        if (chatHeaderTitle) chatHeaderTitle.textContent = "Student Assistant AI Agent";

        // Reset chat area to greeting
        renderGreeting();

        // Refresh sidebar
        await loadHistory();

        // Focus input
        userInput.focus();
    }

    /**
     * Sends the user's message to the backend and renders the reply.
     */
    async function sendMessage() {
        const message = userInput.value.trim();
        if (!message) return;

        // First message in this chat → derive title
        if (currentMessages.length === 0) {
            chatTitle = message.substring(0, 35) + (message.length > 35 ? "…" : "");
            if (chatHeaderTitle) chatHeaderTitle.textContent = chatTitle;
        }

        userInput.value = '';
        userInput.style.height = 'auto';

        addMessage(message, 'user');
        showTyping(true);

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: message }),
            });

            const data = await response.json();
            showTyping(false);

            if (data.answer) {
                addMessage(data.answer, 'assistant');
                saveCurrentChat(); // fire-and-forget save
            } else {
                addMessage("I'm sorry, I encountered an error.", 'assistant');
            }
        } catch (error) {
            console.error('Chat error:', error);
            showTyping(false);
            addMessage("Could not connect to the server.", 'assistant');
        }
    }

    /**
     * Creates and appends a message bubble to the chat area.
     * @param {string} content  - message text
     * @param {'user'|'assistant'} role
     * @param {boolean} save    - whether to push into currentMessages array
     */
    function addMessage(content, role, save = true) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        if (save) {
            currentMessages.push({ role, content, timestamp });
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        const formattedContent = content.replace(/\n/g, '<br>');

        messageDiv.innerHTML = `
            <div class="message-content">${formattedContent}</div>
            <span class="timestamp">${timestamp}</span>
        `;

        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * POSTs the current chat data to the server for persistence.
     */
    async function saveCurrentChat() {
        if (currentMessages.length === 0) return;

        const chatData = {
            id: currentChatId,
            title: chatTitle,
            messages: currentMessages,
            timestamp: new Date().toISOString()
        };

        try {
            await fetch('/history/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(chatData),
            });
            loadHistory(); // refresh sidebar without awaiting
        } catch (error) {
            console.error('Error saving chat:', error);
        }
    }

    /**
     * Fetches all history items from the server and renders them in the sidebar,
     * grouped by date (Today / Yesterday / Older) exactly like ChatGPT.
     */
    async function loadHistory() {
        try {
            const response = await fetch('/history');
            const history = await response.json();

            historyList.innerHTML = '';

            if (history.length === 0) {
                historyList.innerHTML = '<li class="no-history">No previous chats</li>';
                return;
            }

            // ── Group by date ────────────────────────────────────────────────
            const groups = { Today: [], Yesterday: [], Older: [] };
            const now = new Date();
            const todayStr = now.toDateString();
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toDateString();

            history.forEach(item => {
                const d = new Date(item.timestamp).toDateString();
                if (d === todayStr) groups.Today.push(item);
                else if (d === yesterdayStr) groups.Yesterday.push(item);
                else groups.Older.push(item);
            });

            // ── Render groups ────────────────────────────────────────────────
            Object.entries(groups).forEach(([label, items]) => {
                if (items.length === 0) return;

                const groupLabel = document.createElement('li');
                groupLabel.className = 'history-group-label';
                groupLabel.textContent = label;
                historyList.appendChild(groupLabel);

                items.forEach(item => {
                    const li = document.createElement('li');
                    li.className = `history-item${item.id === currentChatId ? ' active' : ''}`;
                    li.dataset.id = item.id;

                    li.innerHTML = `
                        <i class="fas fa-comment-dots"></i>
                        <span class="history-title" title="${item.title}">${item.title}</span>
                        <button class="delete-chat-btn" title="Delete chat" data-id="${item.id}">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    `;

                    // Click on the item (but not the delete button) → load chat
                    li.addEventListener('click', (e) => {
                        if (!e.target.closest('.delete-chat-btn')) {
                            loadChat(item.id);
                        }
                    });

                    // Delete button
                    li.querySelector('.delete-chat-btn').addEventListener('click', async (e) => {
                        e.stopPropagation();
                        await deleteChat(item.id);
                    });

                    historyList.appendChild(li);
                });
            });

        } catch (error) {
            console.error('Error loading history:', error);
        }
    }

    /**
     * Loads an existing chat from history and renders it in the main area.
     * Saves the currently active chat first.
     */
    async function loadChat(id) {
        if (id === currentChatId) return;

        // Save the current chat before switching
        if (currentMessages.length > 0) {
            await saveCurrentChat();
        }

        try {
            const response = await fetch(`/history/${id}`);
            if (!response.ok) throw new Error('Chat not found');

            const chat = await response.json();

            currentChatId = chat.id;
            currentMessages = chat.messages;
            chatTitle = chat.title;

            // Update header
            if (chatHeaderTitle) chatHeaderTitle.textContent = chatTitle;

            // Render messages
            chatMessages.innerHTML = '';
            currentMessages.forEach(msg => {
                const messageDiv = document.createElement('div');
                messageDiv.className = `message ${msg.role}`;
                const formattedContent = msg.content.replace(/\n/g, '<br>');
                messageDiv.innerHTML = `
                    <div class="message-content">${formattedContent}</div>
                    <span class="timestamp">${msg.timestamp}</span>
                `;
                chatMessages.appendChild(messageDiv);
            });

            chatMessages.scrollTop = chatMessages.scrollHeight;

            // Refresh sidebar to update active state
            await loadHistory();

        } catch (error) {
            console.error('Error loading chat:', error);
        }
    }

    /**
     * Deletes a chat from the server. If the deleted chat is the active one,
     * starts a new chat automatically.
     */
    async function deleteChat(id) {
        try {
            const res = await fetch(`/history/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');

            // If deleting the currently active chat → start fresh
            if (id === currentChatId) {
                currentMessages = [];
                currentChatId = crypto.randomUUID();
                chatTitle = "New Chat";
                if (chatHeaderTitle) chatHeaderTitle.textContent = "Student Assistant AI Agent";
                renderGreeting();
            }

            await loadHistory();
        } catch (error) {
            console.error('Error deleting chat:', error);
        }
    }

    // ─── Helpers ───────────────────────────────────────────────────────────────

    /** Renders the default greeting message (used for new/empty chat state). */
    function renderGreeting() {
        chatMessages.innerHTML = `
            <div class="message assistant">
                <div class="message-content">${GREETING}</div>
                <span class="timestamp">Just now</span>
            </div>
        `;
    }

    function showTyping(show) {
        typingIndicator.style.display = show ? 'flex' : 'none';
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
});
