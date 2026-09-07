const fs = require('fs');
const path = require('path');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;

console.log("Testing bundle evaluation in JSDOM...");

const bundlePath = path.join(__dirname, '../loloit/dist/public/assets');
const files = fs.readdirSync(bundlePath);
const jsFile = files.find(f => f.endsWith('.js'));
const cssFile = files.find(f => f.endsWith('.css'));

console.log("JS Bundle:", jsFile);

const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/beauty",
  runScripts: "dangerously",
  resources: "usable"
});

const { window } = dom;

let errorOccurred = false;
window.addEventListener('error', (event) => {
  console.error("Window error event captured:", event.error ? event.error.stack || event.error : event.message);
  errorOccurred = true;
});

const jsContent = fs.readFileSync(path.join(bundlePath, jsFile), 'utf-8');

try {
  window.eval(jsContent);
  console.log("Bundle evaluated successfully in JSDOM!");
  setTimeout(() => {
    const rootHtml = window.document.getElementById('root').innerHTML;
    console.log("Root HTML snippet (first 300 chars):", rootHtml.slice(0, 300));
    if (rootHtml.includes("Valami hiba történt") || rootHtml.includes("A nézet frissítése folyamatban")) {
      console.error("ERROR: Error boundary fallback text detected in root!");
    } else {
      console.log("SUCCESS: No error boundary fallback text found!");
    }
  }, 1000);
} catch (e) {
  console.error("Evaluation error:", e);
}
