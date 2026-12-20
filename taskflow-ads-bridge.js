/* TaskFlow ADS Bridge v3.12.0
   Conecta TaskFlow_Sistem con el catálogo público aprobado de TaskFlow ADS Manager.
   No envía uid, email, hábitos, tareas, contraseñas ni datos administrativos. */
(function(){
'use strict';
if(window.TaskFlowADS&&window.TaskFlowADS.version)return;

const PROJECT_ID='taskflow-b0ece';
const COLLECTION='adsPublicCampaigns';
const REST_BASE='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(PROJECT_ID)+'/databases/(default)/documents/'+encodeURIComponent(COLLECTION);
const bannerSlots = () => window.TaskFlowAdsV50?.slots || [];
const VERTICAL_PLACEMENTS = ['entry', 'interaction'];
const paidNoAds = () => Boolean(window.TaskFlowNoAds?.isActive?.());
const ageAllowsAds = () => !window.TaskFlowFirebase?.getUser?.()?.uid || window.TaskFlowAgeV172?.canUseAds?.() === true;
const adsPermitted = () => config.enabled && ageAllowsAds() && (window.TaskFlowNoAds?.canShowAds?.() ?? !paidNoAds());
// V177: la actividad y las rutinas NO son señales de intereses publicitarios.
const sectionTopic = () => '';
const signedInAccount = () => String(window.TaskFlowFirebase?.getUser?.()?.uid || '');
// La ubicación aproximada, si existe y está autorizada, la calcula el servidor.
const selectedAdArea = () => null;
// Selections contain public creative data only. Budget and weighting remain private.
const SELECTION_URL='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-delivery/choose/v161';
const CONFIRM_URL='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-delivery/confirm';
const GEO_WITHDRAW_URL='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-delivery/geo/withdraw';
const OWNER_SYNC_URL='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-delivery/sync/owned';
let ownerRecoveryPending=null,ownerRecoveryUid='',ownerRecoveryAt=0,ownerRecoveryResult='pending';
async function recoverOwnedAds(force=false){
 const auth=window.TaskFlowFirebase,user=auth?.getUser?.(),uid=String(user?.uid||'');
 if(!adsPermitted()||!uid||document.hidden||navigator.onLine===false)return false;
 if(ownerRecoveryPending)return ownerRecoveryPending;
 if(ownerRecoveryUid!==uid){ownerRecoveryUid=uid;ownerRecoveryAt=0;ownerRecoveryResult='pending'}
 if(!force&&Date.now()-ownerRecoveryAt<5*60*1000)return ownerRecoveryResult==='ok';
 ownerRecoveryAt=Date.now();
 ownerRecoveryPending=(async()=>{
  const token=await auth.getIdToken?.();
  if(!token)throw Error('AUTH_NOT_READY');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),42000);
  try{
   const resp=await fetch(OWNER_SYNC_URL,{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'});
   if(!resp.ok)throw Error('SYNC_HTTP_'+resp.status);
   const data=await resp.json();
   if(Number(data.synchronized)>0){void refresh();retryRecommendations(1000)}
   if(data.ok!==true)throw Error('SYNC_PARTIAL');
   ownerRecoveryResult='ok';return true;
  }finally{clearTimeout(timer)}
 })().catch(error=>{
  ownerRecoveryResult='unavailable';
  console.warn('TaskFlow ADS: sincronización del propietario no confirmada',error?.message||'Sin conexión');return false;
 }).finally(()=>{
  ownerRecoveryPending=null;
  if(signedInAccount()&&signedInAccount()!==uid)void recoverOwnedAds();
 });
 return ownerRecoveryPending;
}

let recommendations = new Map();
let recommendationRequest = null, recommendationQueued = false, recommendationRetry = 0;
const completedSelections = new Set();
const checkedSlots = new Set(), emptyChecks=new Map();
// Solo referencias de creativos públicos realmente vistos; historial local limitado a 24 h.
const rotationMemory=new Map();
const ROTATION_MAX=64,ROTATION_TTL=86400000;
function publicCreativeKey(campaignId,adId){
 return /^[A-Za-z0-9_-]{3,128}$/.test(String(campaignId||''))&&/^[A-Za-z0-9_-]{3,128}$/.test(String(adId||''))?campaignId+'|'+adId:'';
}
function rotationStorageKey(account,placement){return 'tfads_rotation_v1:'+encodeURIComponent(account)+':'+placement;}
function readRotation(account,placement){
 if(!account)return [];
 const key=rotationStorageKey(account,placement);
 let row=rotationMemory.get(key);
 if(!row){try{row=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}}
 if(!row||!Array.isArray(row.keys)||!Number.isFinite(row.at)||Date.now()-row.at>=ROTATION_TTL||row.at>Date.now())return [];
 return [...new Set(row.keys.filter(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{3,128}\|[A-Za-z0-9_-]{3,128}$/.test(x)))].slice(0,ROTATION_MAX);
}
// La última vista solo impide repeticiones inmediatas. El historial de 24 h
// sigue dando preferencia a las alternativas cuando se agota la pausa.
const ROTATION_PAUSE_MS=60000;
function lastCreativeKey(account,slot){
 if(!account)return '';
 const key=rotationStorageKey(account,'last:'+slot);
 let row=rotationMemory.get(key);
 // Los registros antiguos sin fecha no deben bloquear un espacio para siempre.
 if(!row)try{row=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
 if(!Number.isFinite(row?.at)||row.at>Date.now()||Date.now()-row.at>=ROTATION_PAUSE_MS)return '';
 return /^[A-Za-z0-9_-]{3,128}\|[A-Za-z0-9_-]{3,128}$/.test(row.last)?row.last:'';
}
function writeLastCreative(account,slot,creative){
 const key=rotationStorageKey(account,'last:'+slot);
 const row={last:creative,at:Date.now()};
 rotationMemory.set(key,row);
 try{localStorage.setItem(key,JSON.stringify(row))}catch(_){}
}
function rotationExclusions(account,placement,slot){
 const keys=[lastCreativeKey(account,slot),lastCreativeKey(account,placement)];
 for(const [other,ad] of recommendations){
  if(other===slot||ad.expiresAt<=Date.now()||completedSelections.has(ad.selectionToken))continue;
  const otherPlacement=VERTICAL_PLACEMENTS.includes(other)?other:'banner';
  if(otherPlacement===placement)keys.push(publicCreativeKey(ad.campaignId,ad.adId));
 }
 return [...new Set(keys.filter(Boolean))].slice(0,12);
}
function rotationRequest(placement,slot,sessionId,account,failed=[]){
 const payload={placement,slot,sessionId,audienceVersion:2,fullHD:placement!=='banner',excludedCreativeKeys:[],recentCreativeKeys:[]};
 if(placement==='interaction'){
  const entry=recommendations.get('entry')
  if(entry?.expiresAt>Date.now()&&!completedSelections.has(entry.selectionToken))payload.pairedCampaign=entry.campaignId
 }
 for(const key of new Set([...rotationExclusions(account,placement,slot),...failed])){
  if(!key||payload.excludedCreativeKeys.length>=12)break;
  payload.excludedCreativeKeys.push(key);
  if(JSON.stringify(payload).length>2900){payload.excludedCreativeKeys.pop();break;}
 }
 for(const key of rotationHints(account,placement,slot)){
  payload.recentCreativeKeys.push(key);
  if(JSON.stringify(payload).length>2900){payload.recentCreativeKeys.pop();break;}
 }
 return payload;
}
function rememberVisibleCreative(ad,slot){
 if(!audienceIsCurrent())return;
 const account=signedInAccount(),placement=VERTICAL_PLACEMENTS.includes(slot)?slot:'banner';
 const creative=publicCreativeKey(ad.campaignId,ad.id);
 if(!account||!creative)return;
 writeLastCreative(account,slot,creative);
 writeLastCreative(account,placement,creative);
 const key=rotationStorageKey(account,placement);
 const row={at:Date.now(),keys:[creative,...readRotation(account,placement).filter(x=>x!==creative)].slice(0,ROTATION_MAX)};
 rotationMemory.set(key,row);
 if(rotationMemory.size>64)rotationMemory.delete(rotationMemory.keys().next().value);
 try{localStorage.setItem(key,JSON.stringify(row))}catch(_){}
}
function rotationHints(account,placement,slot){
 const current=[];
 for(const [other,ad] of recommendations){
  if(other===slot||ad.expiresAt<=Date.now()||completedSelections.has(ad.selectionToken))continue;
  const otherPlacement=VERTICAL_PLACEMENTS.includes(other)?other:'banner';
  if(otherPlacement===placement){const key=publicCreativeKey(ad.campaignId,ad.adId);if(key)current.push(key)}
 }
 return [...new Set([...current,...readRotation(account,placement)])].slice(0,ROTATION_MAX);
}

function retryRecommendations(ms){
 if(recommendationRetry)clearTimeout(recommendationRetry);
 recommendationRetry=setTimeout(()=>{recommendationRetry=0;if(config.enabled&&audienceIsCurrent()&&!document.hidden)void refreshRecommendations()},Math.max(250,Number(ms)||4000));
}
function clearRecommendationRetry(){if(recommendationRetry)clearTimeout(recommendationRetry);recommendationRetry=0}

function refreshRecommendations() {
 if (recommendationRequest) {
  recommendationQueued = true;
  return recommendationRequest;
 }
 recommendationRequest = loadRecommendations().finally(() => {
  recommendationRequest = null;
  if (recommendationQueued) {
   recommendationQueued = false;
   void refreshRecommendations();
  }
 });
 return recommendationRequest;
}

function verticalApi(placement) {
 return placement === 'entry' ? window.TaskFlowEntryAdV56 : window.TaskFlowInteractionAdV57;
}

async function loadRecommendations() {
 if (!adsPermitted() || !audienceIsCurrent()) {
  applyWhenReady();
  return;
 }
 const sessionId = analyticsSessionId();
 if (!sessionId) { settleUnavailable(); return; }
 const scope = audienceScope;
 const revision = catalogRevision;
 const topic = selectedTopic;
 const token = await deliveryToken();
 if (scope !== audienceScope || revision !== catalogRevision || !audienceIsCurrent()) return;
 if (!token) { settleUnavailable(); retryRecommendations(4000); return; }
 const slots = bannerSlots().filter(slot => document.getElementById(slot))
  .map(slot => ({placement: 'banner', slot}));
 for (const placement of VERTICAL_PLACEMENTS) {
  const api = verticalApi(placement);
  if (!api?.hasShown?.() && (!api?.isRunning?.() || (placement==='entry'&&api?.isPromo?.()))) slots.push({placement, slot: placement});
 }
 const requestSlot=async ({placement, slot}) => {
  if(scope!==audienceScope||revision!==catalogRevision||!audienceIsCurrent())return;
  const failures=placement==='banner'?bannerFailures:verticalFailures;
  // Otra ubicación puede haber detectado el fallo de este mismo archivo.
  // Conservar la reserva solo si aún corresponde a un anuncio reproducible.
  if (selectedCreatives(placement,slot,failures).length) return;
  if ((emptyChecks.get(slot)||0)>Date.now())return;
  recommendations.delete(slot);
  const candidates = catalog.filter(ad => ad.placement === placement && adEligible(ad));
  // No depender de que el listado de Firestore llegue antes de la selección.
  // Solo usar recuperación para ubicaciones verticales y sesiones autorizadas.
  const direct=!candidates.length&&placement!=='banner'&&(!lastRefresh||!!lastError||!catalog.length||catalog.every(ad=>ad.direct));
  if (!candidates.length&&!direct) return;
  if(direct&&checkedSlots.has(slot)&&Date.now()-lastDirectCheck[slot]<12000)return;
  if(direct)lastDirectCheck[slot]=Date.now();
  const failed=candidates.filter(ad=>(failures.get(ad.src)||0)>Date.now());
  const payload=rotationRequest(placement,slot,sessionId,scope,failed.map(ad=>publicCreativeKey(ad.campaignId,ad.id)));
  if(direct)payload.resolveCreative=true;
  if(!direct&&candidates.every(ad=>failed.includes(ad)||payload.excludedCreativeKeys.includes(publicCreativeKey(ad.campaignId,ad.id)))){
   if(placement==='entry')document.dispatchEvent(new Event('taskflow:entry-unavailable'));
   recommendations.delete(slot);checkedSlots.add(slot);applyWhenReady();return;
  }
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 12000);
  let selected = null,empty=false,restored=null;
  try {
   const response = await fetch(SELECTION_URL, {
    method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
    signal: abort.signal, headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token},
    body: JSON.stringify(payload),
   });
   if (response.ok) {
    const {campaignId, adId, selectionToken, adCode, profiles,piece} = await response.json();
    if(direct&&piece&&piece.campaignId===campaignId&&Array.isArray(piece.ads)&&piece.ads.length===1){
     restored=normalizeCampaign(piece).find(ad=>ad.id===adId&&ad.placement===placement&&adEligible(ad));
     if(restored)candidates.push(restored);
    }
    empty=campaignId===null;
    if (typeof selectionToken === 'string' && /^[a-f0-9-]{36}$/i.test(selectionToken) &&
        candidates.some(ad => ad.campaignId === campaignId && ad.id === adId && (failures.get(ad.src)||0)<=Date.now()) &&
        !payload.excludedCreativeKeys.includes(publicCreativeKey(campaignId,adId)) &&
        !rotationExclusions(scope,placement,slot).includes(publicCreativeKey(campaignId,adId))) {
     selected = {campaignId, adId, selectionToken, profiles,
      adCode: /^[0-9]{6}$/.test(String(adCode||'')) ? String(adCode) : '',
      expiresAt: Date.now() + (placement === 'banner' ? 30000 : 900000)};
    }
   }
  } catch (_) {} finally { clearTimeout(timer); }
  if (scope !== audienceScope || revision !== catalogRevision || !audienceIsCurrent()) return;
  if(placement==='entry'&&verticalApi(placement)?.hasShown?.())return;
  if(empty)emptyChecks.set(slot,Date.now()+(Date.now()-catalogChangedAt<6000?1000:10000));
  if(direct&&!selected&&!empty)retryDirectSelection(slot,scope);
  if(placement==='entry'&&empty)document.dispatchEvent(new Event('taskflow:entry-unavailable'));
  checkedSlots.add(slot);
  if (selected && !completedSelections.has(selected.selectionToken)) {
   if(restored){
    catalog=catalog.filter(a=>!a.direct||a.placement!==placement);
    catalog.push({...restored,direct:true});
   }
   recommendations.set(slot, selected);
  }
  else recommendations.delete(slot);
  applyWhenReady();
 };
 // El ingreso y la interacción no esperan las solicitudes de banners.
 // Los banners se seleccionan en orden para evitar duplicados simultáneos.
 const vertical=slots.filter(x=>x.placement!=='banner');
 const requestVertical=async()=>{
  // Entry stays first. Coordinate the next placement only when campaigns overlap.
  const pending=vertical.find(x=>x.placement==='entry');
  const next=vertical.find(x=>x.placement==='interaction');
  const initial=new Set(catalog.filter(x=>x.placement==='entry').map(x=>x.campaignId));
  if(pending&&next&&(!catalog.length||initial.size>0&&catalog.some(x=>x.placement==='interaction'&&initial.has(x.campaignId)))){
   await requestSlot(pending);
   await requestSlot(next);
  }else await Promise.all(vertical.map(requestSlot));
 };
 await Promise.all([requestVertical(),(async()=>{for(const slot of slots.filter(x=>x.placement==='banner'))await requestSlot(slot)})()]);
 applyWhenReady();
 if (slots.some(({slot,placement}) => !recommendations.has(slot) && catalog.some(ad => ad.placement === placement && adEligible(ad)))) {
  const age = Date.now() - catalogChangedAt;
  retryRecommendations(age < 2500 ? 1100 : age < 6500 ? 2600 : 12000);
 } else clearRecommendationRetry();
}

function retryDirectSelection(slot,scope){
 setTimeout(()=>{
  if(!document.hidden&&scope===audienceScope&&audienceIsCurrent()&&!recommendations.has(slot)&&!catalog.some(ad=>ad.placement===slot)&&!verticalApi(slot)?.hasShown?.()){
   checkedSlots.delete(slot);void refreshRecommendations();
  }
 },2200);
}
function settleUnavailable() {
 for (const slot of [...bannerSlots(), ...VERTICAL_PLACEMENTS]) checkedSlots.add(slot);
 applyWhenReady();
}

const LEGACY_TYPES=Object.freeze(['banner','interstitial','native_profile','native_menu','in_chat','rewarded_video']);
let config={enabled:true,adminUrl:null,refreshMs:10000};
let catalog=[],rawCampaigns=[],lastRefresh=0,lastServerCheck=0,refreshTimer=0,refreshing=null,lastError='';
let refreshEpoch=-1,followUpRefresh=false;
let slotObserver=null,slotUpdateQueued=false;
let selectedTopic = '';
let audienceState = 'pending', audienceScope = '', authSettled = false;
let catalogRevision = 0, catalogSignature = '', catalogChangedAt = 0;
let withdrawnUid = '', areaSyncRequest = null;
const audienceDeadline = Date.now() + 16000;

async function deliveryToken() {
 let timer;
 try {
  return await Promise.race([
   window.TaskFlowFirebase?.getIdToken?.(),
   new Promise(resolve => { timer = setTimeout(() => resolve(null), 5000); }),
  ]);
 } catch (_) { return null; } finally { clearTimeout(timer); }
}

const audienceKey = account => account ? account : '';
const audienceIsCurrent = () => adsPermitted() && navigator.onLine !== false && audienceState === 'available' &&
 audienceKey(signedInAccount(), sectionTopic()) === audienceScope;

// Never select new paid ads offline. Only finish the same already approved,
 // buffered vertical creative, without bypassing age, account or no-ads rules.
function canPreserveOfflineVertical(placement,api,active){
 return navigator.onLine===false&&adsPermitted()&&audienceState==='available'&&
  audienceKey(signedInAccount())===audienceScope&&Boolean(active)&&api?.isSponsored?.()===true&&api?.canFinishOffline?.()===true&&
  catalog.some(ad=>ad.placement===placement&&ad.campaignId===active.campaignId&&ad.id===active.id&&ad.renderRevision===active.renderRevision&&adEligible(ad));
}
function clearSelections(preservePlaying=false) {
 recommendations.clear();
 checkedSlots.clear();emptyChecks.clear();
 bannerStatus.clear();
 for (const slot of bannerSlots()) window.TaskFlowAdsV50?.render?.(slot, null, false);
 for (const placement of VERTICAL_PLACEMENTS) {
  const api = verticalApi(placement);
  if(preservePlaying&&canPreserveOfflineVertical(placement,api,activeVerticalAds[placement]))continue;
  activeVerticalAds[placement] = null;
  api?.setCreative(null);
  if (api?.isSponsored?.()) api.close(true);
 }
}

function withdrawPreviousArea() {
 const account = signedInAccount();
 if (!account || !config.enabled || areaSyncRequest || navigator.onLine === false || selectedAdArea()) return;
 const key = 'taskflow_ads_area_withdrawn_v162:' + account;
 if (account === withdrawnUid) return;
 try { if (localStorage.getItem(key) === '1') return; } catch (_) {}
 areaSyncRequest = (async () => {
  const token = await deliveryToken();
  if (!token || account !== signedInAccount()) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
   const response = await fetch(GEO_WITHDRAW_URL, {
    method:'POST', mode:'cors', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
    signal:controller.signal, headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:'{}',
   });
   if (response.ok) {
    withdrawnUid = account;
    try { localStorage.setItem(key,'1'); } catch (_) {}
   }
  } catch (_) {} finally { clearTimeout(timeout); }
 })().finally(() => {
  areaSyncRequest = null;
  const next = signedInAccount();
  if (next && next !== account) withdrawPreviousArea();
 });
}

