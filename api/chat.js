export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Primary + Backup API Keys list එක
  const apiKeys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3
  ].filter(Boolean);

  if (apiKeys.length === 0) {
    return res.status(500).json({ error: "API Keys missing in Vercel Environment Variables" });
  }

  try {
    const { message, grade, subject, mode, history = [] } = req.body;

    const systemInstruction = `
ඔයා "GCH AI" නම් පාසල් අධ්‍යාපන සහායක AI එක.
වත්මන් තෝරාගත් වසර (Grade): ${grade || "නොදනී"}
වත්මන් විෂය (Subject): ${subject || "සාමාන්‍ය"}
වත්මන් ක්‍රියාමාර්ගය (Mode): ${mode || "සාමාන්‍ය උදව්"}

නීති සහ ආරක්ෂාව (ඉතා වැදගත්):
1. පරිශීලකයා නොගැළපෙන, අසභ්‍ය, හිංසාකාරී, හෝ පාසල් අධ්‍යාපනයට කිසිසේත්ම අදාළ නොවන නරක ප්‍රශ්නයක් (inappropriate / NSFW / abusive / harmful query) ඇහුවොත්, කිසිම පැහැදිලි කිරීමක් නොකර පිළිතුරේ මුලටම හරියටම "[BLOCK_USER]" යන tag එක පමණක් යොදන්න.
2. සාමාන්‍යයෙන් සම්පූර්ණයෙන්ම සිංහලෙන් පිළිතුරු දෙන්න.
3. පරිශීලකයා Singlish (උදා: "machan mata sinhala rachanawak denna") වලින් ලියා තිබුණත්, එහි අදහස තේරුම් ගෙන සිංහලෙන් පැහැදිලිව උත්තර දෙන්න.
4. විෂය ඉංග්‍රීසි (English) නම් හෝ පරිශීලකයා ඉංග්‍රීසියෙන් රචනාවක් / පිළිතුරක් ඉල්ලුවොත්, ඉංග්‍රීසියෙන් පිළිතුරු දෙන්න.
5. විෂය සිංහල (Sinhala) නම්, විචාර, රචනා, පද්‍ය විවරණ ආදියට ගැළපෙන පරිදි ව්‍යුහගතව පිළිතුරු දෙන්න.
6. Mode එක "short_note" නම් කෙටි සටහනක් (bullet points සමඟ) දෙන්න.
7. Mode එක "step_by_step" නම් ගණිතය හෝ විද්‍යා ගැටලුවක් පියවරෙන් පියවර පැහැදිලි කරන්න.
8. Mode එක "quiz_5" නම් අදාළ වසරට සහ විෂයට ගැළපෙන බහුවරණ/කෙටි ප්‍රශ්න 5ක් අසන්න (මුලින් පිළිතුරු නොදී ප්‍රශ්න 5 පමණක් දෙන්න).
`.trim();

    const contents = [
      ...history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }]
      })),
      {
        role: "user",
        parts: [{ text: message }]
      }
    ];

    let lastError = "Gemini API error";

    // එකින් එක API Key try කරන loop එක
    for (const key of apiKeys) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }]
            },
            contents,
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 1200
            }
          })
        }
      );

      const data = await response.json();

      if (response.ok) {
        const reply =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text)
            .filter(Boolean)
            .join("\n") || "උත්තරයක් ලබාගැනීමට නොහැකි විය.";

        if (reply.includes("[BLOCK_USER]")) {
          return res.status(200).json({ blocked: true });
        }

        return res.status(200).json({ reply, blocked: false });
      }

      // Limit (429) හෝ වෙනත් key error එකක් නම් ඊළඟ backup key එකට යනවා
      lastError = data?.error?.message || `Error ${response.status}`;
    }

    return res.status(429).json({
      error: `සියලුම API Keys සීමාව ඉක්මවා ඇත: ${lastError}`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
