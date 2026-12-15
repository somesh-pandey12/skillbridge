const axios = require('../config/ai');
const FormData = require('form-data');
const Resume = require('../models/Resume');

// ─── PDF Upload ───
exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const aiResponse = await axios.post(`/api/parse-resume`, formData, {
      headers: formData.getHeaders(),
      timeout: 120000,
    });

    const resume = await Resume.create({
      userId: req.user._id,
      originalText: aiResponse.data.originalText || '',
      parsedSkills: aiResponse.data.parsedSkills || [],
      experience: aiResponse.data.experience || [],
      education: aiResponse.data.education || [],
      vectorId: aiResponse.data.vectorId || '',
      matchingJobs: aiResponse.data.matchingJobs || [],
      skillGapAnalysis: [],
    });

    res.json({
      _id: resume._id,
      createdAt: resume.createdAt,
      parsedSkills: resume.parsedSkills,
      experience: resume.experience,
      education: resume.education,
      matchingJobs: resume.matchingJobs,
      skillGapAnalysis: resume.skillGapAnalysis,
    });
  } catch (err) {
    console.error('Resume upload error:', err.message);
    if (err.code === 'ECONNREFUSED') {
      return res
        .status(503)
        .json({ message: 'AI service not running. Please start it first.' });
    }
    if (err.response?.data?.detail) {
      return res
        .status(err.response.status === 503 ? 503 : 422)
        .json({
          message:
            typeof err.response.data.detail === 'string'
              ? err.response.data.detail
              : 'Please check your file.',
        });
    }
    res.status(500).json({ message: 'Analysis failed. Please retry.' });
  }
};
exports.getSkillGap = async (req, res) => {
  try {
    const { candidateSkills, jobRequirements } = req.body;
    const aiResponse = await axios.post(
      `/api/skill-gap`,
      { candidateSkills, jobRequirements },
      { timeout: 90000 },
    );
    res.json(aiResponse.data);
  } catch (err) {
    res.status(500).json({ message: 'Analysis failed. Please retry.' });
  }
};
exports.analyzeText = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length < 30) {
      return res
        .status(400)
        .json({ message: 'Please speak more about your experience!' });
    }

    const aiResponse = await axios.post(
      `/api/analyze-text`,
      { text },
      { timeout: 120000 },
    );

    const resume = await Resume.create({
      userId: req.user._id,
      originalText: '',
      parsedSkills: aiResponse.data.parsedSkills || [],
      experience: aiResponse.data.experience || [],
      education: aiResponse.data.education || [],
      vectorId: aiResponse.data.vectorId || '',
      matchingJobs: aiResponse.data.matchingJobs || [],
      skillGapAnalysis: [],
    });

    res.json({
      _id: resume._id,
      createdAt: resume.createdAt,
      parsedSkills: resume.parsedSkills,
      experience: resume.experience,
      education: resume.education,
      matchingJobs: resume.matchingJobs,
      skillGapAnalysis: resume.skillGapAnalysis,
    });
  } catch (err) {
    console.error('Voice analyze error:', err.message);
    if (err.code === 'ECONNREFUSED') {
      return res
        .status(503)
        .json({ message: 'AI service not running. Please start it first.' });
    }
    if (err.response?.data?.detail) {
      return res
        .status(err.response.status === 503 ? 503 : 422)
        .json({
          message:
            typeof err.response.data.detail === 'string'
              ? err.response.data.detail
              : 'Please check your file.',
        });
    }
    res.status(500).json({ message: 'Analysis failed. Please retry.' });
  }
};
exports.getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    res.json(resume);
  } catch (err) {
    res.status(500).json({ message: 'Analysis failed. Please retry.' });
  }
};
exports.getAllResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json(resumes);
  } catch (err) {
    res.status(500).json({ message: 'Analysis failed. Please retry.' });
  }
};
