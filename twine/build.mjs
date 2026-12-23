// candle.html is the story format. this wraps it the way twine wants it: node twine/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
writeFileSync(new URL('format.js', here), 'window.storyFormat(' + JSON.stringify({
  name: 'Candle', version: '1.0.0', author: 'znt', proofing: false,
  description: 'A story read by candlelight. Places: stars, dirt, crossroad, universe, cathedral, crowd, create, power, rot, over, blood, data, idle. With them: first-light, dawn, dusk, tears, hope, paint, candle-50.',
  source: readFileSync(new URL('candle.html', here), 'utf8')
}) + ');\n');
