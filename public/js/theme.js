// Runs before first paint so a saved theme never flashes the wrong colours.
try { var t = localStorage.getItem('learno:theme'); if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); } catch (e) {}