function validHTTPS(value){
 if(typeof value!=='string'||!value.trim())return '';
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch(_){return ''}
}
function communityDestination(value){
 const m=String(value||'').match(/^https:\/\/novaprimegt-coder\.github\.io\/TaskFlow_Sistem\/#oferta=([a-f0-9-]{36})\.(\d{1,9})\.(curso|rutina|grupo|reto|coleccion)$/);
 return m?{id:m[1],version:Number(m[2]),kind:m[3]==='coleccion'?'colección':m[3]}:null;
}
function trackedDestination(ad){
 if(communityDestination(ad?.destination))return ad.destination;
 const original=validHTTPS(ad?.destination);
 if(!original)return '';
 if(!['traffic','leads','sales','app'].includes(String(ad?.objective||''))||!/^[a-f0-9-]{36}$/i.test(String(ad?.selectionToken||'')))return original;
 const u=new URL(original);
 // Las tiendas de aplicaciones y mensajerías externas no deben recibir parámetros desconocidos.
 if(['play.google.com','apps.apple.com','wa.me','api.whatsapp.com','t.me','m.me'].includes(u.hostname.toLowerCase()))return original;
 u.searchParams.set('tf_ads_click',ad.selectionToken);
 u.searchParams.set('tf_ads_campaign',String(ad.campaignId||''));
 return u.href;
}
function normText(v){return String(v||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es')}
function countryCode(v){const c=normText(v);return c==='guatemala'||c==='gt'?'GT':c.toUpperCase()}
function decode(v){
 if(!v||typeof v!=='object')return null;
 if('stringValue'in v)return v.stringValue;
 if('integerValue'in v)return Number(v.integerValue);
 if('doubleValue'in v)return Number(v.doubleValue);
 if('booleanValue'in v)return !!v.booleanValue;
 if('timestampValue'in v)return v.timestampValue;
 if('nullValue'in v)return null;
 if(v.arrayValue)return (v.arrayValue.values||[]).map(decode);
 if(v.mapValue){const out={};const f=v.mapValue.fields||{};Object.keys(f).forEach(k=>out[k]=decode(f[k]));return out}
 return null
}
function documentData(doc){
 const out={id:String(doc&&doc.name||'').split('/').pop()||''},f=doc&&doc.fields||{};
 Object.keys(f).forEach(k=>out[k]=decode(f[k]));return out
}
const campaignDayFormatter = new Intl.DateTimeFormat('en-CA', {
 timeZone:'America/Guatemala', year:'numeric',month:'2-digit',day:'2-digit',
});
function dateEligible(c){
 const parts = campaignDayFormatter.formatToParts(new Date());
 const today = ['year','month','day'].map(type => parts.find(part => part.type === type)?.value).join('-');
 return (!c.start || /^\d{4}-\d{2}-\d{2}$/.test(c.start) && c.start <= today) &&
  (!c.end || /^\d{4}-\d{2}-\d{2}$/.test(c.end) && c.end >= today);
}
function comparableAdArea(value,kind) {
 const text=normText(value);
 if(kind==='region')return text.replace(/^(?:departamento\s+de(?:l)?|departamento|depto\.?|provincia\s+de|provincia|estado\s+de|estado|region\s+de|region)\s+/,'').trim();
 if(kind==='city')return text.replace(/^(?:municipio\s+de|municipio|ciudad\s+de|ciudad)\s+/,'').trim();
 return text;
}
// El servidor valida edad, ubicación aproximada, intereses por clics y autorización.
// La precalificación local nunca usa datos de rutinas ni una zona escrita a mano.
function targetEligible(target) {
 return !target.radius && !target.neighborhood;
}
function adEligible(ad) {
 return targetEligible(ad.target);
}

// Eventos de anuncios servidos. Los clics e impresiones se cuentan en el servidor.
// Los contadores NO representan personas únicas, compras ni conversiones externas.
let analyticsSession='',analyticsTrackingBound=false;
const activeVerticalAds={entry:null,interaction:null};
const impressionSeen=new Map(),impressionConfirmations=new Map();
function analyticsSessionId(){
 if(analyticsSession)return analyticsSession;
 try{analyticsSession=sessionStorage.getItem('tfads_analytics_session_v1')||''}catch(_){}
 if(!/^[a-f0-9-]{24,80}$/i.test(analyticsSession)){
  try{
   if(typeof crypto?.randomUUID==='function')analyticsSession=crypto.randomUUID();
   else if(typeof crypto?.getRandomValues==='function'){
    const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);
    bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
    const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    analyticsSession=h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
   }else analyticsSession='';
  }catch(_){analyticsSession=''}
  if(analyticsSession)try{sessionStorage.setItem('tfads_analytics_session_v1',analyticsSession)}catch(_){}
 }
 return analyticsSession;
}
// Diagnóstico agregado local. Los eventos se confirman solo en el servicio de entrega.
// Nunca se considera una petición enviada como una impresión o clic confirmado.
const ANALYTICS_DIAG_KEY='taskflow_ads_analytics_delivery_v1';
function telemetryDiagnostic(kind,state,error){
 try{
  const allowed=['attempted','acknowledged','failed'];if(!allowed.includes(state))return;
  const saved=JSON.parse(localStorage.getItem(ANALYTICS_DIAG_KEY)||'{}');
  const now=Date.now(),record=saved&&typeof saved==='object'?saved:{};
  if(!record.since||now-record.since>30*86400000)Object.assign(record,{since:now,attempted:{},acknowledged:{},failed:{},lastError:''});
  if(!record[state]||typeof record[state]!=='object')record[state]={};
  record[state][kind]=Math.max(0,Number(record[state][kind])||0)+1;
  record.lastAt=now;
  if(state==='failed')record.lastError=String(error||'No se confirmó el registro').slice(0,115);
  if(state==='acknowledged')record.lastSuccessAt=now;
  localStorage.setItem(ANALYTICS_DIAG_KEY,JSON.stringify(record));
 }catch(_){}
}
async function confirmAdEvent(payload,isClick=false){
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  let response;
  try{
   const headers={'Content-Type':'application/json'};
   if(isClick&&window.TaskFlowFirebase?.getAdsConsent?.()===true){
    const userToken=await deliveryToken().catch(()=>null);
    if(userToken)headers.Authorization='Bearer '+userToken;
   }
   response=await fetch(CONFIRM_URL,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    keepalive:true,headers,body:payload,signal:controller.signal});
   if(response.ok){
    const confirmation=await response.json();
    if(confirmation?.ok===true)return;
    throw new Error('Entrega sin confirmación válida');
   }
   throw new Error('No se pudo confirmar la entrega (HTTP '+response.status+')');
  }catch(error){
   const retryable=!response||response.status===408||response.status===429||response.status>=500;
   if(!retryable||attempt===2)throw error;
  }finally{clearTimeout(timeout)}
  await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
 }
}
function recordAdEvent(type,ad,slot){
 if(ad?.general)return;
 if(!adsPermitted()||!ad||!['impression','click'].includes(type)||!catalog.some(x=>x.id===ad.id&&x.campaignId===ad.campaignId&&x.src===ad.src))return;
 const sessionId=analyticsSessionId();if(!sessionId)return;
 const selectionToken=ad.selectionToken||(bannerStatus.get(slot)?.selectionToken||'');
 if(!/^[a-f0-9-]{36}$/i.test(selectionToken))return;
 const base={campaignId:ad.campaignId,adId:ad.id,slot:String(slot||ad.placement).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,50),sessionId,selectionToken};
 telemetryDiagnostic(type,'attempted');
 const job=(async()=>{
  // El servidor deduplica por evento y selección incluso si se perdió la primera respuesta.
  const payload=JSON.stringify({...base,event:type});
  await confirmAdEvent(payload,type==='click');
  telemetryDiagnostic(type,'acknowledged');
 })();
 if(type==='impression'){
  impressionConfirmations.set(selectionToken,job);
  if(impressionConfirmations.size>500)impressionConfirmations.delete(impressionConfirmations.keys().next().value);
 }
 void job.catch(error=>{
  telemetryDiagnostic(type,'failed','No se confirmó la entrega');
  console.warn('TaskFlow ADS: evento no confirmado',String(error?.message||'Sin conexión'));
 });
 return job;
}
function clickDestination(e,ad,slot,token){
 const dest=communityDestination(ad.destination);
 if(!dest){recordAdEvent('click',ad,slot);return}
 e.preventDefault();
 const who=window.TaskFlowFirebase?.getUser?.()?.uid;
 const reveal=()=>{
   if(!who||who!==window.TaskFlowFirebase?.getUser?.()?.uid)return;
   if((slot==='entry'||slot==='interaction')&&verticalApi(slot)?.isRunning?.()){setTimeout(reveal,200);return}
   // openAd rechecks the click on the server, including after a lost receipt.
   window.TaskFlowCommunities?.openAd(dest,token);
 };
 const go=async()=>{
   const impression=impressionConfirmations.get(token);
   if(impression)await impression.catch(()=>{});
   await recordAdEvent('click',{...ad,selectionToken:token},slot);
 };
 void go().then(reveal,reveal);
}
// Viewable-impression rule for ADS: at least half the ad area visible continuously
// for one second while the document stays visible. This is not a claim of
// externally certified viewability, unique reach or human attention.
const pendingViewChecks=new Map();
function visibleRect(el){
 if(!el||document.hidden||el.isConnected===false)return false;
 if (el.matches('.tf50-ad-slot')) {
  if (document.getElementById('tfEntryCover')) return false;
  if (document.querySelector('#tfEntryAdV56.open,#tfInteractionAdV57.open,#tfPermissionGateT52:not([hidden]),#tfPayPalNoAdsModal:not([hidden])')) return false;
  const foreground = document.querySelector('#windowContainer.open') || document.querySelector('#sideMenu.open');
  if (foreground && !foreground.contains(el)) return false;
 }
 const r=el.getBoundingClientRect();
 if(!Number.isFinite(r.width)||!Number.isFinite(r.height)||r.width<=5||r.height<=5)return false;
 const w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(0,r.left));
 const h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top));
 return w*h>=r.width*r.height*.5;
}
function adMediaPlaying(media){
 return !!media&&(media.tagName==='IMG'?media.complete&&media.naturalWidth>0:
  media.tagName==='VIDEO'&&!media.paused&&!media.ended&&media.readyState>=2&&media.currentTime>0);
}
function recordVisibleAd(ad,slot,element){
 if(!ad||!visibleRect(element))return;
 if(ad.general){recordGeneralView(ad,slot);return}
 const token=ad.selectionToken||(bannerStatus.get(slot)?.selectionToken||'');
 if(!/^[a-f0-9-]{36}$/i.test(token))return;
 const key=slot+':'+ad.campaignId+':'+ad.id+':'+token;
 if(impressionSeen.has(key)||pendingViewChecks.has(key))return;
 const obj={handle:0,started:0,last:0};
 const check=now=>{
  if(!pendingViewChecks.has(key))return;
  const displayed=slot==='entry'||slot==='interaction'?activeVerticalAds[slot]:bannerStatus.get(slot);
  const matching=displayed&&displayed.id===ad.id&&displayed.selectionToken===token;
  if(!matching||!visibleRect(element)||((slot==='entry'||slot==='interaction')&&!adMediaPlaying(element.querySelector('img,video')))){
   pendingViewChecks.delete(key);return;
  }
  // Discontinuities (background tabs / stalled animations) restart the full second.
  if(!obj.started||now-obj.last>250)obj.started=now;
  // Rotación desde la primera visibilidad real; la impresión facturable conserva su segundo completo.
  if(!obj.rotationRecorded){obj.rotationRecorded=true;rememberVisibleCreative(ad,slot);}
  obj.last=now;
  if(now-obj.started>=1000){
   pendingViewChecks.delete(key);
   impressionSeen.set(key,now);
   if(impressionSeen.size>500)impressionSeen.delete(impressionSeen.keys().next().value);
   recordAdEvent('impression',ad,slot);
   return;
  }
  obj.handle=requestAnimationFrame(check);
 };
 pendingViewChecks.set(key,obj);
 obj.handle=requestAnimationFrame(check);
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 for(const x of pendingViewChecks.values())cancelAnimationFrame(x.handle);
 pendingViewChecks.clear();
});
function bindAnalyticsTracking(){
 if(analyticsTrackingBound)return;analyticsTrackingBound=true;
 document.addEventListener('taskflow:ads-media-visible',e=>{
  const slot=e.detail?.placement;
  if(!['entry','interaction'].includes(slot))return;
  const root=document.getElementById(slot==='entry'?'tf56EntryStage':'tf57TouchStage');
  const ad=activeVerticalAds[slot];
  if(ad&&root){const media=root.querySelector('img,video');if(adMediaPlaying(media))recordVisibleAd(ad,slot,root)}
 });
 document.addEventListener('click',e=>{
  const target=e.target?.closest?.('a');
  if(!target||!target.href||target.classList.contains('tf158-promo'))return;
  const banner=target.closest('.tf50-ad-slot');
  if(banner){
   const status=bannerStatus.get(banner.id),ad=status&&catalog.find(x=>x.id===status.id&&x.src===status.src&&x.placement==='banner');
   if(ad&&status&&target.href===trackedDestination({...ad,selectionToken:status.selectionToken})){
   const media=banner.querySelector('img');
   if(media?.complete&&media.naturalWidth>0)recordVisibleAd(ad,banner.id,banner);
   clickDestination(e,ad,banner.id,status.selectionToken);
  }
   return;
  }
  const entry=target.closest('#tfEntryAdV56');
  const interaction=target.closest('#tfInteractionAdV57');
  const placement=entry?'entry':interaction?'interaction':'';
  const ad=activeVerticalAds[placement];
  if(ad&&target.href===trackedDestination(ad)){
   const stage=document.getElementById(placement==='entry'?'tf56EntryStage':'tf57TouchStage');
   const media=stage?.querySelector('img,video');
   if(adMediaPlaying(media))recordVisibleAd(ad,placement,stage);
   clickDestination(e,ad,placement,ad.selectionToken);
  }
 },true);
 const checkVisibleImpressions=()=>{
  for(const placement of VERTICAL_PLACEMENTS){
   const ad=activeVerticalAds[placement];
   if(!ad||!verticalApi(placement)?.isSponsored?.())continue;
   const stage=document.getElementById(placement==='entry'?'tf56EntryStage':'tf57TouchStage');
   if(stage&&adMediaPlaying(stage.querySelector('img,video')))recordVisibleAd(ad,placement,stage);
  }
  for(const slot of bannerSlots()){
   const status=bannerStatus.get(slot),el=document.getElementById(slot);
   const ad=status&&catalog.find(x=>x.id===status.id&&x.src===status.src&&x.placement==='banner');
   if(ad&&el){const img=el.querySelector('img');if(img?.complete&&img.naturalWidth>0)recordVisibleAd(ad,slot,el)}
  }
 };
 document.addEventListener('taskflow:home-visible',checkVisibleImpressions);
 window.addEventListener('scroll',checkVisibleImpressions,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVisibleImpressions()});
 window.addEventListener('resize',checkVisibleImpressions,{passive:true});
 setInterval(()=>{if(!document.hidden)checkVisibleImpressions()},12000);
}

