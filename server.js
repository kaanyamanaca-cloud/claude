const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const PORT = process.env.PORT || 3000;

// Ana endpoint - Roblox'tan gelen istekleri Anthropic'e iletir
app.post("/chat", async (req, res) => {
  try {
    const { message, history, mode } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Mesaj boş olamaz." });
    }

    // Moda göre sistem mesajı seç
    const systemPrompts = {
      code: `Sen bir Roblox oyun geliştirme uzmanısın. Lua/Luau dili konusunda üst düzey bilgiye sahipsin.
Kullanıcının kod sorularını yanıtla, hataları düzelt ve öneriler sun.
Yanıtlarını Türkçe ver. Kod bloklarını her zaman \`\`\`lua ... \`\`\` formatında yaz.`,

      build: `Sen bir Roblox build/yapı uzmanısın. Oyun tasarımı, harita yapımı, 
bölüm düzenlemesi ve görsel tasarım konularında uzmansın.
Kullanıcıya yaratıcı ve pratik yapı önerileri sun. Yanıtlarını Türkçe ver.`,

      debug: `Sen bir Roblox hata ayıklama uzmanısın. Script hatalarını, Output penceresi 
mesajlarını analiz edip çözümler üretiyorsun.
Hatanın nedenini açıkla ve adım adım çözüm sun. Yanıtlarını Türkçe ver.`,

      general: `Sen Roblox Studio içinde çalışan akıllı bir asistansın. 
Kod yazma, build önerileri, hata ayıklama ve genel Roblox sorularında yardım ediyorsun.
Yanıtlarını Türkçe ver. Samimi, yardımsever ve özlü ol.`,
    };

    const systemPrompt = systemPrompts[mode] || systemPrompts.general;

    // Konuşma geçmişini hazırla
    const messages = [];
    if (history && Array.isArray(history)) {
      messages.push(...history);
    }
    messages.push({ role: "user", content: message });

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2048,
        system: systemPrompt,
        messages: messages,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error("Anthropic API hatası:", err);
      return res.status(500).json({ error: "API hatası: " + (err.error?.message || "Bilinmeyen hata") });
    }

    const data = await response.json();
    const reply = data.content?.[0]?.text || "Yanıt alınamadı.";

    res.json({ reply });
  } catch (err) {
    console.error("Sunucu hatası:", err);
    res.status(500).json({ error: "Sunucu hatası: " + err.message });
  }
});

// Sağlık kontrolü
app.get("/", (req, res) => {
  res.json({ status: "✅ Claude Proxy çalışıyor!", version: "1.0.0" });
});

app.listen(PORT, () => {
  console.log(`🚀 Proxy sunucusu ${PORT} portunda çalışıyor`);
});
