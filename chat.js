// chat.js - ЧАТ И СООБЩЕНИЯ (ИСПРАВЛЕННЫЙ И УЛУЧШЕННЫЙ)
console.log('💬 Загрузка модуля чата...');

// Глобальные переменные для предотвращения дублирования
let lastMessageId = null;
let isSendingMessage = false;
let messageQueue = [];
let retryAttempts = new Map();

// Функция инициализации чата (будет вызвана из main.js)
function initializeChat() {
    console.log('💬 Инициализация системы чата...');
    
    loadContexts();
    loadMessages();
    setupMessageInput();
    
    // Показать основной чат по умолчанию
    const generalContext = window.contexts.find(ctx => ctx.id === 'general');
    if (generalContext) {
        selectContext(generalContext);
    }
}

// Загрузить контексты
function loadContexts() {
    console.log('📁 Загрузка контекстов...');
    
    const saved = localStorage.getItem('mxm_contexts');
    
    if (saved) {
        try {
            window.contexts = JSON.parse(saved);
            console.log(`✅ Загружено ${window.contexts.length} контекстов`);
        } catch (e) {
            console.error('❌ Ошибка загрузки контекстов:', e);
            createDefaultContexts();
        }
    } else {
        createDefaultContexts();
    }
    
    updateContextList();
}

// Создать дефолтные контексты
function createDefaultContexts() {
    console.log('➕ Создание дефолтных контекстов...');
    
    window.contexts = [
        {
            id: 'general',
            name: 'Основной чат',
            description: 'Общий чат для всех пользователей',
            duration: Infinity,
            createdBy: 'system',
            createdAt: new Date().toISOString(),
            expiresAt: null,
            participants: ['all'],
            unread: 0,
            isPublic: true,
            type: 'general',
            contextID: 'MXM-GENERAL'
        },
        {
            id: 'help',
            name: 'Помощь и поддержка',
            description: 'Задавайте вопросы о работе MXM',
            duration: Infinity,
            createdBy: 'system',
            createdAt: new Date().toISOString(),
            expiresAt: null,
            participants: ['all'],
            unread: 0,
            isPublic: true,
            type: 'help',
            contextID: 'MXM-HELP'
        }
    ];
    
    saveContexts();
}

// Сохранить контексты
function saveContexts() {
    try {
        localStorage.setItem('mxm_contexts', JSON.stringify(window.contexts));
        console.log('💾 Контексты сохранены');
    } catch (e) {
        console.error('❌ Ошибка сохранения контекстов:', e);
    }
}