const OBJECTIVE_CTA=Object.freeze({awareness:'Conocer la marca',traffic:'Visitar sitio web',engagement:'Participar',leads:'Solicitar información',sales:'Comprar ahora',app:'Descargar aplicación'});
function ctaForObjective(c,destination){
 if(communityDestination(destination))return 'Ver contenido patrocinado';
 return OBJECTIVE_CTA[c?.objective]||OBJECTIVE_CTA.awareness;
}
function normalizeCampaign(c){
 if(!c||c.status!=='active'||c.approvalStatus!=='approved'||!dateEligible(c))return [];
 if(!Array.isArray(c.ads))return [];
 const target={country:c.country,region:c.region,city:c.city,neighborhood:c.neighborhood,
  ageMin:Number(c.ageMin)||18,ageMax:Number(c.ageMax)||65,radius:Number(c.radius)||0};
 const interestTopics=Array.isArray(c.interestTopics)?c.interestTopics.filter(t=>typeof t==='string').slice(0,10).sort():[];
 const scopeRevision=JSON.stringify([target,interestTopics,c.start,c.end]);
 return c.ads.map(a=>{
   if(!a||typeof a!=='object')return null;
   const placement=a.placement??c.placement;
   if(!['banner','entry','interaction'].includes(placement))return null;
   const src=validHTTPS(a.src),destination=a.destination?validHTTPS(a.destination):'';
   const type=String(a.type||'image').toLowerCase();
   if(!src||!['image','gif','video'].includes(type))return null;
   if(placement==='banner'&&type==='video')return null;
   const width=Number(a.width)||0,height=Number(a.height)||0,duration=Number(a.duration)||0;
   if(placement==='banner'&&!((width===1200&&height===180)||(width===2400&&height===360)))return null;
   if((placement==='entry'||placement==='interaction')&&!((width===1080&&height===1920)||(width===2160&&height===3840)))return null;
   if(type==='video'&&(!Number.isFinite(duration)||duration<9.95||duration>180.05))return null;
   const renderRevision=JSON.stringify([scopeRevision,placement,src,destination,type,width,height,duration,a.sound,c.objective]);
   return {target,interestTopics,renderRevision,id:String(a.id||c.id).slice(0,140),campaignId:String(c.campaignId||c.id||'').slice(0,140),placement,type,src,destination,mediaWidth:width,mediaHeight:height,duration,objective:c.objective||'awareness',ctaLabel:ctaForObjective(c,destination),sound:type==='video'&&a.sound===true};
 }).filter(Boolean)
}
const bannerFailures = new Map(), bannerStatus = new Map(), bannerBusy = new Set();
const verticalFailures = new Map();
const lastDirectCheck={entry:0,interaction:0};
const IMAGE_TIMEOUT_MS = 16000, BANNER_RETRY_MS = 60000;

