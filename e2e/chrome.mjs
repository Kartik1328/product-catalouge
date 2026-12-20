// Where Chrome lives. Override with CHROME_PATH (e.g. in CI).
const DEFAULTS = {
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  linux: "/usr/bin/google-chrome",
  win32: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
};
export const CHROME_PATH = process.env.CHROME_PATH ?? DEFAULTS[process.platform];

// Hosted CI runners (GitHub Actions on Ubuntu) can't use Chrome's sandbox.
export const LAUNCH_OPTIONS = {
  executablePath: CHROME_PATH,
  headless: true,
  args: process.env.CI ? ["--no-sandbox"] : [],
};
