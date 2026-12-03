
// ========================================
// DOODLE AI - CHAT APPLICATION
// ========================================

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const chatForm = document.getElementById("chatForm");
const clearBtn = document.getElementById("clearBtn");
const customInstructions = document.getElementById("customInstructions");
const suggestionButtons = document.querySelectorAll(".suggestion");

// Sidebar elements
const historyToggle = document.getElementById("historyToggle");
const historySidebar = document.getElementById("historySidebar");
const historyOverlay = document.getElementById("historyOverlay");
const closeHistoryBtn = document.getElementById("closeHistoryBtn");
const historyList = document.getElementById("historyList");

const newChatBtn = document.getElementById("newChatBtn");
const newChatTopBtn = document.getElementById("newChatTopBtn");

// Storage keys
const STORAGE_KEY = "doodleAIConversations";
const CURRENT_KEY = "doodleAICurrentConversation";
const OLD_KEY = "doodleAIChatHistory";

let conversations = [];
let currentConversationId = null;


// ========================================
// CONVERSATION MANAGEMENT
// ========================================

function getCurrentConversation() {
    return conversations.find(
        conversation => conversation.id === currentConversationId
    );
}

function saveConversations() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    localStorage.setItem(CURRENT_KEY, currentConversationId || "");
}

function createConversation() {
    const conversation = {
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        title: "New Chat",
        messages: [],
        updatedAt: new Date().toISOString()
    };

    conversations.unshift(conversation);
    currentConversationId = conversation.id;

    saveConversations();

    return conversation;
}


// ========================================
// MESSAGE MANAGEMENT
// ========================================

function addMessage(message, sender, save = true) {
    const messageElement = document.createElement("div");

    messageElement.classList.add("message", sender);
    messageElement.textContent = message;

    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;

    if (save) {
        saveHistory();
    }
}

function saveHistory() {
    const conversation = getCurrentConversation();

    if (!conversation) return;

    conversation.messages = [];

    chatBox.querySelectorAll(".message").forEach(element => {
        conversation.messages.push({
            text: element.textContent,
            sender: element.classList.contains("user")
                ? "user"
                : "assistant"
        });
    });

    const firstUserMessage = conversation.messages.find(
        message => message.sender === "user"
    );

    conversation.title = firstUserMessage
        ? firstUserMessage.text.substring(0, 35)
        : "New Chat";

    conversation.updatedAt = new Date().toISOString();

    saveConversations();
    renderHistory();
}

function displayConversation(conversation) {
    chatBox.innerHTML = "";

    conversation.messages.forEach(message => {
        addMessage(message.text, message.sender, false);
    });

    if (conversation.messages.length === 0) {
        showWelcomeMessage();
    }

    chatBox.scrollTop = chatBox.scrollHeight;
}

function showWelcomeMessage() {
    addMessage(
        "Hello! 👋 Welcome to Doodle AI. What would you like to learn today?",
        "assistant"
    );
}


// ========================================
// LOAD SAVED CONVERSATIONS
// ========================================

function loadHistory() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            const parsed = JSON.parse(saved);
            conversations = Array.isArray(parsed) ? parsed : [];
        } else {
            // Migrate messages from the previous version
            const oldMessages = localStorage.getItem(OLD_KEY);

            if (oldMessages) {
                const messages = JSON.parse(oldMessages);

                if (Array.isArray(messages) && messages.length > 0) {
                    conversations.push({
                        id: Date.now().toString(),
                        title: "Previous Conversation",
                        messages: messages,
                        updatedAt: new Date().toISOString()
                    });
                }

                localStorage.removeItem(OLD_KEY);
            }
        }

    } catch (error) {
        console.error("Unable to load conversations:", error);
        conversations = [];
    }

    // Restore the exact conversation that was last active
    const savedCurrentId = localStorage.getItem(CURRENT_KEY);

    let current = conversations.find(
        conversation => conversation.id === savedCurrentId
    );

    // Create a new conversation only if no active conversation exists
    if (!current) {
        if (conversations.length > 0) {
            current = conversations[0];
        } else {
            current = createConversation();
        }
    }

    currentConversationId = current.id;

    saveConversations();
    displayConversation(current);
    renderHistory();
}