function selectedCreatives(placement, slot, failures) {
 const selected = recommendations.get(slot);
 if (!audienceIsCurrent() || !selected || selected.expiresAt <= Date.now() ||
     completedSelections.has(selected.selectionToken)) return [];
 return catalog.filter(ad => ad.placement === placement && ad.campaignId === selected.campaignId &&
  ad.id === selected.adId && adEligible(ad) && (failures.get(ad.src) || 0) <= Date.now())
  .sort((a, b) => b.mediaWidth - a.mediaWidth)
  .map(ad => ({...ad, selectionToken: selected.selectionToken, adCode: selected.adCode, profiles: selected.profiles}));
}
function queueBanner(slot) {
 if (document.getElementById(slot)) void displayBanner(slot);
 else bannerStatus.delete(slot);
}
function bannerCandidates(slot) {
 return selectedCreatives('banner', slot, bannerFailures);
}
function validBannerPixels(img){
 const w=img.naturalWidth,h=img.naturalHeight;
 return (w===1200&&h===180)||(w===2400&&h===360);
}
async function testedBanner(ad){
 if(!ad||!ad.src)return null;
 const img=await window.TaskFlowAdsV50.prepareBanner(ad);
 if(!img)bannerFailures.set(ad.src,Date.now()+BANNER_RETRY_MS);
 else bannerFailures.delete(ad.src);
 return img;
}
function bannerNode(ad,img){
 if(!img)return null;
 if(/^[0-9]{6}$/.test(String(ad.adCode||'')))img.dataset.tfAdCode=String(ad.adCode);
 if(!ad.destination)return img;
 const a=document.createElement('a');a.href=trackedDestination(ad);a.target='_blank';
 a.rel='sponsored noopener noreferrer';a.referrerPolicy='no-referrer';
 a.setAttribute('aria-label',ad.ctaLabel||'Abrir anuncio');
 a.title=ad.ctaLabel||'Abrir anuncio';
 a.dataset.tfAdCta=ad.ctaLabel||'Conocer más';
 a.className='tf-ads-cta-link';
 if(/^[0-9]{6}$/.test(String(ad.adCode||'')))a.dataset.tfAdCode=String(ad.adCode);
 // No agregar un segundo hijo: TaskFlowAdsV50 exige A > IMG exclusivamente.
 a.appendChild(img);
 return a;
}
function canShowPromo(placement, slot) {
 // V186: el inventario remoto puede tardar; mantener la promoción ya
 // existente hasta recibir un anuncio aprobado. Sin alterar la ubicación.
 // Nunca mostrar publicidad si la cuenta tiene la exención verificada o
 // mientras su permiso publicitario permanezca sin confirmar.
 return adsPermitted();
}

