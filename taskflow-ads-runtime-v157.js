/* Espacios y anuncios a pantalla completa de TaskFlow. */
(function () {
'use strict';

if (window.TaskFlowAdsV50) return;

const ADS_MANAGER_URL = 'https://novaprimegt-coder.github.io/TaskFlow_ADS_Manager/';
let promosEnabled = true;

const BANNER_PLACEMENTS = [
  ['tfAdBannerTimer', 'Reinicio diario y recompensas', '.wrap > .reset-countdown-card'],
  ['tfAdBannerHabitsTasks', 'Hábitos y tareas', '.wrap > .v27-habit-kpis'],
  ['tfAdBannerFooter', 'Rango global y análisis de disciplina', '.wrap > #statUnifiedStreak'],
  ['tfAdBannerRoutine', 'Progreso del protocolo', '#windowContainer.open #windowContent > .tf15-progress'],
  ['tfAdBannerMenu', 'Menú lateral', '#sideMenu.open > .quick-actions-panel'],
  ['tfAdBannerHabits', 'Hábitos', '#windowContainer.open #windowContent:is([data-tf35-view="hub-habits"],[data-tf35-view^="list-habits-"]) > :last-child', true],
  ['tfAdBannerTasks', 'Tareas', '#windowContainer.open #windowContent:is([data-tf35-view="hub-tasks"],[data-tf35-view^="list-tasks-"]) > :last-child', true]
];
const BANNER_IDS = BANNER_PLACEMENTS.map(([id]) => id);
const BANNER_CSS = `
.tf50-ad-slot {
  display: block !important;
  position: relative !important;
  width: 100% !important;
  max-width: var(--tf-ad-native-width, 1200px) !important;
  min-width: 0 !important;
  height: auto !important;
  aspect-ratio: 20 / 3 !important;
  flex: 0 0 auto !important;
  margin: 22px auto 10px !important;
  padding: 0 !important;
  overflow: visible !important;
  border: 0 !important;
  border-radius: 12px !important;
  background: #071728 !important;
  isolation: isolate;
}
.tf50-ad-slot:not(.tf50-has-ad,.tf158-has-promo,.tf50-reserved) { display: none !important; }
.tf50-ad-slot.tf50-reserved{display:grid!important;place-items:center!important;border:1px solid rgba(77,148,177,.34)!important;color:#c1d7e8!important;background:linear-gradient(125deg,#0d2239,#071728)!important;text-align:center;font:700 clamp(10px,2.8vw,14px)/1.3 system-ui,sans-serif;}
#sideMenu > .tf50-ad-slot { width: calc(100% - 24px) !important; }
.tf50-ad-slot::before {
  content: 'Publicidad';
  position: absolute;
  bottom: calc(100% + 3px);
  left: 1px;
  z-index: 1;
  padding: 2px 5px;
  border-radius: 5px;
  background: #071427e8;
  color: #e4f7ff;
  font: 800 8px/1.1 system-ui, sans-serif;
  letter-spacing: .07em;
  pointer-events: none;
}
.tf50-ad-slot.tf50-has-ad[data-tf-ad-code]::after{
  content:'ADS · ' attr(data-tf-ad-code);
  position:absolute;right:5px;bottom:5px;z-index:5;
  padding:2px 5px;border-radius:4px;
  font:700 8px/1.2 ui-sans-serif,system-ui,sans-serif;
  letter-spacing:.02em;color:#f2faff;background:rgba(1,12,27,.76);
  border:1px solid rgba(140,190,210,.25);
  pointer-events:none;user-select:none;
}
.tf50-ad-slot > a, .tf50-ad-slot img {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  border: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
}
.tf50-ad-slot img {
  object-fit: contain !important;
  border-radius: 12px;
  image-rendering: auto !important;
  filter: none !important;
  opacity: 1 !important;
}
.tf50-ad-slot > .tf-ads-cta-link::after {
  content: attr(data-tf-ad-cta);
  position: absolute;
  bottom: calc(100% + 3px);
  right: 1px;
  max-width: calc(100% - 90px);
  padding: 2px 5px;
  border-radius: 5px;
  background: #071427e8;
  color: #e4f7ff;
  font: 700 8px/1.1 system-ui, sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;
const PROMO_CSS = `
.tf50-ad-slot > a.tf158-promo,
.tf159-ad-stage > a.tf158-promo {
  display:grid !important;
  isolation:isolate;
  position:relative;
  overflow:hidden;
  color:#f2fcff !important;
  border:1px solid #58adc9 !important;
  border-radius:inherit;
  background:
    radial-gradient(ellipse at 92% 4%,#49387e 0,transparent 51%),
    radial-gradient(ellipse at 6% 21%,#11566b,transparent 55%),
    linear-gradient(135deg,#0b263e 12%,#10243e 56%,#1c1840);
  text-decoration:none !important;
  box-sizing:border-box;
}
.tf50-ad-slot > .tf158-promo {
  grid-template-columns:auto minmax(0,1fr) auto;
  align-items:center;
  gap:clamp(6px,1.7vw,14px);
  padding:0 clamp(7px,2vw,19px) !important;
  container-type:inline-size;
}
.tf158-promo .tf158-promo-icon {
  display:grid;
  place-items:center;
  width:27px;
  height:27px;
  border-radius:8px;
  color:#80fff6;
  background:linear-gradient(135deg,#195670,#182d52);
  box-shadow:inset 0 0 0 1px #62cfd767;
}
.tf158-promo .tf158-promo-icon svg {display:block;width:68%;height:68%;}
.tf158-promo-copy {display:grid;gap:2px;min-width:0;}
.tf158-promo-copy strong {color:#f2fcff;font:850 clamp(10px,3.4cqw,17px)/1.13 system-ui,sans-serif;}
.tf158-promo-copy small {color:#cae2f1;font:650 clamp(8px,2.5cqw,11px)/1.2 system-ui,sans-serif;}
.tf158-promo-action {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:5px;
  padding:4px 7px;
  color:#09223b;
  background:linear-gradient(110deg,#81fff0,#b8cdff);
  border:1px solid #bcfff1;
  border-radius:999px;
  font:800 clamp(8px,2.7cqw,12px)/1.15 system-ui,sans-serif;
  white-space:nowrap;
}
.tf158-promo-action svg {display:block;width:1em;height:1em;flex:none;}
.tf159-ad-stage > .tf158-promo {
  width:100%;
  height:100%;
  align-content:center;
  justify-items:center;
  gap:clamp(7px,5.3cqw,28px);
  padding:clamp(8px,6cqw,30px);
  text-align:center;
  container-type:inline-size;
}
.tf159-ad-stage > .tf158-promo::before {
  content:'';
  position:absolute;
  inset:0;
  z-index:-1;
  opacity:.5;
  background:
    linear-gradient(#a0e5ff15 1px,transparent 1px) 50% 0/31px 31px,
    linear-gradient(90deg,#a0e5ff15 1px,transparent 1px) 50% 0/31px 31px;
  mask-image:linear-gradient(#000,transparent 78%);
}
.tf159-promo-hero {
  display:block;
  width:72%;
  max-width:225px;
  height:auto;
  overflow:visible;
}
.tf159-ad-stage .tf158-promo-copy {gap:9px;}
.tf159-promo-brand {
  color:#a5fbf9;
  font:850 clamp(7px,3.3cqw,13px)/1.2 system-ui,sans-serif;
  letter-spacing:.14em;
  text-transform:uppercase;
}
.tf159-ad-stage .tf158-promo-copy strong {
  font-size:clamp(12px,9.9cqw,43px);
  letter-spacing:-.025em;
  text-wrap:balance;
}
.tf159-ad-stage .tf158-promo-copy small {
  font-size:clamp(8px,4.7cqw,16px);
  line-height:1.36;
  text-wrap:balance;
}
.tf159-ad-stage .tf158-promo-action {
  padding:clamp(3px,3cqw,10px) clamp(6px,5cqw,20px);
  font-size:clamp(8px,4.5cqw,15px);
}
`;
const VERTICAL_CSS = `
:is(#tfEntryAdV56,#tfInteractionAdV57) {
  position:fixed;
  inset:0;
  z-index:2147483647;
  display:none;
  width:100%;
  height:100%;
  max-width:none;
  max-height:none;
  margin:0;
  padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));
  border:0;
  overflow:hidden;
  overscroll-behavior:contain;
  box-sizing:border-box;
  background:#050c18;
  color:#eff8ff;
  font-family:system-ui,sans-serif;
}
:is(#tfEntryAdV56,#tfInteractionAdV57).open {display:grid;place-items:center;}
:is(#tfEntryAdV56,#tfInteractionAdV57)[hidden] {display:none !important;}
:is(#tfEntryAdV56,#tfInteractionAdV57)::backdrop {background:#050c18;}
.tf159-ad-shell {
  display:grid;
  grid-template-rows:auto minmax(0,1fr) auto;
  align-items:stretch;
  gap:8px;
  width:min(100%,540px);
  height:100%;
  min-height:0;
}
.tf159-ad-label {
  justify-self:center;
  width:max-content;
  max-width:100%;
  padding:3px 9px;
  border:1px solid #416381;
  border-radius:999px;
  background:#0d2036;
  color:#c2e3f5;
  font:800 9px/1.3 system-ui,sans-serif;
  letter-spacing:.1em;
}
.tf159-ad-viewport {
  min-width:0;
  min-height:0;
  display:grid;
  place-items:center;
  container-type:size;
}
.tf159-ad-stage {
  position:relative;
  display:grid;
  place-items:center;
  width:min(100%,var(--tf-ad-native-width,1080px),max(24px,calc(56.25vh - 88px)));
  width:min(100%,var(--tf-ad-native-width,1080px),56.25cqh);
  min-width:0;
  aspect-ratio:9/16;
  background:#071324;
  box-shadow:0 0 0 1px #527a9b9c;
}
.tf159-ad-promo .tf159-ad-stage {border-radius:18px;box-shadow:none;}
.tf159-ad-stage > a,
.tf159-ad-stage :is(img,video) {
  display:block;
  width:100%;
  height:100%;
  min-width:0;
  min-height:0;
  object-fit:contain;
  object-position:center;
  image-rendering:auto;
  filter:none !important;
  opacity:1 !important;
  border:0;
  margin:0;
  padding:0;
}
.tf159-ad-footer {
  display:grid;
  grid-template-rows:minmax(51px,auto);
  grid-template-columns:minmax(0,1fr) minmax(132px,auto);
  align-items:center;
  gap:7px 10px;
}
.tf159-ad-timer {
  grid-area:1 / 1;
  min-width:0;
  display:grid;
  gap:7px;
}
.tf-ad-goal-link[hidden],:is(#tfEntryAdV56,#tfInteractionAdV57) .tf159-ad-continue[hidden] {display:none !important;}
.tf159-ad-timer strong {color:#d4e8fa;font:750 12px/1.25 system-ui,sans-serif;}
.tf159-ad-progress {
  height:5px;
  overflow:hidden;
  border-radius:999px;
  background:#253950;
}
.tf159-ad-progress > i {
  display:block;
  width:0;
  height:100%;
  border-radius:inherit;
  background:linear-gradient(95deg,#6af8ee,#8fa0ff);
}
.tf-ad-goal-link {
  grid-area:2 / 1 / auto / -1;
  display:grid;
  place-items:center;
  min-height:40px;
  padding:6px 10px;
  box-sizing:border-box;
  border:1px solid #578ab2;
  border-radius:10px;
  background:#122943;
  color:#d9f3ff;
  text-decoration:none;
  font:750 12px/1.25 system-ui,sans-serif;
  text-align:center;
  overflow-wrap:anywhere;
}
:is(#tfEntryAdV56,#tfInteractionAdV57) .tf159-ad-continue {
  grid-area:1 / 2;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  min-width:0;
  min-height:51px;
  padding:9px 14px;
  border:1px solid #bafbf8;
  border-radius:13px;
  background:linear-gradient(112deg,#69ffec,#9adaff 65%,#c8b2ff);
  color:#07192e;
  font:900 clamp(14px,4vw,18px)/1.2 system-ui,sans-serif;
  box-shadow:0 3px 16px #60e5f54a,inset 0 1px #f0fffed1;
  touch-action:manipulation;
  cursor:pointer;
}
.tf159-ad-continue > svg {width:18px;height:18px;flex:none;}
:is(#tfEntryAdV56,#tfInteractionAdV57) .tf159-ad-continue:disabled {
  color:#d5e8f7;
  border-color:#587a9a;
  background:#1a344e;
  box-shadow:none;
  cursor:default;
}
:is(#tfEntryAdV56,#tfInteractionAdV57) :is(.tf159-ad-continue,.tf-ad-goal-link):focus-visible {
  outline:2px solid #f0ffff;
  outline-offset:-3px;
}
@media (max-height:455px) {
  .tf159-ad-shell {gap:5px;}
  .tf159-ad-footer {grid-template-rows:minmax(44px,auto);}
  :is(#tfEntryAdV56,#tfInteractionAdV57) .tf159-ad-continue {min-height:44px;}
  .tf159-ad-stage > .tf158-promo {gap:4px;padding:3px;}
  .tf159-promo-hero {width:62%;}
  .tf159-ad-stage .tf158-promo-copy {gap:3px;}
}
`;

function addStyle(id, css) {
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

const paidNoAds = () => Boolean(window.TaskFlowNoAds?.isActive?.());
const ageAllowsAds = () => !window.TaskFlowFirebase?.getUser?.()?.uid || window.TaskFlowAgeV172?.canUseAds?.() === true;
const canShowAds = () => ageAllowsAds() && (window.TaskFlowNoAds?.canShowAds?.() ?? !paidNoAds());
const nativeWidth = width => width / Math.max(1, window.devicePixelRatio || 1) + 'px';

const PROMO_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5M9 5h10v10"/></svg>';
const PROMO_BANNER_ICON = `<span class="tf158-promo-icon" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 17v-4m5 4V9m5 8v-6m5 6V6M4 9l5-4 4 2 7-5m-5 0h5v5"/></svg>
</span>`;
const PROMO_HERO = `<svg class="tf159-promo-hero" viewBox="0 0 220 172" fill="none" aria-hidden="true">
  <ellipse cx="111" cy="91" rx="101" ry="49" transform="rotate(-22 111 91)" stroke="#77f8f5" stroke-opacity=".23" stroke-width="1.3"/>
  <ellipse cx="112" cy="89" rx="104" ry="51" transform="rotate(27 112 89)" stroke="#b3a3ff" stroke-opacity=".26" stroke-width="1.3"/>
  <rect x="38" y="29" width="147" height="117" rx="23" fill="#0c1e37" stroke="#77b2e4" stroke-width="1.8"/>
  <path d="M60 121h105M60 100h105M60 79h105M60 58h105" stroke="#86b9dd" stroke-opacity=".23"/>
  <rect x="66" y="95" width="14" height="26" rx="4" fill="#4db4da"/>
  <rect x="88" y="83" width="14" height="38" rx="4" fill="#63dbe4"/>
  <rect x="110" y="88" width="14" height="33" rx="4" fill="#7ed7ff"/>
  <rect x="132" y="71" width="14" height="50" rx="4" fill="#9abaff"/>
  <rect x="154" y="54" width="14" height="67" rx="4" fill="#b7a5ff"/>
  <path d="m65 83 24-17 21 6 42-29m-16 1 18-3-4 15" stroke="#b2fff0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 52v14m-7-7h14M196 106v14m-7-7h14" stroke="#93fff2" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="186" cy="41" r="5" fill="#beabff"/>
  <circle cx="33" cy="131" r="4" fill="#75f2ed"/>
</svg>`;

function promoLink(placement) {
  const banner = placement === 'banner';
  const link = sponsorLink(ADS_MANAGER_URL, 'Publicar un anuncio en TaskFlow ADS');
  link.className = 'tf158-promo';
  link.rel = 'noopener noreferrer';
  link.innerHTML = `${banner ? PROMO_BANNER_ICON : PROMO_HERO}
    <span class="tf158-promo-copy">
      ${banner ? '' : '<span class="tf159-promo-brand">TaskFlow ADS</span>'}
      <strong>${banner ? 'Anuncia en TaskFlow' : 'Anuncia tu marca'}</strong>
      <small>${banner ? 'Crea tu campaña' : 'Publica y administra tus anuncios desde TaskFlow ADS.'}</small>
    </span>
    <span class="tf158-promo-action">${banner ? 'Publicar' : 'Crear campaña'}${PROMO_ARROW}</span>`;
  return link;
}

function renderReserved(slot) {
  if (slot.classList.contains('tf50-reserved')) return;
  delete slot.dataset.tfAdCode;
  slot.classList.remove('tf50-has-ad','tf158-has-promo');
  slot.style.removeProperty('--tf-ad-native-width');
  const message=document.createElement('span');
  message.textContent='Espacio publicitario';
  slot.replaceChildren(message);
  slot.classList.add('tf50-reserved');
}
function renderPromo(slot) {
  if (slot.classList.contains('tf158-has-promo')) return;
  delete slot.dataset.tfAdCode;
  slot.classList.remove('tf50-has-ad','tf50-reserved');
  slot.style.removeProperty('--tf-ad-native-width');
  slot.replaceChildren(promoLink('banner'));
  slot.classList.add('tf158-has-promo');
}

function createBanner(id, label) {
  const slot = document.createElement('aside');
  slot.id = id;
  slot.className = 'tf50-ad-slot';
  Object.assign(slot.dataset, {
    adSlot: id, adSize: '1200x180', adWidth: '1200', adHeight: '180', adRatio: '20:3',
    adMedia: 'image,gif', adFormats: 'jpg,jpeg,png,webp,gif',
  });
  slot.setAttribute('aria-label', 'Publicidad · ' + label);
  return slot;
}

function mountBanners() {
  const blocked = paidNoAds() || !ageAllowsAds();
  for (const [id, label, selector, appendToPanel] of BANNER_PLACEMENTS) {
    let slot = document.getElementById(id);
    const anchor = blocked || !promosEnabled ? null : document.querySelector(selector);
    if (!anchor) {
      slot?.remove();
      continue;
    }
    if (!slot) slot = createBanner(id, label);
    if (appendToPanel && anchor !== slot) anchor.parentElement.append(slot);
    if (!appendToPanel && anchor.nextElementSibling !== slot) anchor.after(slot);
    if (!canShowAds()) { renderReserved(slot); continue; }
    // V186: mantener el anuncio de reserva ORIGINAL en este mismo espacio
    // hasta que el servidor entregue un creativo aprobado. No crear nuevos slots.
    if (!slot.classList.contains('tf50-has-ad') &&
        !slot.classList.contains('tf158-has-promo')) renderPromo(slot);
  }
}

function renderBanner(id, content, showPromo = true) {
  const slot = BANNER_IDS.includes(id) && document.getElementById(id);
  if (!slot) return false;
  if (!content) {
    delete slot.dataset.tfAdCode;
    if (!promosEnabled || paidNoAds() || !ageAllowsAds()) slot.remove();
    else if (!canShowAds()) renderReserved(slot);
    else if (showPromo) renderPromo(slot);
    else if (slot.childElementCount) {
      slot.classList.remove('tf50-has-ad', 'tf158-has-promo', 'tf50-reserved');
      slot.style.removeProperty('--tf-ad-native-width');
      slot.replaceChildren();
    }
    return true;
  }
  const img = content instanceof HTMLImageElement ? content : content.firstElementChild;
  if (!(img instanceof HTMLImageElement) || (content !== img &&
      (!(content instanceof HTMLAnchorElement) || content.childElementCount !== 1))) return false;
  if (!img.complete || !((img.naturalWidth === 1200 && img.naturalHeight === 180) ||
      (img.naturalWidth === 2400 && img.naturalHeight === 360)) || !canShowAds()) return false;
  slot.style.setProperty('--tf-ad-native-width', nativeWidth(img.naturalWidth));
  const code = String(content.dataset.tfAdCode || img.dataset.tfAdCode || '');
  if (/^[0-9]{6}$/.test(code)) slot.dataset.tfAdCode=code;
  else delete slot.dataset.tfAdCode;
  slot.replaceChildren(content);
  slot.classList.remove('tf158-has-promo','tf50-reserved');
  slot.classList.add('tf50-has-ad');
  return true;
}

let mountFrame = 0;
function queueMount() {
  if (mountFrame) return;
  mountFrame = requestAnimationFrame(() => {
    mountFrame = 0;
    mountBanners();
  });
}

window.TaskFlowAdsV50 = {
  size: {width: 1200, height: 180, ratio: '20:3'},
  media: ['image', 'gif'], formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
  videoAllowed: false, audioAllowed: false, slots: BANNER_IDS.slice(),
  refresh: mountBanners, render: renderBanner,
  setEnabled(enabled) { promosEnabled = enabled; },
  setPromoReady,
};

const WIDTH = 1080;
const HEIGHT = 1920;
const HOLD_MS = 10000;
const VIDEO_MAX_SECONDS = 180;
const VIDEO_TOLERANCE = .05;
const REQUIRED_TAPS = 10;
const VIDEO_STALL_MS = 8000;
const COUNT_KEY = 'taskflow_interaction_ad_count_v160';

function adUrl(value, destination = false) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, location.href);
    const protocols = destination ? ['https:'] : ['https:', 'blob:', 'data:'];
    return protocols.includes(url.protocol) ? url.href : '';
  } catch (_) {
    return '';
  }
}

function exactImage(img) {
  return (img.naturalWidth === WIDTH && img.naturalHeight === HEIGHT) ||
    (img.naturalWidth === WIDTH*2 && img.naturalHeight === HEIGHT*2);
}
function exactVideo(v) {
  return ((v.videoWidth === WIDTH && v.videoHeight === HEIGHT) ||
    (v.videoWidth === WIDTH*2 && v.videoHeight === HEIGHT*2)) &&
    Number.isFinite(v.duration) && v.duration >= HOLD_MS / 1000 - VIDEO_TOLERANCE &&
    v.duration <= VIDEO_MAX_SECONDS + VIDEO_TOLERANCE;
}

function disposeMedia(node) {
  if (!node) return;
  if (node instanceof HTMLVideoElement) {
    node.pause();
    releaseAdAudio(node);
    node.removeAttribute('src');
    node.load();
  } else {
    node.removeAttribute('src');
  }
  releaseAdObjectURL(node);
}

// Download complete public media once, bounded and only in memory.
// No targeting data, private responses or changes to the original files.
const AD_LOCAL_FILE_LIMIT=32*1024*1024;
const AD_LOCAL_CACHE_LIMIT=48*1024*1024;
const AD_LOCAL_TTL=5*60*1000;
const adLocalFiles=new Map(),adLocalInflight=new Map();
let adLocalBytes=0,adLocalReserved=0;
function pruneAdLocalFiles(required=0){
  for(const [key,item] of adLocalFiles){
    if(item.expires<=Date.now()||adLocalBytes+required>AD_LOCAL_CACHE_LIMIT){
      adLocalFiles.delete(key);adLocalBytes-=item.blob.size;
    }
  }
}
async function fetchCompleteAdFile(src,type){
  if(!/^https?:\/\//i.test(src)||typeof fetch!=='function'||typeof AbortController!=='function')return null;
  const key=type+'|'+src;
  pruneAdLocalFiles();
  const saved=adLocalFiles.get(key);
  if(saved){adLocalFiles.delete(key);adLocalFiles.set(key,saved);return saved.blob}
  if(adLocalInflight.has(key))return adLocalInflight.get(key);
  // At most one full-size download at a time; other ads can use native loading.
  if(adLocalReserved+AD_LOCAL_FILE_LIMIT>AD_LOCAL_CACHE_LIMIT)return null;
  pruneAdLocalFiles(AD_LOCAL_FILE_LIMIT);
  adLocalReserved+=AD_LOCAL_FILE_LIMIT;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),35000);
  const job=(async()=>{
    let reader;
    try{
      const response=await fetch(src,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'default',signal:controller.signal});
      if(!response.ok||response.status!==200)return null;
      const contentType=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
      const length=Number(response.headers.get('content-length')||0);
      if(length>AD_LOCAL_FILE_LIMIT||!(type==='video'?/^video\/(mp4|webm)$/.test(contentType):/^image\/(jpeg|png|webp|gif)$/.test(contentType))||!response.body?.getReader)return null;
      reader=response.body.getReader();
      const chunks=[];let received=0;
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        received+=value.byteLength;
        if(received>AD_LOCAL_FILE_LIMIT)return null;
        chunks.push(value);
      }
      if(!received||(length&&received!==length))return null;
      const blob=new Blob(chunks,{type:contentType});
      pruneAdLocalFiles(blob.size);
      if(adLocalBytes+blob.size<=AD_LOCAL_CACHE_LIMIT){adLocalFiles.set(key,{blob,expires:Date.now()+AD_LOCAL_TTL});adLocalBytes+=blob.size}
      return blob;
    }catch(_){return null}
    finally{clearTimeout(timer);controller.abort();try{await reader?.cancel()}catch(_){}}
  })();
  adLocalInflight.set(key,job);
  try{return await job}finally{adLocalInflight.delete(key);adLocalReserved-=AD_LOCAL_FILE_LIMIT}
}
function setLocalAdSource(node,blob,src){
  if(blob){
    const url=URL.createObjectURL(blob);
    node.dataset.tfAdObjectUrl=url;
    node.src=url;
  }else node.src=src;
}
function releaseAdObjectURL(node){
  const url=node.dataset?.tfAdObjectUrl;
  if(url){delete node.dataset.tfAdObjectUrl;URL.revokeObjectURL(url)}
}

// Prepare the actual video element once and reuse it on screen. No duplicate
// downloads, no unbounded Blob cache, and no modification of the source file.
const VIDEO_PRELOAD_LIMIT_MS = 45000;
const VIDEO_RECOVERY_LIMIT_MS = 12000;
function bufferedVideoSeconds(video) {
  const position = Number(video.currentTime) || 0;
  const ranges = video.buffered;
  if (!ranges) return 0;
  for (let i=0;i<ranges.length;i++) {
    if (ranges.start(i)<=position+.12 && ranges.end(i)>=position)
      return Math.max(0,ranges.end(i)-position);
  }
  return 0;
}
function videoStartBuffer(video, connection) {
  const weak = connection?.saveData === true || ['slow-2g','2g','3g'].includes(connection?.effectiveType) ||
    (Number.isFinite(connection?.downlink) && connection.downlink < 1.5);
  // A progressive source must not be required to buffer tens of seconds
  // before presenting its first frame. Keep a contiguous startup reserve.
  return Math.min(Math.max(0,video.duration-.1),weak?3:2);
}
function videoBufferReady(video, seconds) {
  return video.readyState>=3 && bufferedVideoSeconds(video)+.15>=seconds;
}
function createAdVideo() {
  const v=document.createElement('video');
  v.playsInline=true;
  v.setAttribute('playsinline','');
  v.setAttribute('webkit-playsinline','');
  v.preload='auto';
  v.muted=true;
  v.controls=false;
  v.disablePictureInPicture=true;
  v.setAttribute('controlsList','nodownload noplaybackrate nofullscreen');
  return v;
}
const RENDITION_ROOT='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1215';
const RENDITION_HQ_ROOT='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1216';
function preferHighAdQuality(connection){
  return !connection?.saveData && !['slow-2g','2g','3g'].includes(connection?.effectiveType) &&
    (!Number.isFinite(connection?.downlink) || connection.downlink>=5);
}
const renditionId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{3,128}$/.test(value);
async function resolveAdVideoRendition(creative,highQuality=false,compact=false){
  if(!renditionId(creative.campaignId)||!renditionId(creative.creativeId)||!Number.isFinite(creative.duration)||creative.duration<9.95||typeof fetch!=='function')return null;
  const suffix='/'+encodeURIComponent(creative.campaignId)+'/'+encodeURIComponent(creative.creativeId);
  const root=highQuality?RENDITION_HQ_ROOT:RENDITION_ROOT;
  // La selección ya verificó las dos copias. No esperar otro viaje a Firestore
  // si corresponde al mismo archivo de esta revisión del catálogo.
  if(creative.profiles?.sourceHash&&globalThis.crypto?.subtle){
    try{
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(creative.src));
      const hex=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
      const bytes=compact?creative.profiles.compact:highQuality?creative.profiles.hq:creative.profiles.light;
      if(hex===creative.profiles.sourceHash&&Number.isSafeInteger(bytes)&&bytes>=0&&bytes<=(highQuality?12:8)*1024*1024){
        return bytes?{...creative,src:root+(compact?'/compact':'/media')+suffix,mediaWidth:1080,mediaHeight:1920}:null;
      }
    }catch(_){}
  }
  if(compact)return null;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(root+'/manifest'+suffix,{signal:controller.signal,mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!response.ok)return null;
    const row=await response.json();
    if(row.source!==creative.src||row.url!==root+'/media'+suffix||row.width!==1080||row.height!==1920||!Number.isFinite(row.duration)||Math.abs(row.duration-creative.duration)>.25||!Number.isSafeInteger(row.bytes)||row.bytes<1||row.bytes>(highQuality?12:8)*1024*1024)return null;
    return {...creative,src:row.url,mediaWidth:row.width,mediaHeight:row.height};
  }catch(_){return null}finally{clearTimeout(timer)}
}
function prepareAdVideo(creative){
  if(!renditionId(creative.campaignId)||!renditionId(creative.creativeId)||!Number.isFinite(creative.duration))return prepareAdVideoSource(creative);
  let cancelled=false,active=null;
  const promise=(async()=>{
    const network=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
    const high=preferHighAdQuality(network);
    const slow=network?.saveData||['slow-2g','2g','3g'].includes(network?.effectiveType)||
      (Number.isFinite(network?.downlink)&&network.downlink<2.6);
    if(slow&&creative.profiles?.compact){
      const compact=await resolveAdVideoRendition(creative,false,true);
      if(cancelled)return null;
      if(compact){
        active=prepareAdVideoSource(compact,true,9500);
        const node=await active.promise;
        if(cancelled)return null;
        if(node)return node;
      }
    }
    // Ambas copias deben ser 1080 × 1920. Un navegador sin datos de red
    // intenta primero la copia de mayor calidad. Solo se descarga una a la vez.
    const lightPromise=resolveAdVideoRendition(creative);
    const hq=high?await resolveAdVideoRendition(creative,true):null;
    if(cancelled)return null;
    if(hq){
      active=prepareAdVideoSource(hq,true,15000);
      const node=await active.promise;
      if(cancelled)return null;
      if(node)return node;
    }
    const variant=await lightPromise;
    if(cancelled)return null;
    if(variant){
      active=prepareAdVideoSource(variant,true);
      const node=await active.promise;
      if(cancelled)return null;
      if(node)return node;
    }
    if(!high){
      const backup=await resolveAdVideoRendition(creative,true);
      if(cancelled)return null;
      if(backup){
        active=prepareAdVideoSource(backup,true);
        const node=await active.promise;
        if(cancelled)return null;
        if(node)return node;
      }
    }
    if(cancelled)return null;
    active=prepareAdVideoSource(creative);
    return active.promise;
  })();
  return {promise,cancel(){cancelled=true;active?.cancel()}};
}
function prepareAdVideoSource(creative,progressive=false,qualityDeadline=0) {
  const node=createAdVideo();
  let done=false,accepted=false,interval=0,timeout=0,resolve,local=false;
  const events=['loadedmetadata','loadeddata','progress','canplay','canplaythrough','durationchange'];
  const promise=new Promise(r=>{resolve=r});
  function finish(valid) {
    if(done)return;
    done=true;accepted=valid;
    clearInterval(interval);clearTimeout(timeout);
    for(const event of events)node.removeEventListener(event,check);
    node.removeEventListener('error',failed);
    if(!valid)disposeMedia(node);
    resolve(valid?node:null);
  }
  function check(){
    if(done||node.readyState<1)return;
    if(!exactVideo(node)||(creative.duration&&Math.abs(node.duration-creative.duration)>.25)||
       (creative.mediaWidth&&node.videoWidth!==creative.mediaWidth)||
       (creative.mediaHeight&&node.videoHeight!==creative.mediaHeight)){finish(false);return}
    const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
    // Chrome may suspend preload while reporting HAVE_ENOUGH_DATA; do not
    // deadlock on a synthetic seconds threshold for a verified small rendition.
    const ready=local?node.readyState>=3:progressive?(node.readyState>=4||videoBufferReady(node,1)):videoBufferReady(node,videoStartBuffer(node,connection));
    if(ready)finish(true);
  }
  function failed(){finish(false)}
  for(const event of events)node.addEventListener(event,check);
  node.addEventListener('error',failed);
  interval=setInterval(check,250);
  void (async()=>{
    // The verified lightweight MP4 is fast-start encoded. Use native byte
    // ranges immediately rather than waiting for its entire download.
    // El original privado admite rangos. Evitar iniciar una descarga completa
    // que habría que cancelar y repetir al superar el límite en memoria.
    const rangedOriginal=creative.src.startsWith('https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-media-drive-v1212/play/');
    const blob=progressive||rangedOriginal?null:await fetchCompleteAdFile(creative.src,'video');
    if(done)return;
    local=Boolean(blob);
    timeout=setTimeout(failed,local?12000:progressive?(qualityDeadline||20000):VIDEO_PRELOAD_LIMIT_MS);
    setLocalAdSource(node,blob,creative.src);node.load();check();
  })().catch(failed);
  return {promise,cancel(){if(!done)finish(false);else if(accepted){accepted=false;disposeMedia(node)}}};
}
function prepareAdImage(creative,{banner=false}={}){
  const node=new Image();
  node.alt=banner?'':'Anuncio';node.decoding='async';node.loading='eager';
  node.referrerPolicy='no-referrer';node.draggable=false;
  if(banner){node.style.objectFit='contain';node.style.imageRendering='auto'}
  let finished=false,accepted=false,timeout=0,resolve,decoding=false;
  const promise=new Promise(r=>{resolve=r});
  function finish(valid){
    if(finished)return;finished=true;accepted=valid;clearTimeout(timeout);
    node.removeEventListener('load',ready);node.removeEventListener('error',failed);
    if(!valid)disposeMedia(node);else if(banner)releaseAdObjectURL(node);
    resolve(valid?node:null);
  }
  async function ready(){
    if(finished||decoding)return;
    const w=node.naturalWidth,h=node.naturalHeight;
    const valid=banner?((w===1200&&h===180)||(w===2400&&h===360)):exactImage(node);
    if(!valid||(creative.mediaWidth&&w!==creative.mediaWidth)||(creative.mediaHeight&&h!==creative.mediaHeight)){finish(false);return}
    decoding=true;
    try{if(typeof node.decode==='function')await node.decode();finish(true)}catch(_){finish(false)}
  }
  function failed(){finish(false)}
  node.addEventListener('load',ready);node.addEventListener('error',failed);
  void (async()=>{
    const blob=await fetchCompleteAdFile(creative.src,creative.type);
    if(finished)return;
    timeout=setTimeout(failed,blob?12000:30000);
    setLocalAdSource(node,blob,creative.src);
    if(node.complete)queueMicrotask(ready);
  })().catch(failed);
  return {promise,cancel(){if(!finished)finish(false);else if(accepted){accepted=false;disposeMedia(node)}}};
}
function prepareAdMedia(creative){
  return creative.type==='video'?prepareAdVideo(creative):prepareAdImage(creative);
}
window.TaskFlowAdsV50.prepareBanner=creative=>prepareAdImage(creative,{banner:true}).promise;

// Native progressive playback; when a buffer runs dry, pause once and wait
// for a contiguous reserve before resuming from the same position.
function watchAdVideo(video,{onRecovery,onPlaying,onFailure}){
  let stopped=false,recovering=false,retryInFlight=false,waitingSince=null;
  let lastTime=Number(video.currentTime)||0,lastProgress=performance.now();
  const events=['waiting','stalled','playing','progress','canplay','ended','error'];
  function stop(){
    if(stopped)return;stopped=true;clearInterval(poll);
    for(const event of events)video.removeEventListener(event,handle);
    document.removeEventListener('visibilitychange',visibility);
  }
  function fail(){if(stopped)return;stop();onFailure()}
  function visibility(){lastProgress=performance.now();if(recovering)waitingSince=document.hidden?null:lastProgress}
  function handle(event){
    if(stopped)return;
    if(event.type==='error'){fail();return}
    if(event.type==='ended'){stop();onRecovery(false);return}
    if(event.type==='playing'){
      recovering=false;waitingSince=null;lastProgress=performance.now();
      lastTime=Number(video.currentTime)||0;onRecovery(false);onPlaying();return;
    }
    if(event.type==='waiting'&&!video.ended&&video.readyState<3)begin();
    else tick();
  }
  function begin(){
    if(stopped||recovering||video.ended||document.hidden)return;
    recovering=true;waitingSince=performance.now();video.pause();onRecovery(true);
  }
  function tick(){
    if(stopped||video.ended||document.hidden)return;
    const now=performance.now(),position=Number(video.currentTime)||0;
    if(position>lastTime+.03){lastTime=position;lastProgress=now}
    if(!recovering&&now-lastProgress>=1600)begin();
    if(!recovering)return;
    if(waitingSince===null)waitingSince=now;
    if(now-waitingSince>=VIDEO_RECOVERY_LIMIT_MS){fail();return}
    const remaining=Math.max(0,video.duration-position);
    if(retryInFlight||!videoBufferReady(video,Math.min(4,Math.max(0,remaining-.1))))return;
    retryInFlight=true;
    Promise.resolve().then(()=>video.play()).catch(()=>{}).finally(()=>{retryInFlight=false});
  }
  const poll=setInterval(tick,350);
  for(const event of events)video.addEventListener(event,handle);
  document.addEventListener('visibilitychange',visibility);
  return stop;
}

function releaseAdAudio(video) {
  if (video.dataset.tfAdSoundHeld !== '1') return;
  delete video.dataset.tfAdSoundHeld;
  window.TaskFlowAdAudioV57?.release?.(1000);
}

function playAdVideo(video, creative) {
  if (creative.sound && video.dataset.tfAdSoundHeld !== '1' && window.TaskFlowAdAudioV57?.acquire?.()) {
    video.muted = false;
    video.dataset.tfAdSoundHeld = '1';
    video.addEventListener('ended', () => releaseAdAudio(video), {once: true});
  }
  void video.play().catch(() => {
    releaseAdAudio(video);
    if (!video.isConnected) return;
    video.muted = true;
    void video.play().catch(() => {});
  });
}

// Only an already open, decoded creative may finish after losing network.
function canFinishOfflineMedia(node,elapsed,showingPromo){
  if(!node||showingPromo)return false;
  if(node instanceof HTMLVideoElement){
    const remaining=Math.max(0,(HOLD_MS-elapsed)/1000);
    return node.readyState>=2&&(String(node.src||'').startsWith('blob:')||remaining<=.15||bufferedVideoSeconds(node)+.15>=remaining);
  }
  return node.tagName==='IMG'&&node.complete&&node.naturalWidth>0;
}
function sponsorLink(url, label) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'sponsored noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  link.setAttribute('aria-label', label);
  return link;
}

const permissionsOpen = () => Boolean(document.querySelector('#tfPermissionGateT52:not([hidden])'));

function createVerticalAd({placement, id, part}) {
  let creative = null, preparedMedia = null, stopVideoWatch = null, videoRecovering = false;
  let root, stage, button, timeLabel, progress, destination, label;
  let media = null;
  let starting = false;
  let timer = 0;
  let elapsed = 0;
  let lastTick = 0;
  let clockActive = false;
  let reportedVisible = false;
  let showingPromo = false;
  let previousOverflow = '';
  let previousFocus = null;
  let playingCreative = null, lastVideoTime = 0, stalledFor = 0;

  function build() {
    if (root) return;
    root = document.createElement('dialog');
    root.id = id;
    root.hidden = true;
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', placement === 'entry' ? 'Publicidad de ingreso' : 'Publicidad por interacción');
    root.innerHTML = `<section class="tf159-ad-shell">
      <div class="tf159-ad-label" tabindex="-1">Publicidad</div>
      <div class="tf159-ad-viewport"><div class="tf159-ad-stage" id="${part}Stage"></div></div>
      <footer class="tf159-ad-footer">
        <div class="tf159-ad-timer">
          <strong id="${part}Countdown"></strong>
          <div class="tf159-ad-progress" aria-hidden="true"><i id="${part}Progress"></i></div>
        </div>
        <button id="${part}${placement === 'entry' ? 'Continue' : 'Close'}" class="tf159-ad-continue" type="button" hidden disabled>
          Continuar
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
        </button>
      </footer>
    </section>`;
    stage = root.querySelector('#' + part + 'Stage');
    button = root.querySelector('button');
    timeLabel = root.querySelector('#' + part + 'Countdown');
    progress = root.querySelector('#' + part + 'Progress');
    label = root.querySelector('.tf159-ad-label');
    destination = sponsorLink('#', 'Abrir anuncio');
    destination.removeAttribute('href');
    destination.className = 'tf-ad-goal-link';
    destination.hidden = true;
    button.after(destination);
    button.addEventListener('click', event => {
      event.stopPropagation();
      close();
    });
    root.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    root.addEventListener('close', () => {
      if (!root.open && media) close(true);
    });
    document.body.append(root);
  }

  function updateClock() {
    const ready = elapsed >= HOLD_MS;
    button.disabled = !ready;
    button.hidden = !ready;
    const caption = ready ? 'Ya puedes continuar' : (videoRecovering?'Recuperando video · ':'')+'Podrás continuar en ' + Math.ceil((HOLD_MS - elapsed) / 1000) + ' s';
    if (timeLabel.textContent !== caption) timeLabel.textContent = caption;
    progress.style.width = Math.min(100, elapsed * 100 / HOLD_MS) + '%';
  }

  function advanceClock() {
    clearTimeout(timer);
    if (!media) return;
    const now = performance.now();
    const visible = !document.hidden && !permissionsOpen() && !document.documentElement.classList.contains('tf-paypal-noads-checking');
    const video = media instanceof HTMLVideoElement;
    const delta = clockActive ? Math.max(0, Math.min(500, now - lastTick)) : 0;
    const current = video ? media.currentTime : 0;
    const advanced = video ? Math.max(0,(current-lastVideoTime)*1000) : delta;
    if (visible && clockActive) {
      if(video){
        const played = Math.min(delta,advanced);
        elapsed += played;
        stalledFor = played > 0 ? 0 : stalledFor + delta;
        // A valid 9.95s creative is accepted by the existing duration tolerance.
        if(media.ended && elapsed >= HOLD_MS - 100) elapsed = HOLD_MS;
      }else elapsed += delta;
    }
    const playing = !video || (!media.paused && !media.ended && media.readyState >= 2 && advanced > 0);
    if(!visible || !playing) reportedVisible=false;
    if(video && visible && elapsed < HOLD_MS && stalledFor >= VIDEO_STALL_MS){
      const selected=playingCreative;
      if(selected)document.dispatchEvent(new CustomEvent('taskflow:ad-media-rejected',{detail:{placement,src:selected.src}}));
      close(true);return;
    }
    clockActive = visible;
    lastTick = now;
    lastVideoTime = current;
    if (visible && playing && !showingPromo && !reportedVisible) {
      reportedVisible = true;
      document.dispatchEvent(new CustomEvent('taskflow:ads-media-visible', {detail: {placement}}));
    }
    updateClock();
    if (elapsed < HOLD_MS && !document.hidden) timer = setTimeout(advanceClock, 120);
  }

  function fitMedia() {
    if (!media || showingPromo) return;
    stage.style.setProperty('--tf-ad-native-width', nativeWidth(media.videoWidth || media.naturalWidth));
  }

  function showMedia(node, selected) {
    build();
    showingPromo = Boolean(selected.promo);
    const url = selected.destination;
    const link = url && sponsorLink(url, selected.ctaLabel);
    const visibleCode = /^[0-9]{6}$/.test(String(selected.adCode||'')) ? String(selected.adCode) : '';
    label.textContent = visibleCode ? 'Publicidad · ADS '+visibleCode : 'Publicidad';
    if (link) link.append(node);
    destination.hidden = !url;
    if (url) destination.href = url;
    else destination.removeAttribute('href');
    destination.textContent = selected.ctaLabel;
    destination.setAttribute('aria-label', selected.ctaLabel);
    root.classList.toggle('tf159-ad-promo', showingPromo);
    stage.replaceChildren(link || node);
    media = node;
    playingCreative = selected;
    lastVideoTime = node instanceof HTMLVideoElement ? node.currentTime : 0;
    stalledFor = 0;
    stage.style.removeProperty('--tf-ad-native-width');
    fitMedia();
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    elapsed = 0;
    videoRecovering = false;
    clockActive = false;
    reportedVisible = false;
    updateClock();
    root.hidden = false;
    root.classList.add('open');
    if (typeof root.showModal === 'function') root.showModal();
    else root.setAttribute('open', '');
    (button.disabled ? label : button).focus({preventScroll: true});
    if (node instanceof HTMLVideoElement) {
      stopVideoWatch=watchAdVideo(node,{
        onRecovery:value=>{if(media===node){videoRecovering=value;updateClock()}},
        onPlaying:()=>{if(media===node)advanceClock()},
        onFailure:()=>{if(media===node)close(true,selected.src)}
      });
      playAdVideo(node, selected);
    }
    advanceClock();
  }

  async function start(canStart) {
    const allowPromo = () => promosEnabled && promoReady.has(placement);
    if (starting || media || (!creative && !allowPromo()) || !canStart()) return false;
    starting = true;
    try {
      if (placement === 'entry') {
        try { await window.TaskFlowNoAds?.waitForStatus?.(2500); } catch (_) {}
        if(window.__tfEntryReady)await window.__tfEntryReady;
      }
      if (!canStart()) return false;
      const selected = creative;
      if (!selected) {
        if (!allowPromo()) return false;
        showMedia(promoLink(placement), {promo: true, ctaLabel: 'Crear campaña'});
        return true;
      }
      const pending=preparedMedia||prepareAdMedia(selected);
      preparedMedia=pending;
      // La ventana de ingreso ya tiene límite. Un archivo que aún se está
      // descargando no es un error de reproducción ni merece 60 s de bloqueo.
      const node=await pending.promise;
      if(preparedMedia===pending)preparedMedia=null;
      if (creative !== selected || !canStart()) {
        disposeMedia(node);
        return false;
      }
      if (!node) {
        pending.cancel();
        creative = null;
        if(placement==='entry' && allowPromo()){
          document.dispatchEvent(new CustomEvent('taskflow:ad-media-rejected',{detail:{placement,src:selected.src}}));
          showMedia(promoLink(placement),{promo:true,ctaLabel:'Crear campaña'});
          return true;
        }
        document.dispatchEvent(new CustomEvent('taskflow:ad-media-rejected', {
          detail: {placement, src: selected.src},
        }));
        return false;
      }
      showMedia(node, selected);
      return true;
    } finally {
      starting = false;
    }
  }

  function close(force = false, rejectedSrc = '') {
    if (!media || (button.disabled && force !== true)) return false;
    const node = media;
    const wasPromo = showingPromo;
    media = null;
    playingCreative = null;
    stopVideoWatch?.();stopVideoWatch=null;videoRecovering=false;
    clearTimeout(timer);
    clockActive = false;
    disposeMedia(node);
    stage.replaceChildren();
    root.classList.remove('open');
    if (typeof root.close === 'function' && root.open) root.close();
    else root.removeAttribute('open');
    root.hidden = true;
    document.body.style.overflow = previousOverflow;
    if (previousFocus?.isConnected) previousFocus.focus?.({preventScroll: true});
    previousFocus = null;
    if(rejectedSrc)document.dispatchEvent(new CustomEvent('taskflow:ad-media-rejected',{detail:{placement,src:rejectedSrc}}));
    document.dispatchEvent(new CustomEvent('taskflow:' + placement + '-ad-complete',{detail:{promo:wasPromo}}));
    return true;
  }

  function setCreative(input) {
    const type = String(input?.type || '').toLowerCase();
    const src = adUrl(input?.src);
    const next = ['image', 'gif', 'video'].includes(type) && src ? {
      type, src, destination: adUrl(input.destination, true),
      mediaWidth: Number(input.mediaWidth) || 0, mediaHeight: Number(input.mediaHeight) || 0,
      campaignId: renditionId(input.campaignId)?input.campaignId:'',
      creativeId: renditionId(input.creativeId)?input.creativeId:'',
      duration: Number(input.duration)||0, profiles: input.profiles,
      ctaLabel: String(input.ctaLabel || 'Conocer más').slice(0, 42), sound: type === 'video' && input.sound === true,
      adCode: /^[0-9]{6}$/.test(String(input.adCode||'')) ? String(input.adCode) : '',
    } : null;
    if(JSON.stringify(next)!==JSON.stringify(creative)){
      preparedMedia?.cancel();preparedMedia=null;creative=next;
    }
    if(creative&&!media&&!starting&&!preparedMedia&&!document.hidden&&promosEnabled&&canShowAds()&&
       (placement==='entry'||(readCount()>=REQUIRED_TAPS-3&&!entry.isRunning()))){
      const selected=creative,pending=prepareAdMedia(selected);
      preparedMedia=pending;
      void pending.promise.then(node=>{
        pending.ready=!!node;
        if(preparedMedia===pending&&creative===selected&&!media)scheduleVerticalAds();
      });
    }
    return Boolean(creative);
  }

  document.addEventListener('visibilitychange', ()=>{
    clockActive=false;
    if(media instanceof HTMLVideoElement){
      if(document.hidden){media.pause();releaseAdAudio(media);}
      else if(!media.ended&&playingCreative)playAdVideo(media,playingCreative);
    }
    advanceClock();
  });
  window.addEventListener('resize', fitMedia, {passive: true});
  return {
    start, close, setCreative, isRunning: () => starting || Boolean(media),
    isOpen: () => Boolean(media), isSponsored: () => Boolean(media && !showingPromo),
    isPromo: () => Boolean(media && showingPromo),
    canFinishOffline: () => canFinishOfflineMedia(media,elapsed,showingPromo),
    getCreative: () => creative && {...creative},
  };
}

const entry = createVerticalAd({placement: 'entry', id: 'tfEntryAdV56', part: 'tf56Entry'});
const interaction = createVerticalAd({placement: 'interaction', id: 'tfInteractionAdV57', part: 'tf57Touch'});
const adSpec = {
  width: WIDTH, height: HEIGHT, hdWidth: WIDTH * 2, hdHeight: HEIGHT * 2, ratio: '9:16',
  videoDurationSeconds: HOLD_MS / 1000, videoMaxDurationSeconds: VIDEO_MAX_SECONDS,
  videoFormats: ['mp4', 'webm'], videoSoundAllowed: true, audioPriority: true, audioResumeDelayMs: 1000,
};

// Un ingreso tiene una sola oportunidad. Nunca interrumpir una pantalla
// ya entregada si el servidor o el video responden después del plazo.
let entryClosed=window.__tfEntryTimedOut===true,entryTimer=0;
let entryInventoryPending=true;
let splashPending=Boolean(window.__tfEntryReady);
async function revealApp(){
 if(window.__tfEntryReady)await window.__tfEntryReady;
 const cover=document.getElementById('tfEntryCover');
 if(!cover)return;
 window.TaskFlowAdsV50.refresh();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  window.__tfFinishSplash?.();
  cover.remove();
  document.getElementById('tfEntryProgress')?.remove();
  document.dispatchEvent(new Event('taskflow:home-visible'));
 }));
}
function finishEntryWindow(){
 if(entryClosed)return;
 entryClosed=true;
 entryInventoryPending=false;
 clearTimeout(entryTimer);
 if(!entry.isOpen?.()&&!entry.isSponsored())entry.setCreative(null);
 revealApp();
}
function startEntryWindow(){
 if(!document.getElementById('tfEntryCover'))return;
 const ready=()=>{
  if(entryClosed)return;
  if(navigator.onLine===false||paidNoAds())return finishEntryWindow();
  if(!splashPending){
   entryTimer=setTimeout(finishEntryWindow,12000);
   return;
  }
  // Resolver una sola vez. Mientras se ve la portada el puente precarga el anuncio.
  window.__tfEntryReady.then(()=>{
   splashPending=false;
   if(entryClosed)return;
   if(paidNoAds()||permissionsOpen()||choosing()||document.hidden||navigator.onLine===false)return finishEntryWindow();
   // En una apertura sin caché, la sesión puede terminar de validarse al
   // final de la portada. Mantener una ventana acotada sin irrumpir en Inicio.
   const waiting=entryInventoryPending||!!entry.getCreative()||!canPresent();
   entryTimer=setTimeout(()=>{
    if(entryClosed)return;
    if(entry.isRunning()||!canPresent())return finishEntryWindow();
    setPromoReady('entry',true);
    void showEntry().finally(()=>{if(!entryClosed)finishEntryWindow()});
    entryTimer=setTimeout(finishEntryWindow,100);
   },waiting?2400:400);
   if(!entryInventoryPending||entry.getCreative()){
    setPromoReady('entry',!entry.getCreative());
    void showEntry();
   }
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
}
startEntryWindow();
document.addEventListener('taskflow:entry-unavailable',()=>{
 if(paidNoAds()||navigator.onLine===false)return finishEntryWindow();
 setPromoReady('entry',true);
});
document.addEventListener('taskflow:noads-status-updated',()=>{if(paidNoAds())finishEntryWindow()});
let entryShown = false, entrySponsoredShown = false;
// Una promoción propia no genera impresiones patrocinadas.
function setEntryInventoryPending(value){
  entryInventoryPending=!entryClosed&&Boolean(value);
  if(!entryInventoryPending||entryClosed)scheduleVerticalAds();
}
window.TaskFlowAdsV50.setEntryInventoryPending=setEntryInventoryPending;
let showTimer = 0;
let clickCount = 0;
function readCount() {
  try {
    const value = Number(localStorage.getItem(COUNT_KEY));
    if (Number.isSafeInteger(value) && value >= 0) clickCount = Math.min(value, REQUIRED_TAPS);
  } catch (_) {}
  return clickCount;
}
function setCount(value) {
  clickCount = value;
  try { localStorage.setItem(COUNT_KEY, String(value)); } catch (_) {}
}
let interactionArmed = readCount() === REQUIRED_TAPS;

const promoReady = new Set();
function setPromoReady(placement, ready) {
  if (placement === 'entry' && entryClosed) return;
  if (ready) {
    promoReady.add(placement);
    scheduleVerticalAds();
  } else promoReady.delete(placement);
}

const available = () => promosEnabled && !document.hidden && !permissionsOpen() && canShowAds();
const canPresent = () => available() && !document.documentElement.classList.contains('tf-paypal-noads-checking');
const choosing = () => window.TaskFlowSelectsV159?.isOpen() ||
  Boolean(document.querySelector('#tfProfileOverlay.open,.tf-icon-picker.open,.tf-icon-sheet.tf-v102-detached-open'));
const entryOpportunity = () => !entryClosed && !entryShown && !splashPending && (!!entry.getCreative() || promoReady.has('entry'));
const canEnter = () => entryOpportunity() && canPresent() && !choosing() && !interaction.isOpen();
async function showEntry() {
  if (!await entry.start(canEnter)) return false;
  entryShown = true;
  if(entry.isSponsored())entrySponsoredShown=true;
  finishEntryWindow();
  return true;
}
const communityBlocksAd=()=>window.TaskFlowCommunities?.active&&!window.TaskFlowCommunities?.businessHome;
async function showInteraction() {
  const canShow = () => !communityBlocksAd() && !document.getElementById('tfEntryCover') && interactionArmed && canPresent() && !choosing() && !entry.isRunning() && (entryShown || !entryInventoryPending);
  if (readCount() < REQUIRED_TAPS || !await interaction.start(canShow)) return false;
  interactionArmed = false;
  setCount(0);
  return true;
}
function scheduleVerticalAds() {
  if (showTimer) return;
  // Esperar a que termine la acción del toque antes de presentar el diálogo.
  showTimer = setTimeout(() => {
    showTimer = 0;
    if (entryOpportunity()) {
      if(!entry.isRunning())void showEntry();
    } else if (interactionArmed && (entryShown || !entryInventoryPending)) void showInteraction();
  }, 0);
}

window.TaskFlowEntryAdV56 = {
  spec: Object.freeze({...adSpec, displaySeconds: HOLD_MS / 1000, imageFormats: ['jpg','jpeg','png','webp','gif']}),
  setCreative: entry.setCreative, show: showEntry, close: entry.close,
  getCreative: entry.getCreative, isRunning: entry.isRunning, isSponsored: entry.isSponsored, isPromo: entry.isPromo, canFinishOffline: entry.canFinishOffline, hasShown: () => entrySponsoredShown || entryClosed,
};
window.TaskFlowInteractionAdV57 = {
  spec: Object.freeze({...adSpec, requiredInteractions: REQUIRED_TAPS, minimumDisplaySeconds: HOLD_MS / 1000,
    imageFormats: ['jpg','jpeg','png','webp'], gifFormat: 'gif'}),
  setCreative: interaction.setCreative, show: showInteraction, close: interaction.close,
  getCreative: interaction.getCreative, isRunning: interaction.isRunning, isSponsored: interaction.isSponsored, canFinishOffline: interaction.canFinishOffline,
  getCount: readCount, resetCount: () => setCount(0), captureTap,
};

function captureTap(event) {
  if (communityBlocksAd() || event.target?.closest?.('#tfProfileOverlay,tf-quick-access')) return;
  const target = event.composedPath?.()[0] || event.target;
  if(event.target?.closest?.('tf-community-view')&&(!window.TaskFlowCommunities?.businessHome||
    target?.closest?.('button,input,select,textarea,a,form,[contenteditable]')))return;
  if (document.getElementById('tfEntryCover') || !event.isTrusted || event.detail < 1 || !available() || entry.isOpen() || interaction.isOpen() ||
      target?.closest?.('#tfPermissionGateT52,#tfEntryAdV56,#tfInteractionAdV57,.tf50-ad-slot')) return;
  interactionArmed = !target?.closest?.('select,input:is([type="file"],[type="date"],[type="time"],[type="color"],[type="datetime-local"],[type="month"],[type="week"]),.date-field-premium,#tfProfilePhotoChange');
  setCount(Math.min(readCount() + 1, REQUIRED_TAPS));
  if(clickCount===REQUIRED_TAPS-3&&interaction.getCreative())interaction.setCreative(interaction.getCreative());
  document.dispatchEvent(new CustomEvent('taskflow:ad-interaction-count', {
    detail: {count: clickCount, required: REQUIRED_TAPS},
  }));
  scheduleVerticalAds();
}
window.addEventListener('click', captureTap, true);

for (const name of ['permissions-ready', 'entry-ad-creative-ready', 'interaction-ad-creative-ready',
    'entry-ad-complete', 'ad-media-rejected', 'picker-settled']) {
  document.addEventListener('taskflow:' + name, scheduleVerticalAds);
}
document.addEventListener('visibilitychange', scheduleVerticalAds);
new MutationObserver(scheduleVerticalAds).observe(document.documentElement, {
  attributes: true, attributeFilter: ['class'],
});
window.addEventListener('pageshow', event => {
  if (event.persisted && !entry.isOpen() && !splashPending) {
    entryShown = false;entrySponsoredShown=false;
    entryClosed=false;entryInventoryPending=true;promoReady.delete('entry');entry.setCreative(null);
    if(window.__tfEntryCover&&!document.getElementById('tfEntryCover')){
     document.head.insertAdjacentHTML('beforeend',window.__tfEntryCover);
     startEntryWindow();
    }
    document.dispatchEvent(new Event('taskflow:entry-ad-reentered'));
  }
  scheduleVerticalAds();
}, {passive: true});

addStyle('tfAdSlotsT50Style', BANNER_CSS);
addStyle('tfAdsPromoV159Style', PROMO_CSS);
addStyle('tfVerticalAdsV159Style', VERTICAL_CSS);
// El puente decide si hay inventario. La promoción local sigue disponible si el módulo no cargó.
setTimeout(() => {
  if (window.TaskFlowADS || !promosEnabled || !canShowAds()) return;
  for (const id of BANNER_IDS) renderBanner(id, null);
  setEntryInventoryPending(false);
  setPromoReady('entry',true);
  setPromoReady('interaction', true);
}, 15000);
scheduleVerticalAds();
mountBanners();
const layout = new MutationObserver(queueMount);
for (const selector of ['.wrap', '#sideMenu', '#windowContainer', '#windowContent']) {
  const area = document.querySelector(selector);
  if (area) layout.observe(area, {childList: true, attributes: true, attributeFilter: ['class', 'data-tf35-view']});
}
document.addEventListener('taskflow:age-updated', () => {
  if (!ageAllowsAds()) { entry.close(true); interaction.close(true); }
  queueMount();scheduleVerticalAds();
});
document.addEventListener('taskflow:firebase-auth-changed', () => {if(!ageAllowsAds()){entry.close(true);interaction.close(true)}queueMount();scheduleVerticalAds()});
document.addEventListener('taskflow:noads-status-updated', () => {
  queueMount();
  scheduleVerticalAds();
});
window.addEventListener('resize', () => {
  for (const id of BANNER_IDS) {
    const slot = document.getElementById(id);
    const img = slot?.querySelector('img');
    if (img) slot.style.setProperty('--tf-ad-native-width', nativeWidth(img.naturalWidth));
  }
}, {passive: true});
})();
