(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.AsadosLaElviraBot = factory();
}(typeof self !== "undefined" ? self : this, function () {
  const BUSINESS_HOURS = {
    openMinute: 14 * 60,
    closeMinute: 22 * 60,
  };

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function getBogotaSnapshot(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Bogota",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const mapped = {};

    for (const part of parts) {
      if (part.type !== "literal") {
        mapped[part.type] = part.value;
      }
    }

    return {
      weekday: (mapped.weekday || "").slice(0, 3).toLowerCase(),
      hour: Number(mapped.hour || 0),
      minute: Number(mapped.minute || 0),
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

  function getBusinessStatusText(date = new Date()) {
    return isBusinessOpen(date)
      ? "Abierto ahora - responde automaticamente"
      : "Fuera de horario - deja tu mensaje";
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

  function composeResponse(rawInput, date = new Date()) {
    const query = normalizeText(rawInput);
    const openNow = isBusinessOpen(date);

    switch (detectIntent(query)) {
      case "greeting":
        return openNow
          ? "Hola, bienvenido a Asados La Elvira. Estamos atendiendo ahora y puedo ayudarte con horario, productos, ubicacion, billar o contacto."
          : "Hola, gracias por escribir a Asados La Elvira. En este momento estamos fuera del horario de atencion, pero puedo dejarte la informacion del negocio.";

      case "hours":
        return [
          "Atendemos de lunes a sabado, de 2:00 p. m. a 10:00 p. m.",
          openNow
            ? "En este momento estamos abiertos."
            : "Ahora estamos cerrados, pero puedes dejar tu mensaje y te orientamos.",
        ].join("\n");

      case "location":
        return [
          "La direccion del negocio es VC4V+44 Santa Barbara, Antioquia.",
          "Tambien puedes usar el boton de Como llegar o abrir el mapa integrado en la pagina.",
        ].join("\n");

      case "billar":
        return [
          "Si, tenemos una mesa de billar en el segundo piso.",
          "Es un espacio pensado para compartir y pasar un buen rato despues de comer.",
        ].join("\n");

      case "products":
        return [
          "Ofrecemos hamburguesas, salchipapas, chuzos, carne asada y butifarras.",
          "Tambien hay paquetes de mecatos, gaseosas, confites, cerveza, aguardiente, ron y micheladas.",
        ].join("\n");

      case "drinks":
        return [
          "En bebidas y licoreria tenemos gaseosas, cerveza, aguardiente, ron y micheladas.",
          "Si quieres, tambien te puedo recomendar un pedido completo.",
        ].join("\n");

      case "snacks":
        return [
          "Para picar tenemos mecatos, paquetes y confites.",
          "Son ideales para acompanar la bebida o la espera del pedido.",
        ].join("\n");

      case "pricing":
        return [
          "En esta version de la pagina no deje precios fijos porque pueden cambiar.",
          "Si quieres precios actualizados, escribe por WhatsApp al 3233320426.",
        ].join("\n");

      case "contact":
        return [
          "Puedes escribir por WhatsApp al 3233320426.",
          "Tambien esta el telefono 3135642066 y el boton de como llegar al mapa.",
        ].join("\n");

      case "combo":
        return [
          "Te recomiendo este combo segun la ocasion:",
          "- antojo rapido: salchipapa + gaseosa + mecatos",
          "- para compartir: butifarras + chuzos + cerveza",
          "- plan completo: carne asada + michelada + billar",
        ].join("\n");

      default:
        return openNow
          ? "Puedo ayudarte ahora mismo con horario, productos, ubicacion, billar y contacto."
          : "Aunque estamos fuera de horario, igual puedo orientarte con la informacion del negocio.";
    }
  }

  return {
    BUSINESS_HOURS,
    normalizeText,
    getBogotaSnapshot,
    isBusinessOpen,
    getBusinessStatusText,
    detectIntent,
    composeResponse,
  };
}));