// Обновить список контекстов
function updateContextList() {
    const container = document.getElementById('chatsList');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (window.contexts.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: #999;">
                <div style="font-size: 48px; margin-bottom: 10px;">💬</div>
                <h3 style="margin-bottom: 10px; color: #666;">Нет контекстов</h3>
                <p>Создайте свой первый контекст!</p>
            </div>
        `;
        return;
    }
    
    window.contexts.forEach(context => {
        const lastMessage = getLastMessage(context.id);
        const isActive = window.currentContext?.id === context.id;
        
        const chatDiv = document.createElement('div');
        chatDiv.className = `chat-card ${isActive ? 'active' : ''}`;
        chatDiv.onclick = () => selectContext(context);
        
        // Цвет аватарки в зависимости от типа
        let avatarContent = '💬';
        let avatarBg = '#667eea';
        
        if (context.type === 'private') {
            avatarContent = '👤';
            avatarBg = '#4ade80';
        } else if (context.type === 'help') {
            avatarContent = '❓';
            avatarBg = '#fbbf24';
        }
        
        chatDiv.innerHTML = `
            <div class="chat-avatar" style="background: ${avatarBg}; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; border-radius: 50%; overflow: hidden;">
                ${avatarContent}
            </div>
            <div class="chat-info">
                <div class="chat-name">${context.name}</div>
                <div class="chat-preview">${lastMessage?.text?.substring(0, 30) || context.description || 'Нет сообщений'}</div>
            </div>
            ${context.unread > 0 ? `<div class="unread-badge">${context.unread}</div>` : ''}
        `;
        
        container.appendChild(chatDiv);
    });
}

// Получить последнее сообщение
function getLastMessage(contextId) {
    const contextMessages = window.messages.get(contextId) || [];
    return contextMessages[contextMessages.length - 1];
}

// Загрузить сообщения
function loadMessages() {
    console.log('📨 Загрузка сообщений...');
    
    window.contexts.forEach(context => {
        const saved = localStorage.getItem(`mxm_messages_${context.id}`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Фильтруем возможные дубликаты
                const uniqueMessages = [];
                const seenIds = new Set();
                
                parsed.forEach(msg => {
                    if (!seenIds.has(msg.id)) {
                        seenIds.add(msg.id);
                        uniqueMessages.push(msg);
                    }
                });
                
                window.messages.set(context.id, uniqueMessages);
            } catch (e) {
                console.log('⚠️ Ошибка загрузки сообщений:', e);
                window.messages.set(context.id, []);
            }
        } else {
            window.messages.set(context.id, []);
        }
    });
}

// Выбрать контекст
function selectContext(context) {
    console.log(`💬 Выбран контекст: ${context.name}`);
    
    window.currentContext = context;
    
    // На мобильных устройствах показываем окно чата
    if (window.innerWidth <= 768) {
        const chatWindow = document.getElementById('chatWindow');
        if (chatWindow) {
            chatWindow.classList.add('active');
        }
    }
    
    // Обновляем заголовок чата
    const chatTitle = document.getElementById('chatTitle');
    const chatStatus = document.getElementById('chatStatus');
    
    if (chatTitle) chatTitle.textContent = context.name;
    if (chatStatus) chatStatus.textContent = context.description || 'Начните общение';
    
    // Обновляем список контекстов
    updateContextList();
    
    // Загружаем сообщения для этого контекста
    loadContextMessages(context.id);
    
    // Сбрасываем счетчик непрочитанных
    if (context.unread > 0) {
        context.unread = 0;
        saveContexts();
        updateContextList();
    }
}

// Загрузить сообщения контекста
function loadContextMessages(contextId) {
    console.log(`📂 Загрузка сообщений для контекста ${contextId}`);
    
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    
    const contextMessages = window.messages.get(contextId) || [];
    
    container.innerHTML = '';
    
    if (contextMessages.length === 0) {
        const context = window.contexts.find(c => c.id === contextId);
        container.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: #999;">
                <div style="font-size: 48px; margin-bottom: 10px;">💬</div>
                <h3 style="margin-bottom: 10px; color: #666;">${context?.name || 'Чат'}</h3>
                <p>Это начало контекста "${context?.name || 'чата'}"</p>
            </div>
        `;
        return;
    }
    
    contextMessages.forEach(msg => {
        displayMessage(msg, msg.sender === window.currentUser?.id);
    });
    
    scrollToBottom();
}

