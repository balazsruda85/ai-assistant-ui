    const express = require('express');
    const path = require('path');


    const CAMERA_AGENT_URL =
        process.env.CAMERA_AGENT_URL || 'http://localhost:8888';


    const tools = [
        {
            type: 'function',
            function: {
                name: 'get_current_electricity',
                description: 'Read the current electricity meter reading in kWh.',
                parameters: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            }
        },
        {
            type: 'function',
            function: {
                name: 'capture_balcony',
                description: 'Take a current picture of the balcony.',
                parameters: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            }
        }
    ];

    const app = express();

    const PORT = process.env.PORT || 8080;

    const OLLAMA_URL =
        process.env.OLLAMA_URL || 'http://localhost:11434';

    const OLLAMA_MODEL =
        process.env.OLLAMA_MODEL || 'qwen2.5:7b';

    const toolRegistry = {
        get_current_electricity: getCurrentElectricity,
        capture_balcony: captureBalcony
    };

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

    async function captureBalcony() {

        const response = await fetch(
            `${CAMERA_AGENT_URL}/api/v1/snapshot`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    camera: 'balcony'
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Camera Agent HTTP ${response.status}`);
        }

        return await response.json();
    }

    async function getCurrentElectricity() {

        const response = await fetch(
            `${CAMERA_AGENT_URL}/api/v1/get_current_electricity`
        );

        if (!response.ok) {
            throw new Error(`Camera Agent HTTP ${response.status}`);
        }

        return await response.json();
    }



    app.post('/api/chat', async (req, res) => {

        const { message } = req.body;

        if (typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                error: 'Message is required'
            });
        }

        console.log('Received message:', message);

        try {

            const messages = [
                {
                    role: 'system',
                    content: 'A home-ai-assistant. Egy barátságos, magyar nyelvű otthoni AI-asszisztens vagy.'
                },
                {
                    role: 'user',
                    content: message
                }
            ];

            const response = await fetch(
                `${OLLAMA_URL}/api/chat`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: OLLAMA_MODEL,
                        messages: messages,
                        tools: tools,
                        stream: false
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Ollama HTTP ${response.status}`);
            }

            const data = await response.json();

            console.log(JSON.stringify(data, null, 2));
            let toolResult = null;

            if (data.message.tool_calls?.length > 0) {

                for (const toolCall of data.message.tool_calls) {

                    const toolName = toolCall.function.name;

                    console.log('Selected tool:', toolName);

                    if (!Object.hasOwn(toolRegistry, toolName)) {
                        throw new Error(`Unknown tool: ${toolName}`);
                    }

                    const result = await toolRegistry[toolName]();

                    toolResult = result;

                    console.log('Tool result:', {
                        ...result,
                        image: result.image ? '[Base64 image]' : undefined,
                        data: result.data ? '[Base64 data]' : undefined
                    });
                }
            }

            if (toolResult) {
                res.json({
                    reply: toolResult.answer || 'Elkészült a kamerakép.',
                    result: toolResult.result ?? null,
                    image: toolResult.image || toolResult.data || null
                });
            } else {
                res.json({
                    reply: data.message.content

            });
            }


        } catch (error) {

            console.error('Ollama error:', error);

            res.status(502).json({
                error: 'Ollama is unavailable'
            });

        }

    });

    app.listen(PORT, () => {
        console.log(`home-ai-assistant is running on port ${PORT}`);
        console.log(`Ollama URL: ${OLLAMA_URL}`);
        console.log(`Model: ${OLLAMA_MODEL}`);
    });