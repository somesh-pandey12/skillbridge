const router = require('express').Router();
const auth = require('../middleware/auth');
const jobController = require('../controllers/jobController');

router.get('/profiles/:id', auth, async (req, res) => {
  const resume = await require('../models/Resume').findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!resume) return res.sendStatus(404);
  const custom = process.env.JOB_SOURCE === 'mongo';
  const jobs = custom
    ? await require('../models/Job').find({}).lean()
    : undefined;
  res.json({
    source: custom ? 'Saved roles' : 'Sample roles',
    items: require('../config/profiles').rank(resume.parsedSkills, jobs),
  });
});
router.get('/', auth, jobController.getAllJobs);
router.get('/matched/:resumeId', auth, jobController.getMatchedJobs);

// Get single job
router.get('/:id', auth, jobController.getJobById);

module.exports = router;