// Настройка поля ввода сообщения
function setupMessageInput() {
    const input = document.getElementById('messageInput');
    if (!input) return;
    
    let typingTimeout;
    
    input.addEventListener('input', function() {
        // Автоматическое изменение высоты
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });
    
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// ОТПРАВКА СООБЩЕНИЯ - ИСПРАВЛЕННАЯ ФУНКЦИЯ (без дублирования)
function sendMessage() {
    // Защита от повторной отправки
    if (isSendingMessage) {
        console.log('⏳ Сообщение уже отправляется, ждем...');
        return;
    }
    
    const input = document.getElementById('messageInput');
    const text = input?.value?.trim() || '';
    
    console.log('📤 Попытка отправить сообщение:', text.substring(0, 50));
    
    if (!text && window.attachments.length === 0) {
        showNotification('Введите сообщение или прикрепите файл', 'warning');
        return;
    }
    
    if (!window.currentUser) {
        showNotification('Вы не авторизованы', 'error');
        return;
    }
    
    if (!window.currentContext) {
        showNotification('Выберите чат', 'error');
        return;
    }
    
    // Генерируем уникальный ID сообщения
    const messageId = `msg_${window.currentUser.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Проверяем, не отправляли ли мы только что такое же сообщение
    if (lastMessageId === messageId) {
        console.log('⚠️ Предотвращено повторение сообщения');
        return;
    }
    
    lastMessageId = messageId;
    isSendingMessage = true;
    
    // Временно блокируем кнопку отправки
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = '⏳';
    }
    
    const message = {
        id: messageId,
        text: text,
        sender: window.currentUser.id,
        senderName: window.currentUser.username,
        avatar: window.currentUser.avatar || generateAvatar(window.currentUser.username),
        contextId: window.currentContext.id,
        timestamp: new Date().toISOString(),
        type: 'text',
        attachments: [...window.attachments]
    };
    
    // Показываем сообщение сразу (оптимистичный UI)
    displayMessage(message, true);
    
    // Отправляем на сервер через WebSocket
    if (window.socket && window.socket.connected) {
        window.socket.emit('send_message', message);
        console.log('📡 Сообщение отправлено на сервер');
        
        // Сохраняем в локальную историю после успешной отправки
        setTimeout(() => {
            saveMessage(message);
        }, 100);
    } else {
        console.log('⚠️ WebSocket не подключен, сохраняем локально');
        saveMessage(message);
    }
    
    // Очищаем поле ввода и вложения
    if (input) {
        input.value = '';
        input.style.height = 'auto';
    }
    
    window.attachments = [];
    
    // Очищаем превью вложений
    const attachmentPreview = document.getElementById('attachmentPreview');
    if (attachmentPreview) {
        attachmentPreview.innerHTML = '';
        attachmentPreview.style.display = 'none';
    }
    
    // Прокручиваем вниз
    scrollToBottom();
    
    // Разблокируем кнопку через секунду
    setTimeout(() => {
        isSendingMessage = false;
        if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.innerHTML = '📤';
        }
        showNotification('Сообщение отправлено!', 'success');
    }, 1000);
}

// Сохранить сообщение (с проверкой дубликатов)
function saveMessage(message) {
    const contextMessages = window.messages.get(message.contextId) || [];
    
    // Проверяем нет ли уже такого сообщения
    const existingIndex = contextMessages.findIndex(msg => msg.id === message.id);
    if (existingIndex === -1) {
        contextMessages.push(message);
        window.messages.set(message.contextId, contextMessages);
        
        // Сохраняем в localStorage
        try {
            localStorage.setItem(`mxm_messages_${message.contextId}`, JSON.stringify(contextMessages));
            console.log('💾 Сообщение сохранено');
        } catch (e) {
            console.error('❌ Ошибка сохранения сообщения:', e);
        }
    } else {
        console.log('⚠️ Сообщение уже существует, не сохраняем дубликат');
    }
}

// Отобразить сообщение (ИСПРАВЛЕННАЯ ВЕРСИЯ)
function displayMessage(data, isOwn = false) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    
    // Убираем приветственный экран если есть
    const welcomeScreen = container.querySelector('div[style*="text-align: center"]');
    if (welcomeScreen) {
        welcomeScreen.remove();
    }
    
    const time = new Date(data.timestamp).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message-row ${isOwn ? 'sent' : ''}`;
    
    // Формируем HTML для вложений
    let attachmentsHtml = '';
    if (data.attachments && data.attachments.length > 0) {
        data.attachments.forEach((att, index) => {
            if (att.type === 'photo' || att.type === 'gif') {
                attachmentsHtml += `
                    <div class="media-container">
                        <img src="${att.url}" class="media-image" alt="Изображение" 
                             style="max-width: 100%; border-radius: 10px; margin-bottom: 5px; cursor: pointer;"
                             onclick="viewImage('${att.url}')">
                        ${data.text ? `<div class="media-caption" style="margin-top: 8px; color: var(--text-light);">${data.text}</div>` : ''}
                    </div>
                `;
            } else if (att.type === 'video') {
                attachmentsHtml += `
                    <div class="media-container">
                        <video src="${att.url}" class="media-video" controls 
                               style="max-width: 100%; border-radius: 10px; margin-bottom: 5px;"></video>
                        ${data.text ? `<div class="media-caption" style="margin-top: 8px; color: var(--text-light);">${data.text}</div>` : ''}
                    </div>
                `;
            } else if (att.type === 'audio') {
                attachmentsHtml += `
                    <div class="media-container">
                        <audio src="${att.url}" class="media-audio" controls 
                               style="max-width: 100%; margin-bottom: 5px;"></audio>
                        ${data.text ? `<div class="media-caption" style="margin-top: 8px; color: var(--text-light);">${data.text}</div>` : ''}
                    </div>
                `;
            } else if (att.type === 'voice') {
                // Голосовые сообщения обрабатываются отдельно
                return;
            }
        });
    }
    
    // Обработка голосовых сообщений
    if (data.type === 'voice' && data.audioUrl) {
        const duration = data.duration || 3;
        const durationFormatted = duration < 60 ? `${duration} сек` : `${Math.floor(duration/60)}:${(duration%60).toString().padStart(2, '0')}`;
        
        messageDiv.innerHTML = `
            ${!isOwn ? `
                <img src="${data.avatar || generateAvatar(data.senderName)}" 
                     class="message-avatar" 
                     alt="${data.senderName}"
                     style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary-color);">
            ` : ''}
            
            <div class="message-bubble" style="min-width: 200px; max-width: 300px; padding: 12px 16px;">
                ${!isOwn ? `
                    <div class="message-sender" style="font-weight:600; margin-bottom:8px; font-size:14px; color: var(--text-light);">
                        ${data.senderName}
                    </div>
                ` : ''}
                
                <div class="voice-message" onclick="playVoiceMessage('${data.id}', '${data.audioUrl}', this)"
                     style="display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: rgba(102, 126, 234, 0.1); border-radius: 20px; cursor: pointer; border: 1px solid rgba(102, 126, 234, 0.2);">
                    <button class="voice-play-btn" id="voiceBtn_${data.id}" 
                            style="background: var(--primary-color); color: white; border: none; width: 36px; height: 36px; border-radius: 50%; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        ▶️
                    </button>
                    <div class="voice-waveform" style="flex: 1; height: 20px; background: linear-gradient(90deg, var(--primary-color) 0%, var(--secondary-color) 100%); border-radius: 10px; opacity: 0.7; position: relative; overflow: hidden;"></div>
                    <div class="voice-duration" style="font-size: 13px; color: var(--text-light); min-width: 35px; text-align: center; font-weight: 600;">
                        ${durationFormatted}
                    </div>
                </div>
                
                <div class="message-time" style="margin-top: 10px; font-size: 11px; color: ${isOwn ? 'rgba(255, 255, 255, 0.7)' : '#666'}; text-align: right;">
                    ${time}
                </div>
            </div>
            
            ${isOwn ? `
                <img src="${window.currentUser?.avatar || generateAvatar(window.currentUser?.username)}" 
                     class="message-avatar" 
                     alt="Вы"
                     style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary-color);">
            ` : ''}
        `;
        
        container.appendChild(messageDiv);
        return;
    }
    
    // Обычные текстовые сообщения
    messageDiv.innerHTML = `
        ${!isOwn ? `
            <img src="${data.avatar || generateAvatar(data.senderName)}" 
                 class="message-avatar" 
                 alt="${data.senderName}"
                 style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary-color);">
        ` : ''}
        
        <div class="message-bubble">
            ${!isOwn ? `
                <div class="message-sender" style="font-weight:600; margin-bottom:5px; font-size:14px; color: var(--text-light);">
                    ${data.senderName}
                </div>
            ` : ''}
            
            ${!attachmentsHtml && data.text ? `
                <div class="message-text" style="line-height: 1.5; font-size: 14px;">${data.text}</div>
            ` : ''}
            
            ${attachmentsHtml}
            
            <div class="message-time" style="margin-top: 8px; font-size: 11px; color: ${isOwn ? 'rgba(255, 255, 255, 0.7)' : '#666'}; text-align: right;">
                ${time}
            </div>
        </div>
        
        ${isOwn ? `
            <img src="${window.currentUser?.avatar || generateAvatar(window.currentUser?.username)}" 
                 class="message-avatar" 
                 alt="Вы"
                 style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary-color);">
        ` : ''}
    `;
    
    container.appendChild(messageDiv);
}

