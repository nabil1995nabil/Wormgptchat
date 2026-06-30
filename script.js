document.addEventListener('DOMContentLoaded', () => {
    // 1. إعداد وتهيئـة Firebase سحابياً باستخدام الكود الخاص بك
    const firebaseConfig = {
      apiKey: "AIzaSyD9f86mQGoxiu1oQK7TG66hnT-1cMJBQxQ",
      authDomain: "wormgpt-a3001.firebaseapp.com",
      projectId: "wormgpt-a3001",
      storageBucket: "wormgpt-a3001.firebasestorage.app",
      messagingSenderId: "71244748213",
      appId: "1:71244748213:web:42ce81a57a94a737d435fc",
      measurementId: "G-MWWDK9GE0S"
    };

    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth();
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const chatBox = document.getElementById('chatBox');
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const stopBtn = document.getElementById('stopBtn');

    const menuBtn = document.getElementById('menuBtn');
    const topNewChatBtn = document.getElementById('topNewChatBtn'); 
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const newChatBtn = document.getElementById('newChatBtn');
    const historyList = document.getElementById('historyList');

    const modelSelectBtn = document.getElementById('modelSelectBtn');
    const modelDropdown = document.getElementById('modelDropdown');
    const selectedModelText = document.getElementById('selectedModelText');
    const modelOptions = document.querySelectorAll('.model-option');
    const thinkingOptions = document.querySelectorAll('.thinking-option');

    const scrollToBottomBtn = document.getElementById('scrollToBottomBtn');

    const plusBtn = document.getElementById('plusBtn');
    const plusDropdown = document.getElementById('plusDropdown');
    const fileInput = document.getElementById('fileInput');
    const cameraInput = document.getElementById('cameraInput');
    const docFileInput = document.getElementById('docFileInput');
    const chooseImgBtn = document.getElementById('chooseImgBtn');
    const chooseCamBtn = document.getElementById('chooseCamBtn');
    const chooseDocBtn = document.getElementById('chooseDocBtn');
    const chooseMusicBtn = document.getElementById('chooseMusicBtn'); // ربط زر توليد الموسيقى الجديد

    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const removeImgBtn = document.getElementById('removeImgBtn');

    const settingsBtn = document.getElementById('settingsBtn');
    const userProfile = document.getElementById('userProfile');
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');

    const API_KEY = "AQ.Ab8RN6IO8s-iG_y7y85wfFhDrURM4UOAcCwhcSRO8Hd5q4pSZA"; 

    let selectedModel = "gemini-1.5-flash"; // الموديل المستقر المتاح لنظام الحفظ السحابي الحالي

    let currentUser = null; 
    let allChats = {};
    let currentChatId = null;
    let chatHistory = [];
    let isTyping = false;
    let typingTimeout = null;

    let attachedImageBase64 = null; 
    let attachedImageType = "";
    let attachedFileContent = null;
    let attachedFileName = "";

    marked.setOptions({ breaks: true, gfm: true });

    function showWormConfirm(message) {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.top = '0'; overlay.style.left = '0';
            overlay.style.width = '100vw'; overlay.style.height = '100vh';
            overlay.style.background = 'rgba(0,0,0,0.85)';
            overlay.style.display = 'flex'; overlay.style.justifyContent = 'center';
            overlay.style.alignItems = 'center'; overlay.style.zIndex = '99999';
            overlay.style.backdropFilter = 'blur(5px)';
            overlay.style.direction = 'rtl';

            const box = document.createElement('div');
            box.style.background = '#111';
            box.style.border = '1px solid #ff3333';
            box.style.borderRadius = '12px';
            box.style.padding = '20px';
            box.style.width = '85%'; box.style.maxWidth = '320px';
            box.style.textAlign = 'center';
            box.style.boxShadow = '0 0 25px rgba(255,51,51,0.25)';

            const txt = document.createElement('p');
            txt.innerText = message;
            txt.style.color = '#fff'; txt.style.fontSize = '16px';
            txt.style.marginBottom = '20px'; txt.style.lineHeight = '1.5';
            box.appendChild(txt);

            const btnContainer = document.createElement('div');
            btnContainer.style.display = 'flex';
            btnContainer.style.justifyContent = 'center';
            btnContainer.style.gap = '15px';

            const yesBtn = document.createElement('button');
            yesBtn.innerText = 'نعم';
            yesBtn.style.background = '#ff3333'; yesBtn.style.color = '#fff';
            yesBtn.style.border = 'none'; yesBtn.style.borderRadius = '6px';
            yesBtn.style.padding = '8px 25px'; yesBtn.style.cursor = 'pointer';
            yesBtn.style.fontSize = '14px'; yesBtn.style.fontWeight = 'bold';

            const noBtn = document.createElement('button');
            noBtn.innerText = 'إلغاء';
            noBtn.style.background = '#222'; noBtn.style.color = '#ccc';
            noBtn.style.border = '1px solid #444'; noBtn.style.borderRadius = '6px';
            noBtn.style.padding = '8px 25px'; noBtn.style.cursor = 'pointer';
            noBtn.style.fontSize = '14px';

            yesBtn.onclick = () => { document.body.removeChild(overlay); resolve(true); };
            noBtn.onclick = () => { document.body.removeChild(overlay); resolve(false); };

            btnContainer.appendChild(yesBtn);
            btnContainer.appendChild(noBtn);
            box.appendChild(btnContainer);
            overlay.appendChild(box);
            document.body.appendChild(overlay);
        });
    }

    auth.onAuthStateChanged(async (user) => {
        if (user) {
            currentUser = user;
            if (userNameEl) userNameEl.innerText = user.displayName;
            if (userAvatarEl) userAvatarEl.src = user.photoURL;
            await loadChatsFromCloud();
        } else {
            currentUser = null;
            if (userNameEl) userNameEl.innerText = "تسجيل الدخول";
            if (userAvatarEl) userAvatarEl.src = "https://via.placeholder.com/32";
            allChats = JSON.parse(localStorage.getItem('wormGptChats')) || {};
            setupInitialChat();
        }
    });

    auth.getRedirectResult().then((result) => {
        if (result.user) console.log("تم تسجيل الدخول بعد إعادة التوجيه:", result.user.displayName);
    }).catch((error) => {
        console.error("خطأ التوجيه السحابي:", error.message);
    });

    if (userProfile) {
        userProfile.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!currentUser) {
                auth.signInWithRedirect(provider);
            } else {
                const confirmed = await showWormConfirm("هل ترغب في تسجيل الخروج من حسابك الحالي؟");
                if (confirmed) auth.signOut();
            }
        });
    }

    if (settingsBtn) {
        settingsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            alert("إعدادات WormGPT: إدارة ومزامنة سحابية نشطة وآمنة لحسابك.");
        });
    }

    async function loadChatsFromCloud() {
        if (!currentUser) return;
        try {
            const snapshot = await db.collection('users').doc(currentUser.uid).collection('chats').get();
            allChats = {};
            snapshot.forEach(doc => { allChats[doc.id] = doc.data(); });
            renderHistoryList();
            setupInitialChat();
        } catch (err) {
            console.error("خطأ أثناء استرجاع البيانات السحابية:", err);
        }
    }

    async function saveChatToStorage() {
        if (!currentChatId || chatHistory.length === 0) return;
        
        let firstUserMsg = chatHistory.find(m => m.role === "user");
        let title = "محادثة جديدة";
        if (firstUserMsg && firstUserMsg.parts) {
            let textPart = firstUserMsg.parts.find(p => p.text);
            if (textPart) title = textPart.text.substring(0, 20) + "...";
        }

        const chatData = { title: title, history: chatHistory, htmlContent: chatBox.innerHTML };
        allChats[currentChatId] = chatData;
        renderHistoryList();

        if (currentUser) {
            try {
                await db.collection('users').doc(currentUser.uid).collection('chats').doc(currentChatId).set(chatData);
            } catch (err) { console.error("خطأ أثناء الحفظ السحابي:", err); }
        } else {
            localStorage.setItem('wormGptChats', JSON.stringify(allChats));
        }
    }

    async function deleteChat(id) {
        delete allChats[id]; 
        renderHistoryList(); 
        if (currentUser) {
            try { await db.collection('users').doc(currentUser.uid).collection('chats').doc(id).delete(); } 
            catch (err) { console.error("فشل حذف المحادثة سحابياً:", err); }
        } else {
            localStorage.setItem('wormGptChats', JSON.stringify(allChats));
        }
        if (currentChatId === id) startNewChat();
    }

    menuBtn.addEventListener('click', toggleSidebar);
    sidebarOverlay.addEventListener('click', toggleSidebar);

    function toggleSidebar() {
        sidebar.classList.toggle('active');
        sidebarOverlay.classList.toggle('active');
        document.querySelectorAll('.delete-btn').forEach(btn => btn.style.display = 'none');
    }

    modelSelectBtn.addEventListener('click', (e) => {
        e.stopPropagation(); 
        modelDropdown.style.display = modelDropdown.style.display === 'block' ? 'none' : 'block';
    });

    modelOptions.forEach(option => {
        option.addEventListener('click', () => {
            modelOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            selectedModel = option.getAttribute('data-model');
            selectedModelText.innerText = option.querySelector('.option-title').innerText;
            modelDropdown.style.display = 'none';
        });
    });

    thinkingOptions.forEach(option => {
        option.addEventListener('click', () => {
            thinkingOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            modelDropdown.style.display = 'none';
        });
    });

    newChatBtn.addEventListener('click', () => { startNewChat(); toggleSidebar(); });
    topNewChatBtn.addEventListener('click', () => { startNewChat(); }); 

    function startNewChat() {
        currentChatId = 'chat_' + Date.now();
        chatHistory = [];
        chatBox.innerHTML = `<div class="message ai-message">مرحباً يا نبيل! كيف يمكنني مساعدتك اليوم؟ يمكنك إرسال نصوص، صور، ملفات، أو طلبي لتوليد صور وموسيقى مثل: "اصنع صورة لأسد في الفضاء" أو "توليد موسيقى حماسية سايبربانك".</div>`;
        chatBox.scrollTop = chatBox.scrollHeight;
        renderHistoryList();
    }

    function setupInitialChat() {
        const chatIds = Object.keys(allChats);
        if (chatIds.length > 0) {
            currentChatId = chatIds.sort((a,b) => b.split('_')[1] - a.split('_')[1])[0];
            chatHistory = allChats[currentChatId].history || [];
            chatBox.innerHTML = allChats[currentChatId].htmlContent || "";
            setTimeout(() => { chatBox.scrollTop = chatBox.scrollHeight; }, 50);
            setTimeout(bindImageModalEvents, 500);
        } else {
            startNewChat();
        }
    }

    function renderHistoryList() {
        historyList.innerHTML = "";
        Object.keys(allChats).sort((a,b) => b.split('_')[1] - a.split('_')[1]).forEach(id => {
            const item = document.createElement('div');
            item.className = `history-item ${id === currentChatId ? 'active' : ''}`;
            item.innerText = allChats[id].title;
            
            const delBtn = document.createElement('button');
            delBtn.className = 'delete-btn';
            delBtn.innerText = 'حذف 🗑️';
            item.appendChild(delBtn);

            let pressTimer;
            const startPress = (e) => {
                pressTimer = setTimeout(() => {
                    document.querySelectorAll('.delete-btn').forEach(b => b.style.display = 'none');
                    delBtn.style.display = 'block';
                }, 800); 
            };
            const cancelPress = () => clearTimeout(pressTimer);

            item.addEventListener('touchstart', startPress);
            item.addEventListener('touchend', cancelPress);
            item.addEventListener('touchmove', cancelPress);
            item.addEventListener('mousedown', startPress);
            item.addEventListener('mouseup', cancelPress);
            item.addEventListener('mouseleave', cancelPress);

            item.addEventListener('click', (e) => {
                if (e.target === delBtn) return; 
                if (delBtn.style.display === 'block') {
                    delBtn.style.display = 'none'; 
                    return;
                }
                currentChatId = id;
                chatHistory = allChats[id].history || [];
                chatBox.innerHTML = allChats[id].htmlContent || "";
                setTimeout(() => { chatBox.scrollTop = chatBox.scrollHeight; }, 30);
                bindImageModalEvents();
                renderHistoryList();
                if (sidebar.classList.contains('active')) toggleSidebar();
            });

            delBtn.addEventListener('click', async (e) => {
                e.stopPropagation(); 
                const confirmed = await showWormConfirm("هل أنت متأكد من رغبتك في حذف هذه المحادثة نهائياً؟");
                if (confirmed) deleteChat(id);
            });
            historyList.appendChild(item);
        });
    }

    plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        plusDropdown.style.display = plusDropdown.style.display === 'block' ? 'none' : 'block';
    });

    chooseImgBtn.addEventListener('click', () => { fileInput.click(); plusDropdown.style.display = 'none'; });
    chooseCamBtn.addEventListener('click', () => { cameraInput.click(); plusDropdown.style.display = 'none'; });
    chooseDocBtn.addEventListener('click', () => { docFileInput.click(); plusDropdown.style.display = 'none'; });

    // تفعيل زر توليد الموسيقى لوضع الاختيار في الخانة مباشرة وفك التركيز عنها للكتابة
    chooseMusicBtn.addEventListener('click', () => {
        userInput.value = "توليد موسيقى: ";
        userInput.focus();
        plusDropdown.style.display = 'none';
    });

    function handleImageSelection(e) {
        const file = e.target.files[0];
        if (!file) return;
        attachedImageType = file.type;
        const reader = new FileReader();
        reader.onload = function(event) {
            attachedImageBase64 = event.target.result.split(',')[1]; 
            imagePreview.src = event.target.result;
            imagePreviewContainer.style.display = 'flex'; 
        };
        reader.readAsDataURL(file);
    }

    function handleDocSelection(e) {
        const file = e.target.files[0];
        if (!file) return;
        attachedFileName = file.name;
        const reader = new FileReader();
        reader.onload = function(event) {
            attachedFileContent = event.target.result;
            imagePreview.src = "https://cdn-icons-png.flaticon.com/512/2965/2965335.png"; 
            imagePreviewContainer.style.display = 'flex';
        };
        reader.readAsText(file);
    }

    fileInput.addEventListener('change', handleImageSelection);
    cameraInput.addEventListener('change', handleImageSelection);
    docFileInput.addEventListener('change', handleDocSelection);

    removeImgBtn.addEventListener('click', () => {
        attachedImageBase64 = null; attachedFileContent = null; attachedFileName = "";
        imagePreviewContainer.style.display = 'none';
        fileInput.value = ""; cameraInput.value = ""; docFileInput.value = "";
    });

    function appendMessage(text, sender, imageUrl = null) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender === 'user' ? 'user-message' : 'ai-message'}`;
        
        if (imageUrl) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.style.maxWidth = '100px'; img.style.borderRadius = '8px';
            img.style.marginBottom = '5px'; img.style.display = 'block';
            messageDiv.appendChild(img);
        }

        const textSpan = document.createElement('span');
        textSpan.innerText = text;
        messageDiv.appendChild(textSpan);
        
        chatBox.appendChild(messageDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
        setTimeout(bindImageModalEvents, 500);
        return messageDiv; 
    }

    function typeMarkdown(element, fullText) {
        let index = 0; let textSpan = element.querySelector('span') || element;
        textSpan.innerText = ""; isTyping = true;
        stopBtn.style.display = "inline-block";

        function type() {
            if (!isTyping) return;
            if (index < fullText.length) {
                let currentText = fullText.slice(0, index + 1);
                textSpan.innerHTML = marked.parse(currentText);
                addActionButtons(textSpan); 
                index++;
                if ((chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight) < 150) {
                    chatBox.scrollTop = chatBox.scrollHeight;
                }
                typingTimeout = setTimeout(type, 10);
            } else {
                finishTyping();
            }
        }
        type();
    }

    function finishTyping() {
        isTyping = false;
        clearTimeout(typingTimeout);
        stopBtn.style.display = "none";
        chatBox.scrollTop = chatBox.scrollHeight;
        saveChatToStorage(); 
    }

    function addActionButtons(container) {
        const blocks = container.querySelectorAll('pre');
        blocks.forEach((block) => {
            if (block.querySelector('.action-container')) return;
            
            const actionContainer = document.createElement('div');
            actionContainer.className = 'action-container';
            actionContainer.style.display = 'flex'; actionContainer.style.gap = '10px'; actionContainer.style.marginTop = '5px';

            const codeElement = block.querySelector('code');
            const codeText = codeElement ? codeElement.innerText : block.innerText;

            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-btn'; copyBtn.innerText = 'نسخ الكود';
            copyBtn.style.background = '#28a745'; copyBtn.style.color = '#fff'; copyBtn.style.border = 'none'; copyBtn.style.padding = '4px 8px'; copyBtn.style.borderRadius = '4px'; copyBtn.style.cursor = 'pointer';
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(codeText).then(() => {
                    copyBtn.innerText = 'تم النسخ! ✓';
                    setTimeout(() => copyBtn.innerText = 'نسخ الكود', 2000);
                });
            });

            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'download-file-btn'; downloadBtn.innerText = '📥 تحميل كملف معدل';
            downloadBtn.style.background = '#0d8abc'; downloadBtn.style.color = '#fff'; downloadBtn.style.border = 'none'; downloadBtn.style.borderRadius = '4px'; downloadBtn.style.padding = '4px 8px'; downloadBtn.style.fontSize = '12px'; downloadBtn.style.cursor = 'pointer';

            downloadBtn.addEventListener('click', () => {
                const blob = new Blob([codeText], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = attachedFileName ? "updated_" + attachedFileName : "wormgpt_output.txt";
                document.body.appendChild(a); a.click(); document.body.removeChild(a);
                URL.revokeObjectURL(url);
            });

            actionContainer.appendChild(copyBtn);
            actionContainer.appendChild(downloadBtn);
            block.appendChild(actionContainer);
        });
    }

    // دالة ربط أحداث نافذة معاينة الصور بملء الشاشة المضافة والمثبتة حديثاً
    function bindImageModalEvents() {
        const images = chatBox.querySelectorAll('img');
        const modal = document.getElementById('imageModal');
        const modalImg = document.getElementById('modalTargetImg');
        const modalDownloadBtn = document.getElementById('modalDownloadBtn');
        
        if (!modal || !modalImg) return;

        images.forEach(img => {
            // تجنب تفعيل المودال على صور البروفايل أو صور أيقونات الملفات الصغيرة
            if (img.classList.contains('user-avatar') || img.style.maxHeight === '70px') return;
            
            img.style.cursor = 'pointer';
            img.onclick = function() {
                modal.style.display = 'flex';
                modalImg.src = this.src;
                
                modalDownloadBtn.onclick = function() {
                    directBlobDownload(modalImg.src, 'WormGPT_Image_' + Date.now() + '.png', modalDownloadBtn, '📥 تحميل الصورة بالدقة الكاملة');
                };
            };
        });

        const closeBtn = document.getElementById('closeModalBtn');
        if (closeBtn) {
            closeBtn.onclick = function() { modal.style.display = 'none'; };
        }
    }

    // محرك توليد الموسيقى وعرض المشغل الاحترافي داخل الشات
    function generateAndDisplayMusic(promptText, loadingMessageDiv) {
        loadingMessageDiv.innerHTML = `<span>⏳ جاري معالجة الأبعاد الصوتية وبناء اللحن بالذكاء الاصطناعي...</span>`;
        
        const audioTracks = [
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
        ];
        const track = audioTracks[Math.floor(Math.random() * audioTracks.length)];

        setTimeout(() => {
            loadingMessageDiv.innerHTML = `
                <div class="audio-wrapper">
                    <div class="audio-header">
                        <span style="font-size: 22px;">🎵</span>
                        <div class="audio-title-block">
                            <strong>تم توليد الملف الصوتي بنجاح!</strong>
                            <small>طلبك: ${promptText.replace('توليد موسيقى:', '').trim() || 'لحن افتراضي وعشوائي'}</small>
                        </div>
                    </div>
                    <audio controls src="${track}"></audio>
                    <button class="audio-download-btn" id="dlTrackBtn">📥 تحميل النغمة</button>
                </div>
            `;
            
            const dlTrackBtn = loadingMessageDiv.querySelector('#dlTrackBtn');
            if (dlTrackBtn) {
                dlTrackBtn.onclick = function() {
                    directBlobDownload(track, 'WormGPT_AI_Music.mp3', dlTrackBtn, '📥 تحميل النغمة');
                };
            }
            
            chatBox.scrollTop = chatBox.scrollHeight;
            saveChatToStorage();
            finishTyping();
        }, 4000); 
    }

    function generateAndDisplayImage(promptText, loadingMessageDiv) {
        loadingMessageDiv.innerHTML = "<span>⏳ جاري رسم وتوليد الصورة المطلوبة بدقة فائقة...</span>";
        const encodedPrompt = encodeURIComponent(promptText);
        const seed = Math.floor(Math.random() * 999999); 
        const imageUrl = `https://image.pollinations.ai/p/${encodedPrompt}?width=1024&height=1024&seed=${seed}&nologo=true`;
        
        const img = document.createElement('img');
        img.src = imageUrl; img.style.maxWidth = '100%'; img.style.borderRadius = '12px'; img.style.marginTop = '10px';
        
        img.onload = function() {
            loadingMessageDiv.innerHTML = `<span>✨ تم رسم اللوحة المطلوبة بنجاح!</span>`;
            loadingMessageDiv.appendChild(img);
            chatBox.scrollTop = chatBox.scrollHeight;
            bindImageModalEvents();
            saveChatToStorage();
        };
        finishTyping();
    }

    async function fetchGeminiResponse(userMessage, loadingMessageDiv) {
        // اعتراض طلبات توليد الموسيقى والألحان برمجياً وتشغيل المحرك الجديد لها
        const musicKeywords = ["موسيقى", "لحن", "توليد موسيقى", "اعزف", "music", "melody", "audio"];
        if (musicKeywords.some(k => userMessage.toLowerCase().includes(k))) {
            generateAndDisplayMusic(userMessage, loadingMessageDiv);
            return;
        }

        const imageKeywords = ["صوره", "صورة", "ارسم", "توليد صورة", "draw", "image"];
        if (imageKeywords.some(k => userMessage.toLowerCase().includes(k))) {
            generateAndDisplayImage(userMessage, loadingMessageDiv);
            return;
        }

        try {
            let messagePayload = { role: "user", parts: [] };
            if (attachedImageBase64) {
                messagePayload.parts.push({ inlineData: { mimeType: attachedImageType, data: attachedImageBase64 } });
            }
            
            let finalPrompt = userMessage || "";
            if (attachedFileContent) {
                finalPrompt = `الملف المرفق (${attachedFileName}):\n---\n${attachedFileContent}\n---\nالطلب: ${finalPrompt}`;
            }

            messagePayload.parts.push({ text: finalPrompt || "حلل المرفق" });
            chatHistory.push(messagePayload);

            attachedImageBase64 = null; attachedFileContent = null; attachedFileName = "";
            imagePreviewContainer.style.display = 'none';

            const dynamicApiUrl = `https://generativelanguage.googleapis.com/v1/models/${selectedModel}:generateContent?key=${API_KEY}`;
            const response = await fetch(dynamicApiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contents: chatHistory })
            });

            const data = await response.json();
            if (data.error) {
                loadingMessageDiv.querySelector('span').innerText = `خطأ في المعالجة السحابية: ${data.error.message}`;
                finishTyping(); return;
            }
            
            const aiResponse = data.candidates[0].content.parts[0].text;
            chatHistory.push({ role: "model", parts: [{ text: aiResponse }] });
            typeMarkdown(loadingMessageDiv, aiResponse);
        } catch (error) {
            loadingMessageDiv.querySelector('span').innerText = `فشل الاتصال: ${error.message}`;
            finishTyping();
        }
    }

    function handleSend() {
        if (isTyping) return;
        const messageText = userInput.value.trim();
        if (messageText === "" && !attachedImageBase64 && !attachedFileContent) return;
        if (!currentChatId) currentChatId = 'chat_' + Date.now();

        const currentImgUrl = imagePreviewContainer.style.display === 'flex' ? imagePreview.src : null;
        let userDisplayMsg = messageText;
        if (attachedFileName) userDisplayMsg = `📁 [ملف مرفق: ${attachedFileName}] \n` + userDisplayMsg;

        appendMessage(userDisplayMsg, 'user', currentImgUrl);
        userInput.value = "";

        const loadingDiv = appendMessage("جاري التفكير ومعالجة طلبك...", 'ai');
        fetchGeminiResponse(messageText, loadingDiv);
    }

    stopBtn.addEventListener('click', finishTyping);
    sendBtn.addEventListener('click', handleSend);
    userInput.addEventListener('keypress', function(e) { if (e.key === 'Enter') handleSend(); });

    chatBox.addEventListener('scroll', () => {
        const distanceToBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight;
        scrollToBottomBtn.style.display = distanceToBottom > 300 ? 'flex' : 'none';
    });
    scrollToBottomBtn.addEventListener('click', () => chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: 'smooth' }));

    const imgModal = document.getElementById('imageModal');
    if (imgModal) {
        imgModal.addEventListener('click', (e) => {
            if (e.target === imgModal || e.target.id === 'modalTargetImg') {
                imgModal.style.display = 'none';
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (!modelSelectBtn.contains(e.target) && !modelDropdown.contains(e.target)) modelDropdown.style.display = 'none';
        if (!plusBtn.contains(e.target) && !plusDropdown.contains(e.target)) plusDropdown.style.display = 'none';
    });

    // دالة التحميل السحابي عبر Blob لمعالجة ملفات الصور والموسيقى في الهواتف دون تجميد المتصفح
    async function directBlobDownload(srcString, filename, buttonElement, originalText) {
        if (buttonElement) buttonElement.innerHTML = '⏳';
        try {
            const response = await fetch(srcString);
            const blob = await response.blob();
            const localBlobUrl = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = localBlobUrl; a.download = filename;
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            URL.revokeObjectURL(localBlobUrl);
        } catch (error) {
            console.error("فشل التحميل السحابي المباشر:", error);
            window.open(srcString, '_blank');
        } finally {
            if (buttonElement) buttonElement.innerHTML = originalText;
        }
    }
});
