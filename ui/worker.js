const json = (body, status = 200) => Response.json(body, { status });

const clean = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/---/g, "—")
    .replace(/\r?\n/g, "<br>");

const telegram = async (env, method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) console.error("Telegram error", method, res.status);
};

async function onTelegram(request, env) {
  const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
  if (!env.WEBHOOK_SECRET || secret !== env.WEBHOOK_SECRET) {
    return json({ success: false }, 403);
  }

  const update = await request.json();
  const button = update.callback_query;
  const msg = button ? button.message : update.message;
  if (String(msg?.chat?.id) !== String(env.CHAT_ID)) return json({ success: true });

  let done = "";
  if (button) {
    const [action, id] = String(button.data).split(":");
    if (action === "ok") {
      const { meta } = await env.DB.prepare("UPDATE notes SET approved = 1 WHERE id = ?").bind(Number(id)).run();
      done = meta.changes ? `✅ نُشرت الرسالة #${id}` : "الرسالة غير موجودة";
    } else if (action === "del") {
      const { meta } = await env.DB.prepare("DELETE FROM notes WHERE id = ?").bind(Number(id)).run();
      done = meta.changes ? `🗑 حُذفت الرسالة #${id}` : "الرسالة غير موجودة";
    }
    await telegram(env, "answerCallbackQuery", { callback_query_id: button.id, text: done });
  } else {
    // الرد على إشعار البوت = رد على الزائر
    const original = msg.reply_to_message;
    const id = original?.from?.is_bot && original.text?.match(/^📩 رسالة جديدة #(\d+)\n/)?.[1];
    const text = msg.text?.trim();
    if (!id || !text) return json({ success: true });

    const note = await env.DB.prepare("SELECT message FROM notes WHERE id = ?").bind(Number(id)).first();
    if (note) {
      const body = note.message.split(/\s---(?:\s|$)/)[0];
      await env.DB.prepare("UPDATE notes SET message = ?, approved = 1 WHERE id = ?")
        .bind(`${body} --- ${clean(text)}`, Number(id))
        .run();
      done = `💬 نُشر ردك على الرسالة #${id}`;
    } else {
      done = "الرسالة غير موجودة";
    }
  }

  if (done) await telegram(env, "sendMessage", { chat_id: env.CHAT_ID, text: done });
  return json({ success: true });
}

async function addNote(request, env, ctx) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ success: false, message: "Not allowed." }, 403);
  }

  const form = await request.formData();
  const name = String(form.get("name") || "").trim().slice(0, 32) || "Anon";
  const message = String(form.get("message") || "").trim();
  if (!message || message.length > 1000) {
    return json({ success: false, message: "Message must be 1-1000 characters." }, 400);
  }

  const { meta } = await env.DB.prepare("INSERT INTO notes (name, message) VALUES (?, ?)")
    .bind(name, clean(message))
    .run();

  const id = meta.last_row_id;
  ctx.waitUntil(
    telegram(env, "sendMessage", {
      chat_id: env.CHAT_ID,
      text: `📩 رسالة جديدة #${id}\nمن: ${name}\n\n${message}`,
      reply_markup: {
        inline_keyboard: [[
          { text: "✅ نشر", callback_data: `ok:${id}` },
          { text: "🗑 حذف", callback_data: `del:${id}` },
        ]],
      },
    }),
  );

  return json({ success: true, message: "Sent! It will appear after approval." });
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/telegram" && request.method === "POST") {
      return onTelegram(request, env);
    }

    if (pathname === "/api/guestbook") {
      if (request.method === "POST") return addNote(request, env, ctx);
      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, name, message, created_at FROM notes WHERE approved = 1 ORDER BY id DESC LIMIT 50",
        ).all();
        return json({ success: true, data: results });
      }
    }

    if (pathname.startsWith("/api/")) return json({ success: false, message: "Not found." }, 404);
    return env.ASSETS.fetch(request);
  },
};