// Просмотр изображения в полном размере
function viewImage(url) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.95);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        cursor: pointer;
    `;
    
    modal.innerHTML = `
        <div style="position:relative; max-width:90%; max-height:90%;">
            <img src="${url}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:10px;">
            <button onclick="this.parentElement.parentElement.remove()" 
                    style="position:absolute; top:20px; right:20px; background:rgba(255,255,255,0.2); 
                           color:white; border:none; width:40px; height:40px; border-radius:50%; 
                           font-size:24px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                ×
            </button>
        </div>
    `;
    
    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    };
    
    document.body.appendChild(modal);
}

// ФУНКЦИИ ДЛЯ РАБОТЫ С ВЛОЖЕНИЯМИ
function attachFile(type) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = getAcceptType(type);
    input.multiple = true;
    
    input.onchange = (e) => {
        const files = Array.from(e.target.files);
        files.forEach(file => {
            if (window.attachments.length >= 10) {
                showNotification('Можно прикрепить не более 10 файлов', 'warning');
                return;
            }
            
            const reader = new FileReader();
            reader.onload = (e) => {
                const attachment = {
                    type: type,
                    url: e.target.result,
                    name: file.name,
                    size: file.size,
                    file: file
                };
                window.attachments.push(attachment);
                updateAttachmentPreview();
            };
            reader.readAsDataURL(file);
        });
    };
    
    input.click();
}

function updateAttachmentPreview() {
    const container = document.getElementById('attachmentPreview');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (window.attachments.length === 0) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'flex';
    
    window.attachments.forEach((att, index) => {
        const preview = document.createElement('div');
        preview.className = 'preview-item';
        
        if (att.type === 'photo' || att.type === 'gif') {
            preview.innerHTML = `
                <img src="${att.url}" class="preview-img" alt="${att.name}">
                <button class="remove-preview" onclick="removeAttachment(${index})">×</button>
            `;
        } else {
            let icon = '📎';
            if (att.type === 'video') icon = '🎥';
            if (att.type === 'audio') icon = '🎵';
            if (att.type === 'document') icon = '📄';
            
            preview.innerHTML = `
                <div style="width:100%; height:100%; background:#667eea; color:white; 
                           display:flex; flex-direction:column; align-items:center; justify-content:center;
                           border-radius:10px;">
                    <div style="font-size:24px;">${icon}</div>
                    <div style="font-size:10px; margin-top:5px; text-align:center; padding:0 5px;">
                        ${att.name.substring(0, 8)}${att.name.length > 8 ? '...' : ''}
                    </div>
                    <div style="font-size:8px; margin-top:3px;">
                        ${att.size ? Math.round(att.size/1024) + ' KB' : ''}
                    </div>
                </div>
                <button class="remove-preview" onclick="removeAttachment(${index})">×</button>
            `;
        }
        
        container.appendChild(preview);
    });
}

function removeAttachment(index) {
    window.attachments.splice(index, 1);
    updateAttachmentPreview();
}

function getAcceptType(type) {
    switch(type) {
        case 'photo': return 'image/*';
        case 'video': return 'video/*';
        case 'audio': return 'audio/*';
        case 'gif': return 'image/gif';
        case 'document': return '.pdf,.doc,.docx,.txt,.zip,.rar,.7z';
        default: return '*/*';
    }
}

function toggleAttachmentOptions(btn) {
    const options = btn.querySelector('.attachment-options');
    if (!options) return;
    
    // Закрываем все остальные
    document.querySelectorAll('.attachment-options').forEach(opt => {
        if (opt !== options) {
            opt.style.display = 'none';
        }
    });
    
    // Показываем/скрываем текущий
    options.style.display = options.style.display === 'flex' ? 'none' : 'flex';
}

// Показать модалку нового контекста
function showNewContextModal() {
    if (!window.currentUser) {
        showNotification('Сначала авторизуйтесь', 'warning');
        return;
    }
    
    document.getElementById('contextName').value = '';
    document.getElementById('contextDescription').value = '';
    document.getElementById('contextDuration').value = '24';
    document.getElementById('contextID').value = 'MXM-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    
    showModal('contextModal');
}

// Создать контекст
function createContext() {
    const name = document.getElementById('contextName').value.trim();
    const description = document.getElementById('contextDescription').value.trim();
    const duration = parseInt(document.getElementById('contextDuration').value);
    
    if (!name) {
        showNotification('Введите название контекста', 'warning');
        return;
    }
    
    const context = {
        id: 'ctx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: name,
        description: description,
        duration: duration,
        createdBy: window.currentUser.id,
        createdAt: new Date().toISOString(),
        expiresAt: duration === Infinity ? null : new Date(Date.now() + duration * 60 * 60 * 1000).toISOString(),
        participants: [window.currentUser.id],
        unread: 0,
        isPublic: false,
        type: 'group',
        contextID: document.getElementById('contextID').value || 'MXM-' + Date.now()
    };
    
    // Добавляем локально
    window.contexts.push(context);
    saveContexts();
    updateContextList();
    closeModal('contextModal');
    
    // Выбираем созданный контекст
    selectContext(context);
    
    // Отправляем на сервер
    if (window.socket && window.socket.connected) {
        window.socket.emit('context_created', context);
    }
    
    showNotification(`Контекст "${name}" создан!`, 'success');
}

// Функция для получения аватара (исправленная)
function getMessageAvatar(data) {
    if (data.avatar && data.avatar.startsWith('data:image')) {
        return data.avatar;
    }
    return generateAvatar(data.senderName);
}

// Экспортируем функции в глобальную область видимости
window.initializeChat = initializeChat;
window.selectContext = selectContext;
window.showNewContextModal = showNewContextModal;
window.createContext = createContext;
window.sendMessage = sendMessage;
window.displayMessage = displayMessage;
window.viewImage = viewImage;
window.attachFile = attachFile;
window.updateAttachmentPreview = updateAttachmentPreview;
window.removeAttachment = removeAttachment;
window.toggleAttachmentOptions = toggleAttachmentOptions;
window.getMessageAvatar = getMessageAvatar;

console.log('✅ Модуль чата загружен (исправлен дубликат сообщений и аватары)');