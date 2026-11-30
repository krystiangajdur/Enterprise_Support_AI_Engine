const chatForm = document.getElementById("chatForm");
const questionInput = document.getElementById("questionInput");
const chatMessages = document.getElementById("chatMessages");
const sendBtn = document.getElementById("sendBtn");
const customerSelect = document.getElementById("customerSelect");

function appendMessage(role, text) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "You" : "AI";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = text;

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  chatMessages.appendChild(wrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  return wrapper;
}

function appendTyping() {
  const typingEl = appendMessage("bot", "Piszę odpowiedź...");
  typingEl.querySelector(".message-bubble").classList.add("typing");
  return typingEl;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const question = questionInput.value.trim();
  const customerId = customerSelect.value;

  if (!question) return;

  appendMessage("user", question);
  questionInput.value = "";
  sendBtn.disabled = true;

  const typingMessage = appendTyping();

  try {
    // Uwaga:
    // Jeśli w Twoim backendzie body ma inne pola niż "question" i "customer_id",
    // to tutaj trzeba dopasować nazwę kluczy do obecnego API.
    const response = await fetch("/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        question: question,
        customer_id: customerId
      })
    });

    const data = await response.json();

    typingMessage.remove();

    const answer =
      data.answer ||
      data.response ||
      data.message ||
      "Brak odpowiedzi z backendu.";

    appendMessage("bot", answer);
  } catch (error) {
    typingMessage.remove();
    appendMessage("bot", "Wystąpił błąd podczas komunikacji z backendem.");
    console.error(error);
  } finally {
    sendBtn.disabled = false;
    questionInput.focus();
  }
});