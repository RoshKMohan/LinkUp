/* LINKUP: one copy of the app per page, even if the loader had to fall back while an update was still arriving */
if (window.__LINKUP_RUNNING) return;
window.__LINKUP_RUNNING = true;
