const express = require('express');
const path = require('path');

const app = express();

const PORT = process.env.PORT || 8080;

const OLLAMA_URL =
    process.env.OLLAMA_URL || 'http://localhost:11434';

const OLLAMA_MODEL =
    process.env.OLLAMA_MODEL || 'qwen2.5:7b';

app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'UP',
        service: 'ai-assistant-ui',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

app.post('/api/chat', async (req, res) => {

    const { message } = req.body;

    if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
            error: 'Message is required'
        });
    }

    console.log('Received message:', message);

    try {

        const response = await fetch(
            `${OLLAMA_URL}/api/generate`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: OLLAMA_MODEL,
                    prompt: message,
                    system: 'A neved hazAI. Egy barátságos, magyar nyelvű otthoni AI-asszisztens vagy.',
                    stream: false
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Ollama HTTP ${response.status}`);
        }

        const data = await response.json();

        console.log('AI response:', data.response);

        res.json({
            reply: data.response
        });

    } catch (error) {

        console.error('Ollama error:', error);

        res.status(502).json({
            error: 'Ollama is unavailable'
        });

    }

});

app.listen(PORT, () => {
    console.log(`hazAI is running on port ${PORT}`);
    console.log(`Ollama URL: ${OLLAMA_URL}`);
    console.log(`Model: ${OLLAMA_MODEL}`);
});