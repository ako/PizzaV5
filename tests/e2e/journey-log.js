// Writes one line per test for `mxcli report tests` (coverage); only active when that command runs the suite.
const fs = require('fs');
module.exports = class {
  constructor() { this.file = process.env.MXCLI_JOURNEY_LOG; }
  printsToStdio() { return false; }
  onTestEnd(test, result) {
    if (!this.file) return;
    fs.appendFileSync(this.file, JSON.stringify({
      journey: test.parent.title.replace(/\.spec\.js$/, ''), step: test.title, start: result.startTime.toISOString(),
      end: new Date(result.startTime.getTime() + result.duration).toISOString(), status: result.status === 'passed' ? 'passed' : 'failed', checks: [test.title],
    }) + '\n');
  }
};