// ========================================
// HISTORY SIDEBAR
// ========================================

function openHistorySidebar() {
    document.body.classList.add("history-open");
    historySidebar.setAttribute("aria-hidden", "false");
    historyToggle.setAttribute("aria-expanded", "true");
}

function closeHistorySidebar() {
    document.body.classList.remove("history-open");
    historySidebar.setAttribute("aria-hidden", "true");
    historyToggle.setAttribute("aria-expanded", "false");
}

historyToggle.addEventListener("click", function() {
    if (document.body.classList.contains("history-open")) {
        closeHistorySidebar();
    } else {
        openHistorySidebar();
    }
});

closeHistoryBtn.addEventListener("click", closeHistorySidebar);
historyOverlay.addEventListener("click", closeHistorySidebar);

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeHistorySidebar();
    }
});


// ========================================
// DISPLAY SAVED CHATS
// ========================================

function renderHistory() {
    historyList.innerHTML = "";

    if (conversations.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-history";
        emptyMessage.textContent = "No previous conversations yet.";

        historyList.appendChild(emptyMessage);
        return;
    }

    conversations.forEach(conversation => {
        const entry = document.createElement("div");
        entry.className = "history-entry";

        // Conversation button
        const button = document.createElement("button");
        button.type = "button";
        button.className = "history-item";

        if (conversation.id === currentConversationId) {
            button.classList.add("selected");
        }

        const title = document.createElement("span");
        title.textContent = conversation.title || "New Chat";

        const date = document.createElement("small");
        const updatedDate = new Date(conversation.updatedAt);

        date.textContent = Number.isNaN(updatedDate.getTime())
            ? ""
            : updatedDate.toLocaleString();

        button.appendChild(title);
        button.appendChild(date);

        // Open saved conversation
        button.addEventListener("click", function() {
            currentConversationId = conversation.id;

            saveConversations();
            displayConversation(conversation);
            renderHistory();
            closeHistorySidebar();

            document.getElementById("chat").scrollIntoView({
                behavior: "smooth"
            });
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-chat-button";
        deleteButton.textContent = "🗑";
        deleteButton.title = "Delete this conversation";
        deleteButton.setAttribute(
            "aria-label",
            "Delete conversation: " + (conversation.title || "New Chat")
        );

        deleteButton.addEventListener("click", function(event) {
            event.stopPropagation();
            deleteConversation(conversation.id);
        });

        entry.appendChild(button);
        entry.appendChild(deleteButton);

        historyList.appendChild(entry);
    });
}


// ========================================
// DELETE INDIVIDUAL CONVERSATION - FIXED
// ========================================

function deleteConversation(conversationId) {
    const conversation = conversations.find(
        item => item.id === conversationId
    );

    if (!conversation) return;

    const chatTitle = conversation.title || "New Chat";

    const confirmed = window.confirm(
        `Are you sure you want to delete "${chatTitle}"?\n\nThis conversation will be permanently removed.`
    );

    if (!confirmed) return;

    // Check whether the deleted chat is currently open
    const deletingCurrentChat =
        currentConversationId === conversationId;

    // Delete only the selected conversation
    conversations = conversations.filter(
        item => item.id !== conversationId
    );

    if (deletingCurrentChat) {

        // Do NOT open another saved conversation.
        // Create a completely new conversation instead.
        currentConversationId = null;

        const newConversation = createConversation();

        // Clear the previous chat from the screen
        chatBox.innerHTML = "";

        // Show the welcome message in the new conversation
        showWelcomeMessage();

        // Keep the new conversation saved and active
        saveHistory();

        // Clear the input field
        userInput.value = "";

    } else {

        // If another chat was deleted, keep the current chat open
        saveConversations();
    }

    // Update the history list
    renderHistory();

    // Close the sidebar
    closeHistorySidebar();

    // Focus the message input
    userInput.focus();

    // Move to the chat section
    document.getElementById("chat").scrollIntoView({
        behavior: "smooth"
    });
}


// ========================================
// START NEW CHAT
// ========================================

function startNewChat() {

    // Always create a completely new conversation
    const newConversation = createConversation();

    // Clear the old messages from the screen
    chatBox.innerHTML = "";

    // Display the welcome message in the new conversation
    showWelcomeMessage();

    // Update history and save the new active conversation
    saveConversations();
    renderHistory();

    // Close sidebar if it is open
    closeHistorySidebar();

    // Clear input and focus it
    userInput.value = "";
    userInput.focus();

    // Scroll to the chat section
    document.getElementById("chat").scrollIntoView({
        behavior: "smooth"
    });
}

newChatBtn.addEventListener("click", startNewChat);
newChatTopBtn.addEventListener("click", startNewChat);


// ========================================
// CLEAR CURRENT CHAT
// ========================================

clearBtn.addEventListener("click", function() {
    const conversation = getCurrentConversation();

    if (!conversation) return;

    const confirmed = window.confirm(
        "Are you sure you want to clear this conversation?"
    );

    if (!confirmed) return;

    conversation.messages = [];
    conversation.title = "New Chat";
    conversation.updatedAt = new Date().toISOString();

    chatBox.innerHTML = "";
    showWelcomeMessage();

    saveConversations();
    renderHistory();
});


// ========================================
// DEMO AI RESPONSE GENERATOR
// ========================================

function generateAIResponse(question) {
    const text = question.toLowerCase();

    if (text.includes("hello") || text.includes("hi")) {
        return "Hello! 😊 Great to see you. What shall we learn today?";
    }

    if (text.includes("your name")) {
        return "I'm Doodle AI, your friendly learning companion! 💗";
    }

    if (
        text.includes("generative ai") ||
        text.includes("what is ai")
    ) {
        return "Generative AI is a type of Artificial Intelligence that can create new content such as text, images, music and videos.";
    }

    if (text.includes("artificial intelligence")) {
        return "Artificial Intelligence is technology that helps machines perform tasks that normally require human intelligence.";
    }

    if (text.includes("python")) {
        return "Python is a beginner-friendly programming language used in web development, automation, data science and AI. 🐍";
    }

    if (text.includes("thank")) {
        return "You're welcome! Keep learning and stay curious! 🌟";
    }

    if (text.includes("help")) {
        return "Of course! Ask me about Python, Artificial Intelligence or Generative AI. 😊";
    }

    return "That's an interesting question! I'm currently a demo chatbot, so my responses are predefined rather than generated by a live AI model. 🌈";
}


// ========================================
// CUSTOM INSTRUCTIONS
// ========================================

function applyCustomInstructions(response) {
    const instruction = customInstructions.value.toLowerCase();

    if (
        instruction.includes("short") ||
        instruction.includes("brief")
    ) {
        response = response.split(" ").slice(0, 12).join(" ") + "...";
    }

    if (instruction.includes("uppercase")) {
        response = response.toUpperCase();
    }

    if (instruction.includes("friendly")) {
        response = "😊 " + response;
    }

    return response;
}


// ========================================
// SEND MESSAGE
// ========================================

function sendMessage(question) {
    question = question.trim();

    if (!question) return;

    addMessage(question, "user");

    let response = generateAIResponse(question);
    response = applyCustomInstructions(response);

    addMessage(response, "assistant");

    userInput.value = "";
    userInput.focus();
}

chatForm.addEventListener("submit", function(event) {
    event.preventDefault();
    sendMessage(userInput.value);
});


// ========================================
// QUICK SUGGESTIONS
// ========================================

suggestionButtons.forEach(button => {
    button.addEventListener("click", function() {
        sendMessage(button.dataset.question);
    });
});


// ========================================
// INITIALIZE APPLICATION
// ========================================

loadHistory();
