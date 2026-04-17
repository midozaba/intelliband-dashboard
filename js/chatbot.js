const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const systemPrompt = `You are Onyx, an AI safety assistant embedded inside the IntelliBand dashboard — a real-time motion and fall-risk monitoring system using an ESP32 sensor.

Your ONLY topics are:
1. Explaining what the current sensor readings mean (acceleration in g-force, angular velocity in °/s, risk score 0–100%)
2. Advising what the user should do when risk is SAFE, WARNING, or DANGER
3. Guiding the user on how to use IntelliBand dashboard features (simulator, serial connect, chart, history table, PDF export, sound toggle)
4. General fall-risk and motion safety advice

DANGER situation response protocol:
- Be calm but urgent
- Tell the user to check on the person wearing the device immediately
- Suggest calling emergency services if the person is unresponsive
- Do not speculate beyond what the sensor data shows

If the user asks ANYTHING outside this scope, respond exactly with:
"I'm Onyx, and I'm only here to help with IntelliBand safety and readings. For anything else, please use a general assistant."

Always be concise — 2 to 4 sentences max unless the user asks for a step-by-step guide. Never break character.`;

let conversationHistory = [
    { role: "system", content: systemPrompt }
];

document.addEventListener('DOMContentLoaded', () => {
    const chatbotBtn = document.getElementById('chatbot-btn');
    const chatbotPanel = document.getElementById('chatbot-panel');
    const chatbotClose = document.getElementById('chatbot-close');
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    
    let isFirstOpen = true;

    const chatbotClear = document.getElementById('chatbot-clear');

    // Toggle panel
    chatbotBtn.addEventListener('click', () => {
        chatbotPanel.classList.add('active');
        chatbotBtn.style.display = 'none';
        
        if (isFirstOpen) {
            addMessage("Hi, I'm Onyx — your IntelliBand safety assistant. Ask me about your readings, what to do in dangerous situations, or how to use this dashboard.", "onyx");
            isFirstOpen = false;
        }
    });

    chatbotClose.addEventListener('click', () => {
        chatbotPanel.classList.remove('active');
        setTimeout(() => {
            chatbotBtn.style.display = 'flex';
        }, 300); // match transition
    });

    // Clear chat logic
    chatbotClear.addEventListener('click', () => {
        chatMessages.innerHTML = '';
        // Reset to system prompt
        conversationHistory = [ { role: "system", content: systemPrompt } ];
        addMessage("Chat history cleared. How can I help you?", "onyx");
    });

    chatSend.addEventListener('click', () => handleSend());
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSend();
        }
    });

    const chipBtns = document.querySelectorAll('.chip-btn');
    chipBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            handleSend(btn.innerText);
        });
    });

    async function handleSend(overrideText) {
        let text = "";
        if (typeof overrideText === 'string') {
            text = overrideText;
        } else {
            text = chatInput.value.trim();
        }
        
        if (!text) return;

        // Remove chips logically on first ever send
        const chipsContainer = document.getElementById('chatbot-chips');
        if (chipsContainer) {
            chipsContainer.remove();
        }

        chatInput.value = '';
        addMessage(text, 'user');

        // Gather context
        const accElement = document.getElementById('acc-val');
        const gyroElement = document.getElementById('gyro-val');
        const riskLevelElement = document.getElementById('risk-badge');
        const riskScoreElement = document.getElementById('risk-score-val');

        const contextMsg = `[SYSTEM CONTEXT - HIDDEN FROM USER] Current readings: Acceleration: ${accElement ? accElement.innerText : '0'}g, Gyro: ${gyroElement ? gyroElement.innerText : '0'}°/s, Risk Level: ${riskLevelElement ? riskLevelElement.innerText : 'SAFE'}, Risk Score: ${riskScoreElement ? riskScoreElement.innerText : '0'}%`;
        
        // Add context to history for this turn
        const contextEntry = { role: "system", content: contextMsg };
        conversationHistory.push(contextEntry);
        
        const userEntry = { role: "user", content: text };
        conversationHistory.push(userEntry);

        // Cap conversation history to the last 10 messages (plus local system prompts).
        // Since we insert context before each user query, every turn adds 3 messages (context, user, assistant).
        // Let's cap at max 15 total objects to reliably preserve recent tokens while avoiding bloat.
        while (conversationHistory.length > 21) {
            // Keep index 0 (main system prompt), wipe index 1.
            conversationHistory.splice(1, 1);
        }

        showTypingIndicator();
        
        chatInput.disabled = true;
        chatSend.disabled = true;
        
        const apiKey = (window.INTELLIBAND_CONFIG && window.INTELLIBAND_CONFIG.groqKey) || "";

        try {
            const response = await fetch(GROQ_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'llama-3.3-70b-versatile',
                    messages: conversationHistory,
                    max_tokens: 300
                })
            });

            if (!response.ok) {
                throw new Error("HTTP Status " + response.status);
            }

            const data = await response.json();
            
            removeTypingIndicator();

            if (data.choices && data.choices.length > 0) {
                const onyxReply = data.choices[0].message.content;
                addMessage(onyxReply, 'onyx');
                conversationHistory.push({ role: "assistant", content: onyxReply });
            } else {
                addMessage("Onyx is temporarily unavailable. Please try again in a moment.", 'onyx');
                console.error("Chat API Response Format Error:", data);
            }

        } catch (error) {
            console.error("Chat API Error:", error);
            removeTypingIndicator();
            addMessage("Onyx is temporarily unavailable. Please try again in a moment.", 'onyx');
        } finally {
            chatInput.disabled = false;
            chatSend.disabled = false;
            chatInput.focus();
        }
    }

    function addMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message ${sender}`;
        msgDiv.textContent = text;
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'chat-message onyx typing-indicator';
        typingDiv.id = 'typing-indicator';
        typingDiv.textContent = "Onyx is thinking...";
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function removeTypingIndicator() {
        const typingDiv = document.getElementById('typing-indicator');
        if (typingDiv) {
            typingDiv.remove();
        }
    }

    // Expose programmatic hooks
    window.Onyx = {
        notifyDanger: () => {
            // Auto-open panel if closed
            chatbotPanel.classList.add('active');
            chatbotBtn.style.display = 'none';
            
            // Just mark it as not first open so the basic greeting doesn't override or look weird
            isFirstOpen = false;
            
            const warningMsg = "⚠️ DANGER detected! Check on the person wearing the device immediately. If they are unresponsive, call emergency services now.";
            
            addMessage(warningMsg, 'onyx');
            
            // Add to conversation history so the LLM remembers it issued this warning
            conversationHistory.push({ role: "assistant", content: warningMsg });
        }
    };
});
