// Runs in the MAIN world (all_frames: true) to intercept window.open() calls
// inside Overlink frames and forward them to nav-helper.js in the isolated world.
(function () {
    if (window === window.top) return;

    const originalOpen = window.open;
    window.open = function (url, target, features) {
        // Allow popup windows with explicit dimensions (e.g. OAuth sign-in popups)
        // so window.opener communication is preserved.
        if (typeof features === 'string' && /\b(width|height)\s*=/.test(features)) {
            return originalOpen.apply(this, arguments);
        }

        if (url) {
            const event = new CustomEvent('overlink-window-open', {
                detail: { url: String(url), target: target ? String(target) : '' },
                cancelable: true
            });
            const notCancelled = document.dispatchEvent(event);
            if (!notCancelled) {
                return null;
            }
        }

        return originalOpen.apply(this, arguments);
    };
})();
