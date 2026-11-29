// This script runs in all frames (including cross-origin ones) via manifest.json "all_frames: true"
// It allows the extension's side panel or main content script to trigger navigation
// and intercepts external / new-tab links so they open in a new Overlink tab.

const EXTENSION_ORIGIN = `chrome-extension://${chrome.runtime.id}`;
let isOverlayFrame = false;
try {
    isOverlayFrame = window !== window.top && window.name === 'overlink-overlay-frame';
} catch (e) {}

function isSidePanelFrame() {
    try {
        return (
            window !== window.top &&
            window.location.ancestorOrigins &&
            Array.from(window.location.ancestorOrigins).includes(EXTENSION_ORIGIN)
        );
    } catch (e) {
        return false;
    }
}

function getOverlinkHostType() {
    if (isSidePanelFrame()) return 'sidepanel';
    if (isOverlayFrame) return 'overlay';
    return null;
}

function resolveTargetUrl(rawUrl) {
    let parsed;
    try {
        parsed = new URL(rawUrl, window.location.href);
    } catch (e) {
        return null;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
    }

    // Unwrap Google /url?q=... redirect links so external destinations are recognized
    if (
        (parsed.hostname === 'google.com' || parsed.hostname.endsWith('.google.com')) &&
        parsed.pathname === '/url'
    ) {
        const redirected = parsed.searchParams.get('q') || parsed.searchParams.get('url');
        if (redirected) {
            try {
                const unwrapped = new URL(redirected);
                if (unwrapped.protocol === 'http:' || unwrapped.protocol === 'https:') {
                    return unwrapped;
                }
            } catch (e) {}
        }
    }

    return parsed;
}

function openInOverlinkTab(url) {
    const hostType = getOverlinkHostType();
    if (!hostType) return false;

    if (hostType === 'sidepanel') {
        chrome.runtime.sendMessage({
            action: 'openSidePanelTab',
            linkUrl: url
        }).catch(() => {});
        return true;
    }

    if (hostType === 'overlay') {
        window.top.postMessage({
            action: 'overlink-open-tab',
            url: url
        }, '*');
        return true;
    }

    return false;
}

function handleLinkEvent(event, isAuxClick) {
    if (event.defaultPrevented) return;
    if (isAuxClick && event.button !== 1) return;
    if (!isAuxClick && event.button !== 0) return;

    if (!getOverlinkHostType()) return;

    const target = event.target instanceof Element ? event.target : null;
    const link = target ? target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download')) return;

    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#')) return;

    const resolved = resolveTargetUrl(link.href);
    if (!resolved) return;

    const targetAttr = (link.getAttribute('target') || '').toLowerCase();
    const opensNewTab =
        targetAttr === '_blank' ||
        targetAttr === '_new' ||
        event.metaKey ||
        event.ctrlKey ||
        isAuxClick;
    const isExternal = resolved.hostname !== window.location.hostname;

    if (!opensNewTab && !isExternal) return;

    if (openInOverlinkTab(resolved.href)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }
}

document.addEventListener('click', (e) => handleLinkEvent(e, false), true);
document.addEventListener('auxclick', (e) => handleLinkEvent(e, true), true);

document.addEventListener('overlink-window-open', (e) => {
    if (!getOverlinkHostType()) return;
    const rawUrl = e.detail && e.detail.url;
    if (!rawUrl) return;

    const resolved = resolveTargetUrl(rawUrl);
    if (!resolved) return;

    if (openInOverlinkTab(resolved.href)) {
        e.preventDefault();
    }
});

window.addEventListener('message', (event) => {
    if (event.data === 'overlink-back') {
        history.back();
    } else if (event.data === 'overlink-forward') {
        history.forward();
    } else if (event.data && event.data.action === 'overlink-search') {
        // window.find(aString, aCaseSensitive, aBackwards, aWrapAround, aWholeWord, aSearchInFrames, aShowDialog)
        window.find(event.data.query, false, event.data.backwards, true);
    } else if (event.data && event.data.action === 'overlink-init-overlay-frame') {
        if (window !== window.top) {
            isOverlayFrame = true;
        }
    }
});
