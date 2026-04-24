const filterButtons = document.querySelectorAll(".filter-btn");
const cards = document.querySelectorAll(".menu-card");
const faqItems = document.querySelectorAll(".faq-item");

const assistantPanel = document.getElementById("assistantPanel");
const assistantFab = document.querySelector(".assistant-fab");
const assistantClose = document.querySelector(".assistant-close");
const assistantMessages = document.getElementById("assistantMessages");
const assistantForm = document.getElementById("assistantForm");
const assistantInput = document.getElementById("assistantInput");
const assistantStatus = document.getElementById("assistantStatus");
const assistantOpenTriggers = document.querySelectorAll("[data-open-assistant]");
const assistantChips = document.querySelectorAll(".assistant-chip");

const BUSINESS_HOURS = {
  openMinute: 14 * 60,
  closeMinute: 22 * 60,
};

let assistantInitialized = false;

function normalizeText(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getBogotaSnapshot(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

  return {
    weekday: (map.weekday || "").slice(0, 3).toLowerCase(),
    hour: Number(map.hour || 0),
    minute: Number(map.minute || 0),
  };
}

function isBusinessOpen(date = new Date()) {
  const { weekday, hour, minute } = getBogotaSnapshot(date);
  const workingDays = ["mon", "tue", "wed", "thu", "fri", "sat"];
  const totalMinutes = hour * 60 + minute;

  return workingDays.includes(weekday)
    && totalMinutes >= BUSINESS_HOURS.openMinute
    && totalMinutes <= BUSINESS_HOURS.closeMinute;
}

function getBusinessStatusText() {
  return isBusinessOpen()
    ? "Abierto ahora - responde automáticamente"
    : "Fuera de horario - deja tu mensaje";
}

function getGreeting() {
  if (isBusinessOpen()) {
    return [
      "Hola, soy el asistente automático de Asados La Elvira.",
      "Estamos atendiendo ahora y puedo ayudarte con productos, horario, ubicación, billar o contacto.",
      "Si quieres, escribe por ejemplo: '¿Qué venden?' o '¿Dónde queda?'",
    ].join("\n");
  }

  return [
    "Hola, soy el asistente automático de Asados La Elvira.",
    "En este momento estamos fuera del horario de atención, pero igual puedo orientarte.",
    "Atendemos de lunes a sábado, de 2:00 p. m. a 10:00 p. m.",
  ].join("\n");
}

function appendMessage(text, role = "bot", isTyping = false) {
  const bubble = document.createElement("div");
  bubble.className = `assistant-bubble ${role}${isTyping ? " typing" : ""}`;
  bubble.textContent = text;
  assistantMessages.appendChild(bubble);
  assistantMessages.scrollTop = assistantMessages.scrollHeight;
  return bubble;
}

function renderGreetingIfNeeded() {
  if (assistantInitialized) {
    return;
  }

  appendMessage(getGreeting(), "bot");
  assistantInitialized = true;
}

function updateAssistantStatus() {
  if (!assistantStatus) {
    return;
  }

  assistantStatus.textContent = getBusinessStatusText();
}

function openAssistant() {
  assistantPanel.classList.add("is-open");
  assistantPanel.setAttribute("aria-hidden", "false");
  assistantFab.setAttribute("aria-expanded", "true");
  renderGreetingIfNeeded();
  updateAssistantStatus();
  window.setTimeout(() => assistantInput?.focus(), 50);
}

function closeAssistant() {
  assistantPanel.classList.remove("is-open");
  assistantPanel.setAttribute("aria-hidden", "true");
  assistantFab.setAttribute("aria-expanded", "false");
  assistantFab.focus();
}

function detectIntent(query) {
  const rules = [
    { name: "greeting", terms: ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches"] },
    { name: "hours", terms: ["horario", "hora", "abren", "abierto", "cierran", "atienden", "atencion"] },
    { name: "location", terms: ["ubicacion", "direccion", "donde queda", "como llegar", "maps", "mapa"] },
    { name: "billar", terms: ["billar", "mesa", "segundo piso", "pool"] },
    { name: "products", terms: ["venden", "productos", "menu", "comida", "comidas", "carta", "ofrecen"] },
    { name: "drinks", terms: ["gaseosa", "bebidas", "cerveza", "ron", "aguardiente", "michelada", "trago"] },
    { name: "snacks", terms: ["mekatos", "confites", "snacks", "paquetes"] },
    { name: "pricing", terms: ["precio", "precios", "cuesta", "vale", "valor"] },
    { name: "contact", terms: ["whatsapp", "telefono", "contacto", "llamar", "numero"] },
    { name: "combo", terms: ["combo", "recomiendas", "recomendado", "pedir", "antojo"] },
  ];

  let winner = "fallback";
  let bestScore = 0;

  for (const rule of rules) {
    const score = rule.terms.reduce((count, term) => count + (query.includes(term) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      winner = rule.name;
    }
  }

  return winner;
}

function composeResponse(rawInput) {
  const query = normalizeText(rawInput.trim());
  const openNow = isBusinessOpen();
  const openingLine = openNow
    ? "Estamos abiertos ahora mismo."
    : "En este momento estamos fuera de horario, pero te dejo la información igual.";

  const sharedHelp = [
    "Puedo ayudarte con:",
    "- horario",
    "- dirección y cómo llegar",
    "- productos del negocio",
    "- mesa de billar",
    "- contacto por WhatsApp o teléfono",
  ].join("\n");

  switch (detectIntent(query)) {
    case "greeting":
      return `${openNow ? "¡Hola! Bienvenido a Asados La Elvira." : "¡Hola! Gracias por escribir a Asados La Elvira."}\n${openingLine}\n${sharedHelp}`;

    case "hours":
      return [
        "Atendemos de lunes a sábado, de 2:00 p. m. a 10:00 p. m.",
        openNow
          ? "En este momento estamos abiertos."
          : "Ahora estamos cerrados, pero puedes dejar tu mensaje y te orientamos.",
      ].join("\n");

    case "location":
      return [
        "La dirección del negocio es VC4V+44 Santa Bárbara, Antioquia.",
        "También puedes usar el botón de Cómo llegar o abrir el mapa integrado en la página.",
      ].join("\n");

    case "billar":
      return [
        "Sí, tenemos una mesa de billar en el segundo piso.",
        "Es un espacio pensado para compartir y pasar un buen rato después de comer.",
      ].join("\n");

    case "products":
      return [
        "Ofrecemos hamburguesas, salchipapas, chuzos, carne asada y butifarras.",
        "También hay paquetes de mecatos, gaseosas, confites, cerveza, aguardiente, ron y micheladas.",
      ].join("\n");

    case "drinks":
      return [
        "En bebidas y licorería tenemos gaseosas, cerveza, aguardiente, ron y micheladas.",
        "Si quieres, también te puedo recomendar un pedido completo.",
      ].join("\n");

    case "snacks":
      return [
        "Para picar tenemos mecatos, paquetes y confites.",
        "Son ideales para acompañar la bebida o la espera del pedido.",
      ].join("\n");

    case "pricing":
      return [
        "En esta versión de la página no dejé precios fijos porque pueden cambiar.",
        "Si quieres precios actualizados, escribe por WhatsApp al 3233320426.",
      ].join("\n");

    case "contact":
      return [
        "Puedes escribir por WhatsApp al 3233320426.",
        "También está el teléfono 3135642066 y el botón de cómo llegar al mapa.",
      ].join("\n");

    case "combo":
      return [
        "Te recomiendo este combo según la ocasión:",
        "- antojo rápido: salchipapa + gaseosa + mecatos",
        "- para compartir: butifarras + chuzos + cerveza",
        "- plan completo: carne asada + michelada + billar",
      ].join("\n");

    default:
      return [
        openNow
          ? "Puedo ayudarte ahora mismo con horario, productos, ubicación, billar y contacto."
          : "Aunque estamos fuera de horario, igual puedo orientarte con la información del negocio.",
        "Si prefieres, también puedes tocar una sugerencia rápida abajo.",
      ].join("\n");
  }
}

function sendMessage(text) {
  const cleaned = text.trim();
  if (!cleaned) {
    return;
  }

  appendMessage(cleaned, "user");
  assistantInput.value = "";

  const typingBubble = appendMessage("Escribiendo...", "bot", true);

  window.setTimeout(() => {
    typingBubble.remove();
    appendMessage(composeResponse(cleaned), "bot");
  }, 450);
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    cards.forEach((card) => {
      const match = filter === "all" || card.dataset.category === filter;
      card.hidden = !match;
    });
  });
});

cards.forEach((card) => {
  card.hidden = false;
});

faqItems.forEach((item) => {
  const button = item.querySelector(".faq-question");
  const answer = item.querySelector(".faq-answer");

  button.addEventListener("click", () => {
    const isOpen = item.classList.contains("is-open");

    faqItems.forEach((otherItem) => {
      otherItem.classList.remove("is-open");
      const otherButton = otherItem.querySelector(".faq-question");
      const otherAnswer = otherItem.querySelector(".faq-answer");
      otherButton.setAttribute("aria-expanded", "false");
      otherAnswer.hidden = true;
    });

    if (!isOpen) {
      item.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
      answer.hidden = false;
    }
  });
});

assistantFab.addEventListener("click", openAssistant);
assistantClose.addEventListener("click", closeAssistant);
assistantOpenTriggers.forEach((trigger) => {
  trigger.addEventListener("click", openAssistant);
});

assistantChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    openAssistant();
    sendMessage(chip.dataset.prompt);
  });
});

assistantForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(assistantInput.value);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && assistantPanel.classList.contains("is-open")) {
    closeAssistant();
  }
});

updateAssistantStatus();
window.setInterval(updateAssistantStatus, 60_000);

