# Playwright Hybrid Automation

## Step 1: Launch Chrome with Debugging Turned On

First, completely close Chrome. Then, open your terminal or command prompt and launch it using one of these commands:

```Bash

# Windows

start chrome.exe --remote-debugging-port=9222 --user-data-dir="C:\chrome-automation-profile"
# Mac

/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="/Users/YOUR_NAME/chrome-automation-profile"
```

Why this works: The --remote-debugging-port=9222 opens a backdoor for your JavaScript code to slip into, and --user-data-dir makes sure Chrome remembers your logins, cookies, and active sessions so you don't have to keep logging into websites manually.

Now, go to that newly opened Chrome window, navigate to your target website, and do whatever manual work or logins you need to do. Keep that tab active and open.

Step 2: Use JavaScript to Attach to that Tab
Make sure you have Node.js installed, then initialize your project and install either Playwright or Puppeteer:

```Bash
npm init -y
npm install playwright # Or: npm install puppeteer
```

Here are the code snippets for both libraries. They will look at your currently open Chrome window, grab the active tab, and take over.

Option A: Using Playwright (Recommended)
Create a file named automate.js:

```JavaScript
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
```

# Tips & tricks

Awesome! Glad to hear it connected perfectly. Now that you have the backdoor open, hybrid automation changes how you think about scripting.

Here are the best tips and tricks to make this hybrid workflow reliable, efficient, and hidden from bot-detection systems.

---

## 1. Dealing with Multiple Tabs Safely

When you navigate around manually, you’ll often open new tabs. If your script blindly targets `context.pages()[0]`, it might grab your original tab instead of the new one you are actively working on.

Use this trick to always target the **active** tab or wait for a new one to pop up:

```javascript
// Grab the last opened tab instead of the first one
const pages = context.pages();
const page = pages[pages.length - 1];

// Or, listen for a new tab to open automatically while you click manually
context.on("page", async (newPage) => {
	await newPage.waitForLoadState();
	console.log(`New tab detected: ${await newPage.title()}`);
	// Run automation specifically on this new tab
});
```

---

## 2. Stealth & Emulating Human Behavior

Because you are using your actual, daily Chrome profile, you already bypass 90% of bot detectors (like Cloudflare or Akamai) because your cookies, browser history, and canvas fingerprints look 100% human.

However, your _typing_ and _clicking_ speeds can still give you away. Avoid instant actions:

```javascript
// ❌ Don't do this (instantly fills the text box in 0 milliseconds)
await page.fill("#username", "my_secret_username");

//  Do this (simulates a human typing with realistic delays between keys)
await page
	.locator("#username")
	.pressSequentially("my_secret_username", { delay: 100 });

// ❌ Don't do this for clicks
await page.click("#submit");

//  Do this (adds a tiny random delay before clicking)
await page.waitForTimeout(Math.random() * 1000 + 500); // Wait 0.5 to 1.5 seconds
await page.click("#submit");
```

---

## 3. The "Hybrid Waiting" Pattern

In standard automation, you wait for a network request or a specific selector to load. In hybrid automation, you often need to wait for _yourself_ to finish a manual task.

Use a dynamic wait that polls the page until **you** cause a specific element to appear:

```javascript
// The script will sit completely still and wait up to 5 minutes
// for you to manually finish whatever triggers the dashboard to load.
await page.waitForSelector(".dashboard-main-content", { timeout: 300000 });

console.log("I see you completed the manual step! Taking over now...");
```

---

## 4. Injecting Visual Cues (Let the Script Talk to You)

Since you are looking at the screen while the script runs, you can make the script modify the webpage to tell you what it’s doing or give you instructions.

```javascript
// Flash an element red to show you what the script is looking at
await page.evaluate(() => {
	const element = document.querySelector("#important-dropdown");
	if (element) {
		element.style.border = "5px solid red";
		element.style.backgroundColor = "#ffcccc";
	}
});

// Drop an alert on your screen when the script needs your help
await page.evaluate(() =>
	alert("Automation paused. Please solve the puzzle, then close this alert!"),
);
```

---

## 5. Make Launcher Shortcuts

Typing that long Chrome debugging command into your terminal every single time gets annoying fast. Create a quick shortcut.

If you are using MINGW64 (Git Bash), open your `~/.bashrc` file and add an alias:

```bash
alias launch-chrome='start chrome.exe --remote-debugging-port=9222 --user-data-dir="C:\chrome-automation-profile"'

```

Now, you can just open your terminal, type `launch-chrome`, hit Enter, and your setup is ready to go.

