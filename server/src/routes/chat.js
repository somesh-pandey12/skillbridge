const router = require('express').Router();
const auth = require('../middleware/auth');
const axios = require('../config/ai');
const { aiLimiter } = require('../middleware/rateLimiter');

function explain(error, res) {
  const status = error.response?.status;
  const detail = error.response?.data?.detail;
  let message = 'AI service unreachable. Check port 8000 and AI_SERVICE_URL.';
  if (status === 401 || status === 403) {
    message = 'AI service rejected the server. Match AI_SERVICE_KEY in both .env files.';
  } else if (status === 404) {
    message = 'AI route missing. AI_SERVICE_URL must not end in /api.';
  } else if (status) {
    message = typeof detail === 'string' ? detail : 'Check the FastAPI logs.';
  } else if (error.code === 'ECONNABORTED') {
    message = 'AI service timed out. Retry shortly.';
  }
  console.warn('AI request failed', status || error.code);
  return res.status(status === 429 ? 429 : 503).json({message});
}

router.post('/somu', auth, aiLimiter, async (req, res) => {
  try {
    const { message, history } = req.body;
    const aiResponse = await axios.post(
      `/api/chat`,
      { message, history },
      { timeout: 120000 },
    );
    res.json({ reply: aiResponse.data.reply });
  } catch (err) {
    return explain(err, res);
  }
});

router.post('/interview-questions', auth, aiLimiter, async (req, res) => {
  try {
    const { company, level, skills, role, missing } = req.body;
    const aiResponse = await axios.post(
      `/api/interview-questions`,
      { company, level, skills, role, missing },
      { timeout: 90000 },
    );
    res.json(aiResponse.data);
  } catch (err) {
    return explain(err, res);
  }
});

router.post('/interview-feedback', auth, aiLimiter, async (req, res) => {
  try {
    const { question, answer, company } = req.body;
    const aiResponse = await axios.post(
      `/api/interview-feedback`,
      { question, answer, company },
      { timeout: 90000 },
    );
    res.json(aiResponse.data);
  } catch (err) {
    return explain(err, res);
  }
});

router.post('/cover-letter', auth, aiLimiter, async (req, res) => {
  try {
    const aiResponse = await axios.post(`/api/cover-letter`, req.body, {
      timeout: 90000,
    });
    res.json(aiResponse.data);
  } catch (err) {
    return explain(err, res);
  }
});

module.exports = router;
