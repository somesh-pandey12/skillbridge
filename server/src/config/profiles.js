const profiles = [
  ['Flipkart', 'Frontend Engineer', 'React|JavaScript|CSS|Redux|TypeScript'],
  [
    'Razorpay',
    'Full Stack Developer',
    'React|Node.js|Express.js|MongoDB|REST APIs',
  ],
  ['Microsoft', 'Software Engineer', 'C++|DSA|TypeScript|Azure|Git'],
  ['Amazon', 'Backend Engineer', 'Java|Spring Boot|AWS|SQL|Microservices'],
  [
    'Freshworks',
    'Backend Developer',
    'Node.js|Express.js|PostgreSQL|Redis|Docker',
  ],
  ['Zoho', 'Web Developer', 'HTML|CSS|JavaScript|Git'],
  ['Accenture', 'Data Analyst', 'SQL|Python|Excel|Power BI|Pandas'],
  ['Adobe', 'ML Engineer', 'Python|Machine Learning|PyTorch|NLP|NumPy'],
  ['HCLTech', 'Cloud Engineer', 'Linux|Docker|AWS|Kubernetes|Jenkins'],
  ['Infosys', 'Python Developer', 'Python|Flask|FastAPI|SQL|REST APIs'],
  ['TCS', 'Application Developer', 'Java|SQL|Git|DSA'],
  ['Swiggy', 'Mobile Developer', 'React Native|TypeScript|REST APIs|Git'],
  ['Sarvam AI', 'AI Engineer', 'Python|RAG|LangChain|LLMs|FastAPI'],
].map(([company, title, skills]) => ({
  company,
  title,
  required_skills: skills.split('|'),
}));

function rank(skills, jobs = profiles) {
  const known = new Set(skills.map((s) => s.trim().toLowerCase()));
  return jobs
    .map((job) => {
      const required = [
        ...new Set(job.required_skills.map((s) => s.trim()).filter(Boolean)),
      ];
      const matched = required.filter((s) => known.has(s.toLowerCase()));
      return {
        company: job.company,
        role: job.title,
        matched,
        missing: required.filter((s) => !matched.includes(s)),
        score: Math.round((100 * matched.length) / (required.length || 1)),
      };
    })
    .filter((job) => job.matched.length)
    .sort((a, b) => b.score - a.score || b.matched.length - a.matched.length);
}
module.exports = { rank };