async function displayBanner(slot) {
 if (bannerBusy.has(slot)) return;
 const element = document.getElementById(slot);
 if (!element) return;
 const selected = recommendations.get(slot);
 const live = element.querySelector('img');
 const current = bannerStatus.get(slot);
 const approved = audienceIsCurrent() && current && catalog.some(ad => ad.placement === 'banner' &&
  ad.campaignId === current.campaignId && ad.id === current.id && ad.renderRevision === current.renderRevision && adEligible(ad));
 if (approved && live?.complete && validBannerPixels(live) &&
     current.selectionToken === selected?.selectionToken && selected.expiresAt > Date.now()) return;
 const candidates = bannerCandidates(slot);
 if (!candidates.length) {
  bannerStatus.delete(slot);
  window.TaskFlowAdsV50.render(slot, null, canShowPromo('banner', slot));
  return;
 }
 if (!approved) window.TaskFlowAdsV50.render(slot, null, false);
 bannerBusy.add(slot);
 try {
  for (const ad of candidates) {
   const img = await testedBanner(ad);
   if (!audienceIsCurrent() || recommendations.get(slot)?.selectionToken !== ad.selectionToken) return;
   if (!img || !catalog.some(item => item.placement === 'banner' && item.campaignId === ad.campaignId &&
       item.id === ad.id && item.renderRevision === ad.renderRevision && adEligible(item))) continue;
   const currentElement = document.getElementById(slot);
   if (!currentElement) return;
   if (window.TaskFlowAdsV50.render(slot, bannerNode(ad, img))) {
    bannerStatus.set(slot, {...ad, at: Date.now()});
    recordVisibleAd(ad, slot, currentElement);
    return;
   }
  }
  bannerStatus.delete(slot);
  if(recommendations.get(slot)===selected){
   recommendations.delete(slot);
   void refreshRecommendations();
  }
  window.TaskFlowAdsV50.render(slot, null, canShowPromo('banner', slot));
 } catch (error) {
  console.warn('TaskFlow ADS: no fue posible mostrar banner', slot, error);
 } finally {
  bannerBusy.delete(slot);
  if (recommendations.get(slot) !== selected) queueBanner(slot);
 }
}

