"use strict";

const chatForm = document.getElementById("chatForm");
const questionInput = document.getElementById("questionInput");
const chatMessages = document.getElementById("chatMessages");
const sendBtn = document.getElementById("sendBtn");
const customerSelect = document.getElementById("customerSelect");
const headerBotIcon = document.getElementById("headerBotIcon");

const SUGGESTIONS = [
  "Jaki status ma zamówienie 120?",
  "Ile mam dni na zwrot?",
  "Jak długo trwa dostawa?"
];

// Statyczne ikony SVG tworzymy z zaufanych, stałych danych.
// Nigdy nie wstawiamy odpowiedzi modelu jako HTML.
const ICONS = {
  bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M9.8 3h4.4M4 13H2m20 0h-2"/><circle cx="9" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1" fill="currentColor" stroke="none"/><path d="M9 17h6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.7-4.3 3.2-6.5 7.5-6.5s6.8 2.2 7.5 6.5"/></svg>'
};

headerBotIcon.innerHTML = ICONS.bot;

let sessionId = newSessionId();
let busy = false;

function newSessionId() {
  return crypto.randomUUID();
}

// Bezpieczne renderowanie zwykłego tekstu i prostych pogrubień **tekst**.
function renderText(target, text) {
  target.replaceChildren();
  String(text).split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      const strong = document.createElement("strong");
      strong.textContent = part.slice(2, -2);
      target.appendChild(strong);
    } else if (part) {
      target.appendChild(document.createTextNode(part));
    }
  });
}

function addMessage(role, text, additionalClass = "") {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role} ${additionalClass}`.trim();

  const avatar = document.createElement("span");
  avatar.className = `message-avatar ${role}-avatar`;
  avatar.setAttribute("aria-hidden", "true");
  avatar.innerHTML = ICONS[role === "user" ? "user" : "bot"];

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  renderText(bubble, text);
  wrapper.append(avatar, bubble);
  chatMessages.appendChild(wrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return wrapper;
}

function showWelcome() {
  chatMessages.replaceChildren();
  const welcome = document.createElement("div");
  welcome.className = "welcome";

  const symbol = document.createElement("div");
  symbol.className = "welcome-symbol";
  symbol.innerHTML = ICONS.bot;

  const heading = document.createElement("h2");
  heading.textContent = "Cześć! W czym mogę pomóc?";
  const description = document.createElement("p");
  description.textContent = "Sprawdzę status zamówienia lub odpowiem na pytanie dotyczące regulaminu sklepu.";

  const chips = document.createElement("div");
  chips.className = "suggestions";
  SUGGESTIONS.forEach((question) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "suggestion";
    chip.textContent = question;
    chip.addEventListener("click", () => sendQuestion(question));
    chips.appendChild(chip);
  });

  welcome.append(symbol, heading, description, chips);
  chatMessages.appendChild(welcome);
}

async function sendQuestion(question) {
  question = question.trim();
  if (!question || busy) return;

  if (question.length > 500) {
    addMessage("bot", "Pytanie może mieć maksymalnie 500 znaków.", "error");
    return;
  }

  chatMessages.querySelector(".welcome")?.remove();
  const customerId = customerSelect.value;
  const currentSessionId = sessionId;
  busy = true;
  sendBtn.disabled = true;
  customerSelect.disabled = true;
  addMessage("user", question);
  questionInput.value = "";
  const pending = addMessage("bot", "Piszę odpowiedź…", "pending");
  const bubble = pending.querySelector(".message-bubble");

  try {
    const response = await fetch("/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Customer-Id": customerId
      },
      body: JSON.stringify({ question, session_id: currentSessionId })
    });

    if (!response.ok) {
      const messages = {
        401: "Nie wybrano klienta. Wybierz klienta demonstracyjnego.",
        422: "Pytanie jest niepoprawne lub przekracza limit 500 znaków.",
        429: "Zbyt wiele zapytań. Spróbuj ponownie za chwilę.",
        503: "Asystent jest chwilowo niedostępny. Spróbuj ponownie później."
      };
      throw new Error(messages[response.status] || `Błąd serwera (HTTP ${response.status}).`);
    }

    const data = await response.json();
    if (typeof data.answer !== "string") {
      throw new Error("Serwer zwrócił odpowiedź w nieoczekiwanym formacie.");
    }
    renderText(bubble, data.answer);
  } catch (error) {
    renderText(bubble, error instanceof TypeError
      ? "Nie udało się połączyć z serwerem. Sprawdź, czy API działa."
      : error.message);
    pending.classList.add("error");
    console.error("Chat request failed:", error);
  } finally {
    pending.classList.remove("pending");
    busy = false;
    sendBtn.disabled = false;
    customerSelect.disabled = false;
    questionInput.focus();
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendQuestion(questionInput.value);
});

customerSelect.addEventListener("change", () => {
  sessionId = newSessionId();
  showWelcome();
  questionInput.focus();
});

showWelcome();
