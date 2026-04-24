# Configuracion del asistente de WhatsApp

Este proyecto ahora tiene dos partes:

- la pagina web con el asistente visual
- un backend con webhook para responder mensajes de WhatsApp automaticamente

## Requisitos

- Node.js 18 o superior
- Una cuenta de WhatsApp Business Platform / Cloud API
- Un token de acceso, `phone_number_id` y `app_secret` de Meta

## Variables de entorno

Copia `.env.example` a `.env` y completa estos valores:

- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_APP_SECRET`

## Como correrlo

```bash
npm install
npm start
```

## Como conectar WhatsApp

1. Publica el servidor en una URL HTTPS.
2. En Meta, configura el webhook apuntando a `https://tu-dominio/webhook`.
3. Usa el mismo valor de `WHATSAPP_VERIFY_TOKEN` para la verificacion.
4. Suscribe el webhook al evento `messages`.

## Que responde

El bot responde preguntas sobre:

- horario
- productos
- ubicacion
- billar
- contacto
- combos sugeridos

Tambien respeta el horario del negocio:

- lunes a sabado
- 2:00 p. m. a 10:00 p. m.

Fuera de ese horario, puede dejar un mensaje automatico de atencion no disponible.
