console.log('home-ai-assistant chat.js loaded');
const form = document.getElementById('chat-form');
const input = document.getElementById('message-input');
const chatContainer = document.getElementById('chat-container');
const sendButton = form.querySelector('button[type="submit"]');

let isLoading = false;

async function typeMessage(message, speed = 15) {

    const messageElement = addMessage('assistant', '');

    const bubble = messageElement.querySelector('.message-bubble');

    for (const character of message) {

        bubble.textContent += character;

        scrollToBottom();

        await new Promise(resolve => setTimeout(resolve, speed));

    }

    return messageElement;
}


// Üzenet megjelenítése
function addMessage(role, message) {

    const welcome = document.getElementById('welcome-screen');

    if (welcome) {
        welcome.remove();
    }

    const messageElement = document.createElement('div');

    messageElement.classList.add('chat-message', role);

    if (role === 'assistant') {

        const icon = document.createElement('i');

        icon.classList.add(
            'bi',
            'bi-robot',
            'assistant-icon'
        );

        messageElement.appendChild(icon);
    }

    const bubble = document.createElement('div');

    bubble.classList.add('message-bubble');
    bubble.textContent = message;

    messageElement.appendChild(bubble);

    chatContainer.appendChild(messageElement);

    scrollToBottom();

    return messageElement;
}

// Automatikus görgetés
function scrollToBottom() {

    chatContainer.scrollTop = chatContainer.scrollHeight;

}

// Submit esemény
form.addEventListener('submit', async (event) => {

    event.preventDefault();

    const message = input.value.trim();

    if (!message || isLoading) return;

    isLoading = true;
    sendButton.disabled = true;

    // Felhasználói üzenet megjelenítése
    addMessage('user', message);

    input.value = '';

    // Várakozási állapot
    const loading = addMessage(
        'assistant',
        'Gondolkodás'
    );

    loading.classList.add('typing');

    try {

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: message
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log('Reply:', data.reply);
        console.log('Image length:', data.image?.length);

        loading.remove();

// AI válasz megjelenítése
        const messageElement = await typeMessage(data.reply, 15);

// Kamerakép megjelenítése
        if (data.image) {

            const bubble = messageElement.querySelector('.message-bubble');

            const img = document.createElement('img');

            img.src = `data:image/jpeg;base64,${data.image}`;
            img.alt = 'Camera snapshot';

            img.style.display = 'block';
            img.style.maxWidth = '100%';
            img.style.borderRadius = '8px';
            img.style.marginTop = '12px';

            img.onload = scrollToBottom;

            bubble.appendChild(img);

            scrollToBottom();
        }

    } catch (error) {

        loading.remove();

        addMessage(
            'assistant',
            'Sorry, something went wrong.'
        );

        console.error(error);

    } finally {

        isLoading = false;
        sendButton.disabled = false;
        input.focus();

    }

});
