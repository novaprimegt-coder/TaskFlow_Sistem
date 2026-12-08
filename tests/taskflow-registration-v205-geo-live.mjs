import assert from 'node:assert/strict';
// Query the CI runner's own network; never a real TaskFlow customer's IP.
// Do not print IP, coordinates, network or location.
const r=await fetch('https://get.geojs.io/v1/ip/geo.json',{signal:AbortSignal.timeout(15000),cache:'no-store'});
assert.ok(r.ok,'Proveedor regional HTTP '+r.status);
const data=await r.json();
assert.ok(/^[A-Z]{2}$/.test(data.country_code||'')&&!['XX','ZZ'].includes(data.country_code),'País no disponible');
assert.ok(typeof data.region==='string'&&data.region.trim()&&data.region.length<=100&&!/^(unknown|undefined|null)$/i.test(data.region),'Región no disponible');
assert.ok(r.headers.get('access-control-allow-origin')==='*','CORS no disponible');
console.log('OK: proveedor alternativo devuelve país/región y permite acceso web. La precisión del usuario final no queda acreditada.');
