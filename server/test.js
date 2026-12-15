const assert = require('node:assert/strict');
const { rank } = require('./src/config/profiles');
const matches = rank(['react', 'JavaScript', 'css', 'HTML', 'Git']);
assert.equal(matches[0].company, 'Zoho');
assert.equal(matches[0].score, 100);
assert.equal(matches.find((m) => m.company === 'Flipkart').score, 60);
assert.deepEqual(rank([]), []);
assert.deepEqual(
  rank(
    ['JavaScript'],
    [{ company: 'Example', title: 'Engineer', required_skills: ['Java'] }],
  ),
  [],
);
