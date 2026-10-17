/* =====================================================================
   BLOQUE 13 — recursos generados con Higgsfield: texturas reales y
   modelos 3D (GLB) convertidos al sombreado del juego.
   ASSET_DATA lo define assets_data.js (puede no existir: entonces se usa
   lo dibujado por código).
   ===================================================================== */
const MODELS = {};
const TEX_TILE = { concrete: 1.8, terrazo: 1.4, gotele: 0.7, zocalo: 1.0, parquet: 1.3, wallpaper: 1.0, wallpaper2: 0.9, ceiling: 2.0, step: 0.9, tile: 0.9 };

function b64ToBuf(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }

async function loadAssets() {
  if (typeof ASSET_DATA === 'undefined') return;
  // texturas: sustituyen a las dibujadas por código con la misma clave
  const jobs = Object.entries(ASSET_DATA.tex || {}).map(async ([key, uri]) => {
    try {
      const im = await loadImg(uri);
      const t = new THREE.Texture(im);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
      if (!['wood', 'note', 'elevator', 'metaldoor', 'meters', 'cardboard', 'crt', 'nightview', 'painting', 'photo', 'mirrorface'].includes(key)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      t.needsUpdate = true; T[key] = t;
    } catch (e) { console.warn('textura', key, e); }
  });
  // modelos
  const loader = THREE.GLTFLoader ? new THREE.GLTFLoader() : null;
  if (loader) for (const [key, b64] of Object.entries(ASSET_DATA.glb || {})) {
    jobs.push(new Promise((res) => {
      try { loader.parse(b64ToBuf(b64), '', (g) => { MODELS[key] = g; res(); }, (e) => { console.warn('modelo', key, e); res(); }); }
      catch (e) { console.warn('modelo', key, e); res(); }
    }));
  }
  await Promise.all(jobs);
}
function applyTileOverrides() {
  if (typeof ASSET_DATA === 'undefined') return;
  for (const k of Object.keys(TEX_TILE)) if (ASSET_DATA.tex && ASSET_DATA.tex[k] && M[k]) M[k].userData.tile = TEX_TILE[k];
}

/* ---------- material del juego con huesos (para la portera animada) ---------- */
const PS1_VERT_SKIN = `
#include <skinning_pars_vertex>
uniform vec2 uSnap;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUvP; varying vec2 vUvA; varying float vW; varying float vDepth;
void main(){
  vec3 transformed = vec3(position);
  vec3 objectNormal = vec3(normal);
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed,1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vec4 mv = viewMatrix * wp;
  vec4 cp = projectionMatrix * mv;
  if (cp.w > 0.0) { cp.xy = floor(cp.xy / cp.w * uSnap + 0.5) / uSnap * cp.w; }
  vUvP = uv; vUvA = uv * cp.w; vW = cp.w;
  vDepth = -mv.z;
  gl_Position = cp;
}`;
function ps1MatFrom(srcMat, skinned, side) {
  const map = (srcMat && srcMat.map) || T.white;
  const col = srcMat && srcMat.color ? srcMat.color.getHex() : 0xffffff;
  const m = ps1Mat(map, { color: srcMat && srcMat.map ? 0xffffff : col, side: side !== undefined ? side : THREE.FrontSide });
  if (skinned) { m.vertexShader = PS1_VERT_SKIN; m.skinning = true; m.needsUpdate = true; }
  return m;
}
function convertModel(root, skinned, side) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(mm => ps1MatFrom(mm, o.isSkinnedMesh, side)) : ps1MatFrom(o.material, o.isSkinnedMesh, side);
    o.frustumCulled = false;
  });
  return root;
}

/* ---------- colocar un mueble dentro de una caja ---------- */
// front: hacia dónde mira el frontal del mueble ('+z','-z','+x','-x'); el modelo mira a +z
const YAW_OF = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
function placeModel(key, x0, x1, y0, y1, z0, z1, front = '+z', opts = {}) {
  const g = MODELS[key]; if (!g) return null;
  const obj = convertModel(g.scene.clone(true));
  const wrap = new THREE.Group(); const inner = new THREE.Group(); inner.add(obj); wrap.add(inner);
  let yaw = YAW_OF[front] || 0;
  // tamaño del modelo en su orientación original
  const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(new V3()), ctr = bb.getCenter(new V3());
  obj.position.set(-ctr.x, -bb.min.y, -ctr.z);
  let w = x1 - x0, d = z1 - z0;
  const swap = Math.abs(Math.sin(yaw)) > 0.5;      // girado 90º: el ancho del modelo va en z
  let mx = swap ? d : w, mz = swap ? w : d;
  if (opts.alignLong && (sz.x >= sz.z) !== (mx >= mz)) { yaw += Math.PI / 2; [mx, mz] = [mz, mx]; }
  inner.scale.set(mx / Math.max(sz.x, 1e-3), (y1 - y0) / Math.max(sz.y, 1e-3), mz / Math.max(sz.z, 1e-3));
  inner.rotation.y = 0; wrap.rotation.y = yaw;
  wrap.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
  scene.add(wrap);
  return wrap;
}