// Las vistas generales se limitan en el dispositivo. Nunca salen el contador,
// el historial ni un identificador de visitante. El servidor no da un token.
const GENERAL_URL=SELECTION_URL.replace('/choose/v161','/general/v1');
const generalKey='taskflow_general_ads_day_v1';
let generalScope='',generalItems=[],generalUntil=0,generalPending=null,generalHistory=null,generalRetry=0;
function generalAccount(){
 const auth=window.TaskFlowFirebase;
 if(!authSettled||!auth?.initialize||signedInAccount()||!adsPermitted()||navigator.onLine===false)return '';
 const kind=auth.workspaceKind?.(),user=auth.workspaceUser?.();
 if(kind==='business'&&user?.uid)return 'business:'+user.uid;
 if(kind||user)return '';
 // Una restauración fallida o una cuenta aún en comprobación no es un invitado.
 try{
  if(localStorage.getItem('taskflow_firebase_session_v1')||sessionStorage.getItem('taskflow_firebase_session_v1'))return '';
  if(auth.getMode?.()==='sdk'&&window.firebase?.auth?.().currentUser&&!auth.isAdsVisitor?.())return '';
 }catch(_){return ''}
 return 'guest';
}
function resetGeneral(){
 clearTimeout(generalRetry);generalRetry=0;
 generalPending?.abort();generalPending=null;generalItems=[];generalUntil=0;generalScope='';
}
function historyForGeneral(day){
 try{
  const saved=JSON.parse(localStorage.getItem(generalKey)||'null');
  if(saved?.day===day&&Array.isArray(saved.views))generalHistory=saved;
 }catch(_){}
 if(generalHistory?.day!==day)generalHistory={day,views:[]};
 return generalHistory.views;
}
function recordGeneralView(ad,slot){
 if(ad.viewed||ad.scope!==generalAccount())return;
 ad.viewed=true;
 const views=historyForGeneral(ad.day);
 views.push({campaign:ad.campaignId,code:ad.adCode,slot,at:Date.now()});
 if(views.length>192)views.splice(0,views.length-192);
 try{localStorage.setItem(generalKey,JSON.stringify(generalHistory))}catch(_){}
}
function generalInCatalog(ad){
 return !lastRefresh||!!lastError||catalog.some(c=>c.placement===ad.placement&&c.id===ad.id&&
  c.campaignId===ad.campaignId&&c.src===ad.src&&c.destination===ad.destination&&c.type===ad.type&&
  countryCode(c.target.country)==='ALL'&&!c.target.region&&!c.target.city&&!c.target.neighborhood&&
  !c.target.radius&&!c.interestTopics.length&&c.target.ageMin===18&&c.target.ageMax===65);
}
function generalChoice(slot){
 if(!generalScope||generalScope!==generalAccount()||generalUntil<=Date.now())return null;
 const options=generalItems.filter(ad=>ad.placement===slot&&generalInCatalog(ad)&&
   (verticalFailures.get(ad.src)||0)<=Date.now()&&dateEligible({start:ad.day,end:ad.day}));
 if(!options.length)return null;
 const views=historyForGeneral(options[0].day),last=views.filter(x=>x.slot===slot).at(-1);
 const paired=slot==='interaction'?activeVerticalAds.entry?.campaignId||views.at(-1)?.campaign:'';
 const count=ad=>views.filter(x=>x.campaign===ad.campaignId).length;
 const rank=ad=>Number(ad.adCode===last?.code)*16+Number(ad.campaignId===paired)*8+count(ad);
 const choice=options.filter(ad=>count(ad)<ad.cap&&!(ad.adCode===last?.code&&Date.now()-last.at<ROTATION_PAUSE_MS))
  .sort((a,b)=>rank(a)-rank(b))[0];
 return choice?{...choice}:null;
}
async function refreshGeneral(force=false){
 const scope=generalAccount();
 if(scope!==generalScope){resetGeneral();generalScope=scope}
 if(!scope||document.hidden||generalPending||(!force&&generalUntil>Date.now()))return;
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5500);
 generalPending=ctrl;
 clearTimeout(generalRetry);
 try{
  const business=scope!=='guest',headers={};
  if(business){
   const token=await window.TaskFlowFirebase.workspaceToken?.();
   if(!token||scope!==generalAccount())throw Error('SESSION');
   headers.Authorization='Bearer '+token;
  }
  const response=await fetch(GENERAL_URL,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
   referrerPolicy:'no-referrer',signal:ctrl.signal,headers,body:business?'{"business":true}':'{}'});
  if(!response.ok)throw Error('DELIVERY');
  const {day,items}=await response.json();
  if(scope!==generalAccount()||generalPending!==ctrl)return;
  if(!Array.isArray(items)||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('INVENTORY');
  generalItems=items.slice(0,72).flatMap(({piece,adCode,profiles,cap})=>{
   if(!/^\d{6}$/.test(adCode)||![1,2,3].includes(cap))return [];
   return normalizeCampaign(piece).filter(ad=>VERTICAL_PLACEMENTS.includes(ad.placement)&&
    !communityDestination(ad.destination)&&countryCode(ad.target.country)==='ALL'&&!ad.target.region&&!ad.target.city&&
    adEligible(ad)&&ad.target.ageMin===18&&ad.target.ageMax===65&&!ad.interestTopics.length)
    .map(ad=>({...ad,adCode,profiles,cap,day,scope,general:true}));
  });
  generalUntil=Date.now()+(generalItems.length?60000:12000);
 }catch(_){
  if(generalPending!==ctrl)return;
  generalItems=[];generalUntil=Date.now()+2000;
  generalRetry=setTimeout(()=>void refreshGeneral(),2200);
 }finally{
  clearTimeout(timer);
  if(generalPending===ctrl){generalPending=null;applyWhenReady()}
 }
}

function runtimeReady() {
 return !!(window.TaskFlowAdsV50?.render && VERTICAL_PLACEMENTS.every(slot => verticalApi(slot)?.setCreative));
}

function generalPromo(placement,creative){
 const waiting=!creative&&Boolean(generalPending);
 if(placement==='entry')window.TaskFlowAdsV50.setEntryInventoryPending?.(waiting);
 window.TaskFlowAdsV50.setPromoReady(placement,!waiting&&!creative&&canShowPromo(placement,placement));
}
function enableUnfilledVerticalPromos(placement, creative) {
 // V189: preferir anuncios segmentados aprobados, reservando la promoción ADS
 // para ubicaciones sin creativo disponible (incluida la entrega fallida).
 const catalogChecked = lastRefresh > 0 || Boolean(lastError) || navigator.onLine === false || catalog.some(ad=>ad.direct);
 const eligible = catalog.some(ad => ad.placement === placement && adEligible(ad));
 const selectionChecked = !eligible || checkedSlots.has(placement) || !audienceIsCurrent();
 if(placement==='entry'){
  const pending=!catalogChecked||audienceState==='pending'||(eligible&&!checkedSlots.has(placement)&&audienceIsCurrent());
  window.TaskFlowAdsV50.setEntryInventoryPending?.(pending);
  window.TaskFlowAdsV50.setPromoReady('entry',!pending && !creative && canShowPromo(placement,placement));
  return;
 }
 window.TaskFlowAdsV50.setPromoReady(placement,
  !creative && canShowPromo(placement, placement) && catalogChecked && selectionChecked);
}

function apply() {
 if (!runtimeReady()) return false;
 bindAnalyticsTracking();
 window.TaskFlowAdsV50.setEnabled?.(config.enabled);
 window.TaskFlowAdsV50.refresh();
 for (const slot of bannerSlots()) queueBanner(slot);
 for (const placement of VERTICAL_PLACEMENTS) {
  const api = verticalApi(placement);
  const active = activeVerticalAds[placement];
  if(canPreserveOfflineVertical(placement,api,active))continue;
  if (active && (active.general ? active.scope!==generalAccount()||!generalInCatalog(active) :
      !audienceIsCurrent() || !catalog.some(ad => ad.placement === placement &&
      ad.campaignId === active.campaignId && ad.id === active.id && ad.renderRevision === active.renderRevision && adEligible(ad)))) {
   activeVerticalAds[placement] = null;
   api.setCreative(null);
   if (api.isSponsored?.()) api.close(true);
  }
  if (!adsPermitted()) {api.setCreative(null);api.close(true);activeVerticalAds[placement]=null;continue;}
  if ((api.isRunning() && !(placement==='entry'&&api.isPromo?.())) || api.hasShown?.()) continue;
  const ad = selectedCreatives(placement, placement, verticalFailures)[0]||generalChoice(placement);
  const current=activeVerticalAds[placement];
  if (ad && current && (ad.general ? current.general&&current.adCode===ad.adCode&&current.src===ad.src :
      current.selectionToken===ad.selectionToken)) continue;
  const accepted = api.setCreative(ad ? {
   type: ad.type, src: ad.src, destination: trackedDestination(ad), ctaLabel: ad.ctaLabel, sound: ad.sound,
   mediaWidth: ad.mediaWidth, mediaHeight: ad.mediaHeight, adCode: ad.adCode,
   campaignId: ad.campaignId, creativeId: ad.id, duration: ad.duration, profiles: ad.profiles,
  } : null);
  activeVerticalAds[placement] = accepted ? ad : null;
  if(generalScope&&generalScope===generalAccount())generalPromo(placement,accepted);
  else enableUnfilledVerticalPromos(placement, accepted);
  if (accepted) document.dispatchEvent(new Event('taskflow:' + placement + '-ad-creative-ready'));
 }
 return true;
}

