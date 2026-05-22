const { chromium } = require('playwright');

async function run() {
  // Connect to the Chrome browser you already opened manually
  const browser = await chromium.connectOverCDP('http://localhost:9222');

  // Get the first browser context and the active page/tab
  const context = browser.contexts()[0];
  const page = context.pages()[0];

  console.log(`Successfully attached! Current page title is: ${await page.title()}`);

  // ---- YOUR AUTOMATION STARTS HERE ----
  // Example: 
  // await page.locator('.some-selector').click();

  // Cleanly disconnect the script without closing your actual Chrome window
  await browser.close();
}

run().catch(console.error);