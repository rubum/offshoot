<h1 style="display: flex; align-items: center; gap: 12px;">
  <img src="icon48.png" alt="Offshoot Icon" width="48" height="48" />
  Offshoot
</h1>

Offshoot is a browser extension for Chrome and Brave that opens links, images, videos, and searches in Chrome's native Side Panel with tab-isolated sessions, keeping you anchored in your current tab.

## Features

*   **Context Menu Integration**: Right-click links, images, videos, or highlight text to open them in the Side Panel instantly.
*   **Context-Aware Side Panel**: Uses Chrome's native Side Panel with **Tab-Isolated Sessions**, remembering which Offshoot tabs belong to each browser tab and swapping them automatically as you switch tabs.
*   **Nested Context Menus**: Right-click links or highlight text *inside* an Offshoot tab to recursively open a new Offshoot tab.
*   **History Navigation**: Navigate back and forward within Offshoot tabs via dedicated history controls powered by cross-origin message passing.
*   **Smart Tab Titles**: Tabs display the URL path and search query instead of just the domain for better context.
*   **Frame Restriction Bypass**: Uses `declarativeNetRequest` to strip restrictive headers (`X-Frame-Options` and `Content-Security-Policy`) so sites like Google Search load inside the panel.

## Installation (Developer Mode)

Since this extension modifies response headers to allow framing, it is installed manually via Developer Mode.

1.  Download or clone this repository to your local machine.
2.  Open your browser and navigate to `chrome://extensions/` (Chrome) or `brave://extensions/` (Brave).
3.  Enable **Developer mode** in the top right corner.
4.  Click **Load unpacked** in the top left.
5.  Select the directory containing this project's files (`manifest.json`, etc.).
6.  Offshoot is now installed and ready to use!

## Usage

1.  Navigate to any standard webpage.
2.  **For Links/Media:** Right-click a link, image, or video and select **"Open in Offshoot"**.
3.  **For Text Search:** Highlight any text, right-click, and select **"Search in Offshoot"**.
4.  Opening multiple links stacks them as tabs inside the Side Panel for that browser tab.