function observeSlots(){
 if (slotObserver || !document.documentElement || typeof MutationObserver !== 'function') return;
 slotObserver = new MutationObserver(records => {
  if (slotUpdateQueued) return;
  const changed = records.some(record => [...record.addedNodes].some(node =>
   node.nodeType === 1 && node.matches('.tf50-ad-slot')));
  if (!changed) return;
  slotUpdateQueued = true;
  requestAnimationFrame(() => {
   slotUpdateQueued = false;
   if (audienceIsCurrent() && bannerSlots().some(id => document.getElementById(id) && !recommendations.has(id))) {
    void refreshRecommendations();
   }
   apply();
  });
 });
 slotObserver.observe(document.documentElement, {childList: true, subtree: true});
}

function finishVertical(placement, rejectedSrc) {
 const ad = activeVerticalAds[placement];
 if (!ad) {
  if (!rejectedSrc && adsPermitted() && (placement === 'interaction' || !verticalApi('entry')?.hasShown?.())) {void refreshRecommendations();applyWhenReady()}
  return;
 }
 if (rejectedSrc && ad.src !== rejectedSrc) return;
 activeVerticalAds[placement] = null;
 verticalApi(placement)?.setCreative(null);
 if(ad.general){
  if(rejectedSrc)verticalFailures.set(rejectedSrc,Date.now()+BANNER_RETRY_MS);
  if(placement==='interaction'||rejectedSrc)void refreshGeneral();
  applyWhenReady();
  return;
 }
 // Si el medio no se pudo cargar, su reserva todavía es válida en servidor.
 if(!rejectedSrc)completedSelections.add(ad.selectionToken);
 if (completedSelections.size > 500) completedSelections.delete(completedSelections.values().next().value);
 if (recommendations.get(placement)?.selectionToken === ad.selectionToken) recommendations.delete(placement);
 checkedSlots.delete(placement);
 if (rejectedSrc) {
  const retryAt=Date.now()+BANNER_RETRY_MS;
  verticalFailures.set(rejectedSrc,retryAt);
  if(placement==='entry')window.TaskFlowAdsV50?.setEntryInventoryPending?.(false);
  else window.TaskFlowAdsV50?.setPromoReady?.(placement, true);
  // Reapply even if the public catalog has not changed and the server
  // returned a valid recommendation during the local cooldown.
  setTimeout(()=>{
   if(verticalFailures.get(rejectedSrc)!==retryAt)return;
   verticalFailures.delete(rejectedSrc);
   if(adsPermitted()){applyWhenReady();void refreshRecommendations()}
  },BANNER_RETRY_MS+100);
 } else if (placement === 'interaction') {
  window.TaskFlowAdsV50?.setPromoReady?.(placement, false);
 }
 if (placement === 'interaction' || rejectedSrc) {
  void Promise.resolve(impressionConfirmations.get(ad.selectionToken)).catch(() => {}).then(() => refreshRecommendations());
 }
}

for (const placement of VERTICAL_PLACEMENTS) {
 document.addEventListener('taskflow:' + placement + '-ad-complete', event => {
  finishVertical(placement);
 });
}
document.addEventListener('taskflow:home-visible',applyWhenReady);
document.addEventListener('taskflow:entry-ad-reentered', () => { void refreshGeneral(true);void refreshRecommendations(); });
document.addEventListener('taskflow:ad-media-rejected', event => {
 const {placement, src} = event.detail || {};
 if (VERTICAL_PLACEMENTS.includes(placement) && src) finishVertical(placement, src);
});
let readinessTimer=0;
function applyWhenReady(){
 observeSlots();
 if(apply()){if(readinessTimer)clearInterval(readinessTimer);readinessTimer=0;return}
 if(readinessTimer)return;
 let tries=0;readinessTimer=setInterval(()=>{
  tries++;if(apply()||tries>=120){clearInterval(readinessTimer);readinessTimer=0}
 },500)
}
function rebuildCatalog() {
 const next = rawCampaigns.flatMap(normalizeCampaign);
 const signature = JSON.stringify(next);
 if (signature !== catalogSignature || catalog.some(ad=>ad.direct)) {
  catalogSignature = signature;
  catalogRevision++;
  catalogChangedAt = Date.now();
  const previous = catalog;
  catalog = next;
  checkedSlots.clear();emptyChecks.clear();
  for (const [slot, selected] of recommendations) {
   const placement = VERTICAL_PLACEMENTS.includes(slot) ? slot : 'banner';
   const isSelected = ad => ad.placement === placement && ad.campaignId === selected.campaignId &&
    ad.id === selected.adId && adEligible(ad);
   const revisions = ads => ads.filter(isSelected).map(ad => ad.renderRevision).sort().join('|');
   if (!catalog.some(isSelected) || revisions(previous) !== revisions(catalog)) recommendations.delete(slot);
  }
  document.dispatchEvent(new CustomEvent('taskflow:ads-catalog-updated', {detail: {available: catalog.length}}));
 }
 applyWhenReady();
 void refreshRecommendations();
}

const SDK_ROOT = 'https://www.gstatic.com/firebasejs/12.18.0/';
let liveUnsubscribe = null, liveStarting = null, liveConnected = false;
let liveEpoch = 0, liveSerial = 0, liveRetry = 0;
function loadCatalogSdk(file, available) {
 if (available()) return Promise.resolve();
 return new Promise((resolve, reject) => {
  const src = SDK_ROOT + file;
  const present = [...document.scripts].find(tag => tag.src === src);
  const script = present || document.createElement('script');
  const done = () => {
   clearTimeout(timer);
   script.removeEventListener('load',done);
   script.removeEventListener('error',done);
   if (available()) resolve();
   else {
    if (!present) script.remove();
    reject(new Error('SDK de catálogo no disponible'));
   }
  };
  const timer = setTimeout(done,7000);
  script.addEventListener('load',done,{once:true});
  script.addEventListener('error',done,{once:true});
  if (!present) {
   script.src = src;
   script.crossOrigin = 'anonymous';
   document.head.appendChild(script);
  }
 });
}
function stopLiveCatalog() {
 liveEpoch++;
 liveSerial++;
 liveConnected = false;
 clearTimeout(liveRetry);
 liveRetry = 0;
 liveUnsubscribe?.();
 liveUnsubscribe = null;
}
function recoverLiveCatalog() {
 stopLiveCatalog();
 void refresh();
 liveRetry = setTimeout(() => { liveRetry = 0; void connectLiveCatalog(); },30000);
}
function connectLiveCatalog() {
 if (!adsPermitted() || navigator.onLine === false || liveUnsubscribe || liveStarting || liveRetry) return;
 const epoch = ++liveEpoch;
 liveStarting = (async () => {
  await loadCatalogSdk('firebase-app-compat.js',() => Boolean(window.firebase?.initializeApp));
  await loadCatalogSdk('firebase-firestore-compat.js',() => Boolean(window.firebase?.firestore));
  if (epoch !== liveEpoch || !adsPermitted() || navigator.onLine === false) return;
  const sdk = window.firebase;
  // Aislar el catálogo público del SDK que sincroniza la cuenta y los datos privados.
  const appName = 'taskflow-public-ads';
  const app = sdk.apps.find(item => item.name === appName) || sdk.initializeApp({projectId:PROJECT_ID},appName);
  // REST cubre conexiones lentas mientras Firestore negocia o recupera su canal.
  liveUnsubscribe = app.firestore().collection(COLLECTION).onSnapshot({includeMetadataChanges:true},snapshot => {
   if (epoch !== liveEpoch) return;
   if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
    const wasConnected=liveConnected;
    liveConnected=false;
    if(wasConnected)void refresh();
    return;
   }
   liveConnected = true;
   liveSerial++;
   rawCampaigns = snapshot.docs.map(doc => ({...doc.data(),id:doc.id}));
   lastRefresh = Date.now();
   lastError = '';
   rebuildCatalog();
  },() => { if (epoch === liveEpoch) recoverLiveCatalog(); });
 })().catch(() => { if (epoch === liveEpoch) recoverLiveCatalog(); }).finally(() => {
  liveStarting=null;
  if(epoch!==liveEpoch)void connectLiveCatalog();
 });
 return liveStarting;
}

