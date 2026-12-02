import { start, route } from './lib/router.js';
import { describe } from './lib/api.js';
import { home } from './views/home.js';
import { bank } from './views/bank.js';
import { host } from './views/host.js';
import { stage } from './views/stage.js';
import { play, playSearch } from './views/play.js';
import { search } from './views/search.js';
import { studio } from './views/studio.js';
import { settings } from './views/settings.js';
import { notFound } from './views/misc.js';

route('/', home);
route('/bank/:slug', bank);
route('/host/:slug/:tier', host);
route('/stage/:slug/:tier', stage);
route('/play/search', playSearch);
route('/play/:slug/:tier', play);
route('/search', search);
route('/studio', studio);
route('/settings', settings);

const net = document.getElementById('net');
const sync = () => { net.hidden = navigator.onLine; };
addEventListener('online', sync);
addEventListener('offline', sync);
sync();

start({ into: document.getElementById('view'), notFound, describe });

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(() => {});
