let pendingWriteChain = Promise.resolve();

function createRequestId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `req-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.removeAll(() => {
        chrome.contextMenus.create({
            id: "open-in-offshoot-sidepanel",
            title: "Open in Offshoot",
            contexts: ["link", "image", "video"]
        });
        chrome.contextMenus.create({
            id: "search-in-offshoot-sidepanel",
            title: "Search in Offshoot",
            contexts: ["selection"]
        });
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    // Prefer linkUrl, fallback to srcUrl (for images/videos)
    let url = info.linkUrl || info.srcUrl;

    // Handle Search
    if (info.menuItemId === "search-in-offshoot-sidepanel") {
        // Use Google search for the selected text
        url = `https://www.google.com/search?q=${encodeURIComponent(info.selectionText)}`;
    }

    if (!url) return;

    // If 'tab' is undefined or has an ID of -1, the context menu was triggered
    // from a non-tab context such as the side panel itself.
    if (!tab || tab.id === -1) {
        chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
            if (tabs && tabs.length > 0) {
                openInSidePanel(tabs[0], url, true); // true = skip side panel open (already open)
            }
        });
    } else {
        openInSidePanel(tab, url, false);
    }
});

function enqueuePendingUrl(tabId, url) {
    const entry = {
        id: createRequestId(),
        url: url,
        tabId: tabId
    };

    pendingWriteChain = pendingWriteChain
        .then(async () => {
            const result = await chrome.storage.session.get(['pendingSidePanelUrls']);
            const urls = Array.isArray(result.pendingSidePanelUrls) ? result.pendingSidePanelUrls : [];
            urls.push(entry);
            await chrome.storage.session.set({ pendingSidePanelUrls: urls });
        })
        .catch((err) => {
            console.error("Could not persist pending side panel URL:", err);
        });

    return pendingWriteChain;
}

function openInSidePanel(tab, url, skipOpen = false) {
    // 1. Enable and open side panel exclusively for this specific tab.
    // CRITICAL: chrome.sidePanel.open() MUST be called synchronously (do not await setOptions)
    // to satisfy Chrome's user gesture requirement.
    if (!skipOpen) {
        chrome.sidePanel.setOptions({
            tabId: tab.id,
            path: 'sidepanel.html',
            enabled: true
        });
        chrome.sidePanel.open({ tabId: tab.id }).catch((err) => {
            console.error("Could not open side panel for tab:", tab.id, err);
        });
    }

    // 2. Always persist the request first so a cold-starting side panel picks it up
    // either on initial read or via chrome.storage.onChanged.
    enqueuePendingUrl(tab.id, url);
}
