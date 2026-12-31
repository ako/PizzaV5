// The app must be running (./mxcli run --local -p GitPizza.mpr). BASE_URL overrides its address.
const { defineConfig } = require('playwright/test');
const size = (width, height) => ({ viewport: { width, height }, contextOptions: { reducedMotion: 'reduce' } });
// runs with one worker: --project=alone --workers=1
const ALONE = ['071', '095', '247', '265', '270', '273'].map(n => `us-${n}.spec.js`);
module.exports = defineConfig({
  testDir: '.',
  timeout: 45_000,
  workers: 3,
  fullyParallel: true,
  reporter: [['list'], ['./journey-log.js']],
  outputDir: '../../.mxcli/e2e-results',
  snapshotPathTemplate: 'reference/{projectName}/{arg}{ext}',
  expect: { timeout: 10_000, toHaveScreenshot: { threshold: 0.2, animations: 'disabled', caret: 'hide', scale: 'css' } },
  use: { baseURL: process.env.BASE_URL || 'http://127.0.0.1:8080', actionTimeout: 10_000, screenshot: 'only-on-failure', locale: 'en-US' },
  projects: [
    // these change the stock, the traffic or all demo data for a moment, or time a courier: no other test may run at the same time
    { name: 'alone', testMatch: ALONE, use: { viewport: { width: 1440, height: 900 } } },
    { name: 'journeys', testMatch: ['us-*.spec.js', 'journey-*.spec.js'], testIgnore: ALONE, use: { viewport: { width: 1440, height: 900 } } },
    // needs an app that runs ten times as fast: --constant Simulation.SpeedFactor=10 (see README.md)
    { name: 'speed', testMatch: 'speed.spec.js', timeout: 100_000, use: { viewport: { width: 1440, height: 900 } } },
    { name: 'desktop', testMatch: 'pixel.spec.js', use: size(1440, 900) },
    { name: 'tablet', testMatch: 'pixel.spec.js', use: size(820, 1180) },
    { name: 'phone', testMatch: 'pixel.spec.js', use: size(390, 844) },
  ],
});