# Some more tips :

This is the perfect use case for hybrid automation! You handle the manual part (logging in, getting past any initial security checks, navigating to the dashboard), and then your JavaScript script handles the boring, repetitive task of looping through the IDs, searching them, and saving the data.

Here is a complete, working blueprint using **Playwright** that loops through an array of IDs, searches for them, extracts the data, and saves it into a clean JSON file.

---

### Step 1: Prepare Your Workspace

Make sure you have `fs` (Node's built-in file system module) available. Your script will look like this.

Create or update your `automate.js`:

```javascript
const { chromium } = require("playwright");
const fs = require("fs");

async function run() {
	// 1. Connect to your manually opened Chrome browser
	const browser = await chromium.connectOverCDP("http://localhost:9222");
	const context = browser.contexts()[0];
	const page = context.pages()[0];

	console.log(`Attached to browser. Current tab: "${await page.title()}"`);

	// 2. The list of IDs you want to process
	const idList = ["ID-1012", "ID-1013", "ID-1014", "ID-1015"];

	// Array to hold our scraped results
	const scrapedResults = [];

	// 3. Loop through each ID
	for (const id of idList) {
		console.log(`\n👉 Processing ID: ${id}`);

		try {
			// Clear the search box, type the ID, and press Enter
			// (Replace '#search-input' with the actual CSS selector of your search box)
			const searchBox = page.locator("#search-input");
			await searchBox.click();
			await searchBox.fill(""); // Clear previous text
			await searchBox.pressSequentially(id, { delay: 100 }); // Type like a human
			await searchBox.press("Enter");

			// Wait for the specific data layout or results page to finish loading
			// (Replace '.result-container' with an element that only appears when data loads)
			await page.waitForSelector(".result-container", { timeout: 10000 });

			// Add a tiny random human-like delay so you don't look like a machine
			await page.waitForTimeout(Math.random() * 1000 + 500);

			// Extract the data from the page
			// (Replace these selectors with the actual elements containing your data)
			const extractedData = await page.evaluate(() => {
				const nameElement = document.querySelector(".profile-name");
				const statusElement = document.querySelector(".profile-status");
				const balanceElement =
					document.querySelector(".profile-balance");

				return {
					name: nameElement ? nameElement.innerText.trim() : "N/A",
					status: statusElement
						? statusElement.innerText.trim()
						: "N/A",
					balance: balanceElement
						? balanceElement.innerText.trim()
						: "N/A",
				};
			});

			// Add the ID and a timestamp to the object
			extractedData.searchedId = id;
			extractedData.timestamp = new Date().toISOString();

			console.log(
				`✅ Successfully grabbed data for ${id}:`,
				extractedData,
			);
			scrapedResults.push(extractedData);
		} catch (error) {
			console.error(`❌ Failed to process ID ${id}:`, error.message);
			// Optional: you can add a manual pause here if a CAPTCHA pops up!
			// await page.pause();
		}
	}

	// 4. Save the gathered data to a local file
	fs.writeFileSync("results.json", JSON.stringify(scrapedResults, null, 2));
	console.log("\n🎉 All done! Data saved beautifully to results.json");

	// Disconnect cleanly
	await browser.close();
}

run().catch(console.error);
```

---

### Step 2: How to run this in your hybrid workflow

1. **Launch Chrome manually** with your debugging shortcut (`launch-chrome` or the terminal command).
2. **Navigate to your target website**, log in, resolve any CAPTCHAs, and go directly to the page that has the search input box.
3. **Inspect the web elements** (Press F12) to find the right CSS selectors:

- Right-click the search input box -> Inspect -> Find its ID or Class (e.g., `#search-input` or `input[type="search"]`).
- Right-click the data text fields that appear after searching -> Inspect -> Find their class names (e.g., `.profile-name`).

4. **Update the selectors in the script code above** to match your target website.
5. **Run the script** in your MINGW64 terminal:

```bash
node automate.js

```

```

### Pro-Tip for This Exact Scenario:
If your script runs into an unexpected issue (like a pop-up, a weird slow network load, or a temporary anti-bot block) on a specific ID, you can un-comment the `await page.pause();` line inside the `catch` block.

Instead of crashing and losing all the data it already collected, the script will instantly freeze, pop open the Playwright window, and let you fix the issue manually. Once you handle it, you click "Resume", and the loop continues tracking the rest of your IDs!

```

# problem: ook. lets think an example.

i have some ids. in the webpage , there is a search option. i have to search each id and grave some data for each. & save it.

how to do that

## the solve:

This is the perfect use case for hybrid automation! You handle the manual part (logging in, getting past any initial security checks, navigating to the dashboard), and then your JavaScript script handles the boring, repetitive task of looping through the IDs, searching them, and saving the data.

Here is a complete, working blueprint using **Playwright** that loops through an array of IDs, searches for them, extracts the data, and saves it into a clean JSON file.

---

### Step 1: Prepare Your Workspace

Make sure you have `fs` (Node's built-in file system module) available. Your script will look like this.

Create or update your `automate.js`:

```javascript
const { chromium } = require("playwright");
const fs = require("fs");

async function run() {
	// 1. Connect to your manually opened Chrome browser
	const browser = await chromium.connectOverCDP("http://localhost:9222");
	const context = browser.contexts()[0];
	const page = context.pages()[0];

	console.log(`Attached to browser. Current tab: "${await page.title()}"`);

	// 2. The list of IDs you want to process
	const idList = ["ID-1012", "ID-1013", "ID-1014", "ID-1015"];

	// Array to hold our scraped results
	const scrapedResults = [];

	// 3. Loop through each ID
	for (const id of idList) {
		console.log(`\n👉 Processing ID: ${id}`);

		try {
			// Clear the search box, type the ID, and press Enter
			// (Replace '#search-input' with the actual CSS selector of your search box)
			const searchBox = page.locator("#search-input");
			await searchBox.click();
			await searchBox.fill(""); // Clear previous text
			await searchBox.pressSequentially(id, { delay: 100 }); // Type like a human
			await searchBox.press("Enter");

			// Wait for the specific data layout or results page to finish loading
			// (Replace '.result-container' with an element that only appears when data loads)
			await page.waitForSelector(".result-container", { timeout: 10000 });

			// Add a tiny random human-like delay so you don't look like a machine
			await page.waitForTimeout(Math.random() * 1000 + 500);

			// Extract the data from the page
			// (Replace these selectors with the actual elements containing your data)
			const extractedData = await page.evaluate(() => {
				const nameElement = document.querySelector(".profile-name");
				const statusElement = document.querySelector(".profile-status");
				const balanceElement =
					document.querySelector(".profile-balance");

				return {
					name: nameElement ? nameElement.innerText.trim() : "N/A",
					status: statusElement
						? statusElement.innerText.trim()
						: "N/A",
					balance: balanceElement
						? balanceElement.innerText.trim()
						: "N/A",
				};
			});

			// Add the ID and a timestamp to the object
			extractedData.searchedId = id;
			extractedData.timestamp = new Date().toISOString();

			console.log(
				`✅ Successfully grabbed data for ${id}:`,
				extractedData,
			);
			scrapedResults.push(extractedData);
		} catch (error) {
			console.error(`❌ Failed to process ID ${id}:`, error.message);
			// Optional: you can add a manual pause here if a CAPTCHA pops up!
			// await page.pause();
		}
	}

	// 4. Save the gathered data to a local file
	fs.writeFileSync("results.json", JSON.stringify(scrapedResults, null, 2));
	console.log("\n🎉 All done! Data saved beautifully to results.json");

	// Disconnect cleanly
	await browser.close();
}

run().catch(console.error);
```

---

### Step 2: How to run this in your hybrid workflow

1. **Launch Chrome manually** with your debugging shortcut (`launch-chrome` or the terminal command).
2. **Navigate to your target website**, log in, resolve any CAPTCHAs, and go directly to the page that has the search input box.
3. **Inspect the web elements** (Press F12) to find the right CSS selectors:

- Right-click the search input box -> Inspect -> Find its ID or Class (e.g., `#search-input` or `input[type="search"]`).
- Right-click the data text fields that appear after searching -> Inspect -> Find their class names (e.g., `.profile-name`).

4. **Update the selectors in the script code above** to match your target website.
5. **Run the script** in your MINGW64 terminal:

```bash
node automate.js

```

```

### Pro-Tip for This Exact Scenario:
If your script runs into an unexpected issue (like a pop-up, a weird slow network load, or a temporary anti-bot block) on a specific ID, you can un-comment the `await page.pause();` line inside the `catch` block.

Instead of crashing and losing all the data it already collected, the script will instantly freeze, pop open the Playwright window, and let you fix the issue manually. Once you handle it, you click "Resume", and the loop continues tracking the rest of your IDs!

```

# problem: yes. i like this.

after collecting the data after each search. do wiping the container text before searching

## The solve:

Wiping the container text right before hitting enter is a fantastic, highly reliable strategy for these kinds of single-page apps. It forces Playwright to wait until the page _actually updates_ with new data before it tries to read anything.

Here is how you weave that exact logic into your automation loop. Notice how we use `page.evaluate()` to blank out the text, and then `page.waitForFunction()` to block the script until the website replaces our temporary string.

### Updated Loop Code

```javascript
// ... (Your browser connection code goes here)

const idList = ["ID-1012", "ID-1013", "ID-1014", "ID-1015"];
const scrapedResults = [];

for (const id of idList) {
	console.log(`\n👉 Processing ID: ${id}`);

	try {
		const searchBox = page.locator("#search-input");
		await searchBox.click();
		await searchBox.fill("");
		await searchBox.pressSequentially(id, { delay: 100 });

		// 1. CLEAR THE CONTAINER TEXT RIGHT BEFORE SEARCHING
		// This injects a clean, unique placeholder directly into the browser DOM
		await page.evaluate(() => {
			const container = document.querySelector(".result-container");
			if (container) {
				container.innerText = "WAITING_FOR_SCRIPT_LOAD...";
			}
		});

		// 2. Trigger the search now that the UI is cleared
		await searchBox.press("Enter");

		console.log("Waiting for container content to change...");

		// 3. WAIT FOR THE PLACEHOLDER TO DISAPPEAR
		// The script pauses here until the website overwrites 'WAITING_FOR_SCRIPT_LOAD...'
		await page.waitForFunction(
			() => {
				const container = document.querySelector(".result-container");
				// Returns true only when the element exists AND its text has changed
				return (
					container &&
					container.innerText !== "WAITING_FOR_SCRIPT_LOAD..."
				);
			},
			{ timeout: 10000 },
		);

		// Add a tiny variation delay to look human
		await page.waitForTimeout(Math.random() * 600 + 400);

		// 4. READ THE FRESH DYNAMIC CONTENT
		const resultText = await page.locator(".result-container").innerText();
		const cleanText = resultText.toLowerCase();

		// 5. HANDLE "NOT FOUND" vs "ACTUAL DATA"
		if (
			cleanText.includes("not found") ||
			cleanText.includes("no records") ||
			cleanText.trim() === ""
		) {
			console.log(`ℹ️ No records found for ID: ${id}`);
			scrapedResults.push({
				searchedId: id,
				status: "Not Found",
				timestamp: new Date().toISOString(),
			});
		} else {
			// The text changed and it's not an empty error state -> parse the real data!
			const extractedData = await page.evaluate(() => {
				const nameElement = document.querySelector(".profile-name");
				const statusElement = document.querySelector(".profile-status");

				return {
					name: nameElement ? nameElement.innerText.trim() : "N/A",
					status: statusElement
						? statusElement.innerText.trim()
						: "N/A",
				};
			});

			extractedData.searchedId = id;
			extractedData.status = "Success";
			extractedData.timestamp = new Date().toISOString();

			console.log(`✅ Data grabbed for ${id}:`, extractedData);
			scrapedResults.push(extractedData);
		}
	} catch (error) {
		console.error(`❌ Error processing ID ${id}:`, error.message);
		// If the 10-second timeout hits because the app froze, pause so you can look at it
		console.log("Pausing script execution. Check the browser tab.");
		await page.pause();
	}
}

// ... (Your code to save results.json goes here)
```

### Why this specific flow is rock solid:

- **No Old Data Leaks:** Because the container text is explicitly modified to `'WAITING_FOR_SCRIPT_LOAD...'`, there is absolutely zero chance Playwright will scrape data left over from the _previous_ search loop iteration.
- **Handles Consecutive "Not Founds":** If ID `1013` is not found, the text becomes _"Not Found"_. For ID `1014`, the script blanks it out again. If `1014` is _also_ not found, the website will change it back to _"Not Found"_. Because it changed from our placeholder back to the error string, `page.waitForFunction` notices the shift and lets the script proceed correctly.
- **Failsafe Catch:** If a search takes longer than 10 seconds (maybe due to a slow network spike), it hits the `catch` block and runs `await page.pause()`. This freezes the loop right where it failed so you can manually check what went wrong without losing the data from your previous successful IDs.

# problem: ok. can i save graved data csv file?

## Solution:

Yes, saving your scraped data directly into a CSV file is a great upgrade, especially if you want to open it up in Excel or Google Sheets later.

Since you are already using Node.js, the cleanest and most robust way to handle this is by installing a highly popular, lightweight package called `json2csv`. It handles formatting, commas, quotes, and line breaks automatically so your CSV never breaks.

Here is how to set it up and plug it into your script.

### Step 1: Install the package

Run this command in your MINGW64 terminal inside your project folder:

```bash
npm install json2csv

```

### Step 2: Update your `automate.js` script

We will import the package at the top of your file, keep your exact search-and-wipe loop intact, and then convert your data to a CSV at the very end.

```javascript
const { chromium } = require("playwright");
const fs = require("fs");
// Import the Parser from json2csv
const { Parser } = require("json2csv");

async function run() {
	const browser = await chromium.connectOverCDP("http://localhost:9222");
	const context = browser.contexts()[0];
	const page = context.pages()[0];

	console.log(`Attached to browser. Current tab: "${await page.title()}"`);

	const idList = ["ID-1012", "ID-1013", "ID-1014", "ID-1015"];
	const scrapedResults = [];

	for (const id of idList) {
		console.log(`\n👉 Processing ID: ${id}`);

		try {
			const searchBox = page.locator("#search-input");
			await searchBox.click();
			await searchBox.fill("");
			await searchBox.pressSequentially(id, { delay: 100 });

			// Wipe container content before searching
			await page.evaluate(() => {
				const container = document.querySelector(".result-container");
				if (container)
					container.innerText = "WAITING_FOR_SCRIPT_LOAD...";
			});

			await searchBox.press("Enter");
			console.log("Waiting for container content to change...");

			// Wait for placeholder text to disappear
			await page.waitForFunction(
				() => {
					const container =
						document.querySelector(".result-container");
					return (
						container &&
						container.innerText !== "WAITING_FOR_SCRIPT_LOAD..."
					);
				},
				{ timeout: 10000 },
			);

			await page.waitForTimeout(Math.random() * 600 + 400);

			const resultText = await page
				.locator(".result-container")
				.innerText();
			const cleanText = resultText.toLowerCase();

			if (
				cleanText.includes("not found") ||
				cleanText.includes("no records") ||
				cleanText.trim() === ""
			) {
				console.log(`ℹ️ No records found for ID: ${id}`);
				scrapedResults.push({
					searchedId: id,
					status: "Not Found",
					name: "N/A",
					status_detail: "N/A",
					timestamp: new Date().toISOString(),
				});
			} else {
				const extractedData = await page.evaluate(() => {
					const nameElement = document.querySelector(".profile-name");
					const statusElement =
						document.querySelector(".profile-status");

					return {
						name: nameElement
							? nameElement.innerText.trim()
							: "N/A",
						status_detail: statusElement
							? statusElement.innerText.trim()
							: "N/A",
					};
				});

				extractedData.searchedId = id;
				extractedData.status = "Success";
				extractedData.timestamp = new Date().toISOString();

				console.log(`✅ Data grabbed for ${id}:`, extractedData);
				scrapedResults.push(extractedData);
			}
		} catch (error) {
			console.error(`❌ Error processing ID ${id}:`, error.message);
			console.log("Pausing script execution. Check the browser tab.");
			await page.pause();
		}
	}

	// ---- 🌟 NEW CSV SAVING LOGIC STARTS HERE 🌟 ----
	if (scrapedResults.length > 0) {
		try {
			// Define the column headers you want in your Excel sheet
			const fields = [
				"searchedId",
				"status",
				"name",
				"status_detail",
				"timestamp",
			];
			const json2csvParser = new Parser({ fields });

			// Convert our array of JSON objects into a clean CSV string
			const csvData = json2csvParser.parse(scrapedResults);

			// Save the string into a data.csv file
			fs.writeFileSync("scraped_data.csv", csvData);
			console.log(
				"\n🎉 Success! Data saved beautifully to scraped_data.csv",
			);
		} catch (err) {
			console.error("Error creating CSV file:", err);
		}
	} else {
		console.log("\n⚠️ No data collected to save.");
	}

	await browser.close();
}

run().catch(console.error);
```

### Why this is better than writing raw files:

1. **Handles Blank Rows:** Notice in the `Not Found` block, I explicitly added `name: 'N/A'` and `status_detail: 'N/A'`. Keeping the keys exactly identical across all results ensures your CSV columns line up perfectly.
2. **Auto-Escaping:** If any text on the website contains a comma (e.g., `"Doe, John"`), `json2csv` automatically wraps it in quotes (`"Doe, John"`) so Excel knows it belongs in _one_ cell, preventing your rows from shifting accidentally.