async function fetchCatalog(epoch){
 const all=[],seen=new Set();
 let token='';
 do{
   if(epoch!==liveSerial||!adsPermitted()||navigator.onLine===false)return false;
   if(seen.has(token))throw Error('El catálogo repitió una página.');
   seen.add(token);
   const u=new URL(REST_BASE);u.searchParams.set('pageSize','100');if(token)u.searchParams.set('pageToken',token);
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
   let r,data;
   try{
    r=await fetch(u.href,{method:'GET',mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
    if(!r.ok)throw new Error('ADS HTTP '+r.status);
    data=await r.json();
   }finally{clearTimeout(timer)}
   (data.documents||[]).forEach(doc=>all.push(documentData(doc)));token=String(data.nextPageToken||'');
 }while(token);
 if (epoch === liveSerial && adsPermitted() && navigator.onLine!==false) {
  rawCampaigns=all;lastRefresh=Date.now();lastError='';rebuildCatalog();
 }
 return true;
}
async function refresh(confirmServer=false){
 if(config.enabled&&!adsPermitted())return false;
 if(!config.enabled){stopLiveCatalog();catalog=[];rawCampaigns=[];catalogSignature='';clearSelections();applyWhenReady();return false}
 if(liveConnected&&!confirmServer&&Date.now()-lastServerCheck<30000&&!catalog.some(a=>a.direct)){rebuildCatalog();return true}
 const epoch=liveSerial;
 if(refreshing&&refreshEpoch===epoch){
  if(confirmServer)followUpRefresh=true;
  return refreshing;
 }
 refreshEpoch=epoch;
 followUpRefresh=false;
 lastServerCheck=Date.now();
 const request=fetchCatalog(epoch).catch(error=>{
  if(epoch===liveSerial&&!liveConnected&&adsPermitted()){
   lastError=String(error?.message||'No se pudo consultar el catálogo').slice(0,120);
   console.warn('TaskFlow ADS no disponible:',lastError);applyWhenReady();
   if(audienceIsCurrent())void refreshRecommendations();
  }
  return false;
 }).finally(()=>{
  if(refreshing!==request)return;
  refreshing=null;
  if(followUpRefresh){followUpRefresh=false;void refresh(true)}
 });
 refreshing=request;
 return request;
}
function schedule(){
 clearInterval(refreshTimer);refreshTimer=0;if(!config.enabled)return;
 const ms=Math.max(10000,Number(config.refreshMs)||10000);
 refreshTimer=setInterval(()=>{
  if(document.hidden||navigator.onLine===false)return;
  if(signedInAccount()!==audienceScope)updateAudience();
  if(!adsPermitted())return;
  void connectLiveCatalog();
  void refresh();
  if(audienceIsCurrent()&&(!catalog.length||lastError))void refreshRecommendations();
 },ms)
}
const API={
 version:'3.12.0',
 types:LEGACY_TYPES,
 configure(options){
   if(!options||typeof options!=='object')return false;
   if('enabled'in options)config.enabled=!!options.enabled;
   if('adminUrl'in options)config.adminUrl=validHTTPS(options.adminUrl)||null;
   if('refreshMs'in options)config.refreshMs=Math.max(10000,Number(options.refreshMs)||10000);
   schedule();void refresh();if(config.enabled){void connectLiveCatalog();updateAudience();void recoverOwnedAds()}return true
 },
 connection(){return Object.freeze({enabled:config.enabled,connected:!lastError&&lastRefresh>0,lastRefresh,adsLoaded:catalog.length,campaignsReceived:rawCampaigns.length,lastError,adminUrl:config.adminUrl,source:liveConnected?'firestore-realtime':'firestore-rest'})},
 refresh:()=>refresh(true),
 getCatalog(){return catalog.map(ad=>({...ad,target:{...ad.target},interestTopics:[...ad.interestTopics]}))},
 mount(){return false},
 unmount(){}
};
try{Object.defineProperty(window,'TaskFlowADS',{value:Object.freeze(API),writable:false,configurable:false})}catch(_){window.TaskFlowADS=Object.freeze(API)}

function updateAudience() {
 const account = signedInAccount();
 const topic = sectionTopic();
 const scope = audienceKey(account);
 if (scope !== audienceScope) {
  audienceScope = scope;
  clearSelections();
 }
 selectedTopic = topic;
 audienceState = account ? 'available' : authSettled || Date.now() >= audienceDeadline ? 'unavailable' : 'pending';
 void refreshGeneral();
 applyWhenReady();
 if (audienceIsCurrent()) void refreshRecommendations();
 withdrawPreviousArea();
}

function boot() {
 observeSlots();
 const frame = document.getElementById('windowContainer');
 const panel = document.getElementById('windowContent');
 if (frame && panel) {
  const observer = new MutationObserver(() => {
   if (sectionTopic() !== selectedTopic) updateAudience();
  });
  observer.observe(frame,{attributes:true,attributeFilter:['class']});
  observer.observe(panel,{attributes:true,attributeFilter:['data-tf-routine']});
 }
 void refresh();
 void connectLiveCatalog();
 updateAudience();
 void Promise.resolve(window.TaskFlowFirebase?.initialize?.()).then(() => {
  authSettled = true;
  updateAudience();
  if(!signedInAccount()&&!generalAccount()&&window.TaskFlowFirebase?.initialize){
   // El SDK puede restaurar la sesión justo después de inicializar su persistencia.
   setTimeout(()=>{if(!signedInAccount())document.dispatchEvent(new Event('taskflow:entry-unavailable'))},350);
  }
 }).catch(() => {});
 schedule();
 setTimeout(() => void recoverOwnedAds(), 3500);
 setTimeout(updateAudience, Math.max(0, audienceDeadline - Date.now()));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true});
else boot();
window.addEventListener('pageshow', () => {
 updateAudience();
 void refresh(true);
 void connectLiveCatalog();
 void recoverOwnedAds();
}, {passive: true});
window.addEventListener('online', () => { updateAudience(); void connectLiveCatalog(); void refresh(); void recoverOwnedAds(); }, {passive: true});
window.addEventListener('offline', () => {
 resetGeneral();
 document.dispatchEvent(new Event('taskflow:entry-unavailable'));
 stopLiveCatalog();
 clearSelections(true);
 lastError = 'Sin conexión';
 applyWhenReady();
}, {passive: true});
document.addEventListener('taskflow:account-state-updated', () => { updateAudience(); void recoverOwnedAds(); });
document.addEventListener('taskflow:firebase-auth-changed', () => {
 ownerRecoveryAt = 0;
 updateAudience();
 void recoverOwnedAds();
});
document.addEventListener('taskflow:age-updated',event=>{
 if(event.detail?.pending&&event.detail.uid===signedInAccount())document.dispatchEvent(new Event('taskflow:entry-unavailable'));
 if(!adsPermitted()){stopLiveCatalog();clearSelections();applyWhenReady();return}
 updateAudience();void connectLiveCatalog();void refresh();
});
document.addEventListener('taskflow:permissions-ready',()=>{updateAudience();applyWhenReady()});
document.addEventListener('taskflow:ad-interaction-count',event=>{
 if(generalAccount()&&event.detail?.count>=event.detail?.required-3){
  void refreshGeneral();applyWhenReady();return;
 }
 if(event.detail?.count!==Math.max(1,event.detail?.required-3)||!audienceIsCurrent())return;
 if(!selectedCreatives('interaction','interaction',verticalFailures).length){
  void refresh(true);void refreshRecommendations();
 }
});
document.addEventListener('taskflow:ads-geo-preference-changed',()=>{
 updateAudience();
 void refreshRecommendations();
});
document.addEventListener('taskflow:ads-profile-updated',()=>{
 updateAudience();
 void refreshRecommendations();
});
document.addEventListener('taskflow:noads-status-updated', e => {
 if (!adsPermitted()) { resetGeneral();stopLiveCatalog(); apply(); }
 else { updateAudience(); void connectLiveCatalog(); void refresh(); void refreshRecommendations(); }
});
document.addEventListener('visibilitychange', () => {
 if (document.hidden) return;
 updateAudience();
 void connectLiveCatalog();
 void refresh(true);
});
setInterval(withdrawPreviousArea, 60000);
// Aviso local entre los dos sistemas; no incluye datos de personas ni campañas.
let managerRefreshTimer=0;
function managerChangedCatalog(){
 if(generalAccount())void refreshGeneral(true);
 emptyChecks.clear();
 clearTimeout(managerRefreshTimer);
 managerRefreshTimer=setTimeout(()=>void refresh(true),150);
}
window.addEventListener('storage',e=>{if(e.key==='taskflow_ads_public_changed_at')managerChangedCatalog()},{passive:true});
try{if(typeof BroadcastChannel==='function'){
 const channel=new BroadcastChannel('taskflow-ads-catalog-v1');
 channel.addEventListener('message',e=>{if(e.data&&e.data.type==='catalog-changed')managerChangedCatalog()});
}}catch(_){}
})();
