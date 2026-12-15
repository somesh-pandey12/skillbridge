const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const resumeController = require('../controllers/resumeController');
const { aiLimiter, uploadLimiter } = require('../middleware/rateLimiter');

router.post(
  '/upload',
  auth,
  uploadLimiter,
  upload.single('resume'),
  resumeController.uploadResume,
);

router.post('/skill-gap', auth, aiLimiter, resumeController.getSkillGap);
router.post('/analyze-text', auth, aiLimiter, resumeController.analyzeText);

router.get('/:id', auth, resumeController.getResumeById);
router.get('/', auth, resumeController.getAllResumes);

module.exports = router;
