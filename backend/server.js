import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/ask', async (req, res) => {
  const { question, subject } = req.body;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return res.status(500).json({
      error: 'Ключ GEMINI_API_KEY не найден в файле backend/.env'
    });
  }

  if (!question) {
    return res.status(400).json({ error: 'Введите вопрос' });
  }

  const systemInstruction = `Ты — школьный ИИ-помощник частной школы «Азия-Старт». Текущий предмет: ${subject}. Отвечай понятно, структурированно и по делу для учеников 7–9 классов. Используй списки и подзаголовки. Все математические и физические формулы оформляй в формате LaTeX: одиночные формулы в $...$, а важные вынесенные формулы на отдельной строке в $$...$$.`;

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            {
              parts: [{ text: question }]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Ошибка API');
    }

    const answer =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Не удалось получить ответ.';
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});