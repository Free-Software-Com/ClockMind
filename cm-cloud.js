import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

const VALID_LAYOUTS = new Set(['both', 'right', 'left', 'down', 'up', 'fish', 'time', 'matrix']);
const VALID_EDGES = new Set(['curve', 'elbow', 'line']);
const AUTO_SYNC_KEY = 'cm-cloud-auto-v1';
const LAST_SYNC_KEY = 'cm-cloud-last-v1';
const META_KEY_PREFIX = 'cm-cloud-meta-v1:';
const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const UPD_TOLERANCE_MS = 250;

const LANG = (typeof window !== 'undefined' && ['vi', 'en', 'zh'].includes(window.__LANG))
  ? window.__LANG
  : 'vi';

const TXT = {
  vi: {
    btnOut: 'Tài khoản',
    btnBar: 'Sync',
    modalTitle: 'Tài khoản & Đồng bộ Cloud',
    heroText: 'Đăng nhập Google (không bắt buộc) để đồng bộ sơ đồ tư duy và project giữa các thiết bị. Dữ liệu vẫn luôn được lưu cục bộ ngay trên máy khi bạn ngoại tuyến.',
    signInBtn: 'Đăng nhập bằng Google',
    signOutBtn: 'Đăng xuất',
    close: 'Đóng',
    syncNow: 'Đồng bộ ngay (2 chiều)',
    pushAll: 'Đẩy máy → Cloud',
    pullAll: 'Tải Cloud → máy',
    autoSync: 'Tự động đồng bộ khi lưu / xóa (trực tiếp)',
    mapsLbl: 'Sơ đồ đã đồng bộ',
    projLbl: 'Project đã đồng bộ',
    ready: 'Sẵn sàng đồng bộ. Dữ liệu cục bộ luôn được giữ an toàn.',
    syncing: 'Đang đồng bộ sơ đồ và project...',
    signInErr: 'Không thể đăng nhập Google. Vui lòng thử lại.',
    quotaErr: 'Đã đạt giới hạn đồng bộ miễn phí trong ngày (sẽ tự đặt lại vào ngày mai).',
    imgNote: 'Hình ảnh cục bộ dung lượng lớn được giữ trên máy để đồng bộ nhanh và tránh vượt giới hạn 1MB/tài liệu.',
    setTitle: 'Tài khoản & Đồng bộ Cloud',
    setSubOut: 'Không bắt buộc · Lưu cục bộ bình thường',
    setBtn: 'Quản lý',
    lastSync: 'Lần đồng bộ gần nhất:',
    never: 'Chưa đồng bộ',
    doneSync: (u, d, pU, pD, rm, sk) =>
      `Đồng bộ xong: ↑${u} · ↓${d} sơ đồ · ↑${pU} · ↓${pD} project`
      + (rm ? ` · đã xóa ${rm}` : '')
      + (sk ? ` (bỏ qua ${sk} mục quá lớn)` : ''),
    defaultMap: 'Sơ đồ',
    syncErr: 'Đồng bộ gặp lỗi. Hãy thử lại sau.',
    deletedMap: 'Đã xóa sơ đồ trên Cloud.',
    deletedProj: 'Đã xóa Project trên Cloud.',
  },
  en: {
    btnOut: 'Account',
    btnBar: 'Sync',
    modalTitle: 'Account & Cloud Sync',
    heroText: 'Sign in with Google (optional) to sync your mind maps and projects across devices. Everything continues to save locally when offline.',
    signInBtn: 'Sign in with Google',
    signOutBtn: 'Sign out',
    close: 'Close',
    syncNow: 'Sync now (2-way)',
    pushAll: 'Push Local → Cloud',
    pullAll: 'Pull Cloud → Local',
    autoSync: 'Auto-sync changes & deletes (real-time)',
    mapsLbl: 'Synced maps',
    projLbl: 'Synced projects',
    ready: 'Ready to sync. Local data is always kept safe.',
    syncing: 'Syncing mind maps and projects...',
    signInErr: 'Could not sign in with Google. Please try again.',
    quotaErr: 'Daily free Firestore quota exceeded (resets tomorrow).',
    imgNote: 'Large embedded images remain stored locally to keep cloud sync fast and under document size limits.',
    setTitle: 'Account & Cloud Sync',
    setSubOut: 'Optional · Local storage works offline',
    setBtn: 'Manage',
    lastSync: 'Last sync:',
    never: 'Never synced',
    doneSync: (u, d, pU, pD, rm, sk) =>
      `Sync complete: ↑${u} · ↓${d} maps · ↑${pU} · ↓${pD} projects`
      + (rm ? ` · deleted ${rm}` : '')
      + (sk ? ` (skipped ${sk} oversized)` : ''),
    defaultMap: 'Mind Map',
    syncErr: 'Sync encountered an error. Please try again later.',
    deletedMap: 'Deleted map from Cloud.',
    deletedProj: 'Deleted project from Cloud.',
  },
  zh: {
    btnOut: '账号',
    btnBar: '同步',
    modalTitle: '账号与云端同步',
    heroText: '可选登录 Google 账号以跨设备同步思维导图与项目。离线时所有数据仍会安全保存在本地。',
    signInBtn: '使用 Google 登录',
    signOutBtn: '退出登录',
    close: '关闭',
    syncNow: '立即双向同步',
    pushAll: '本地 → 云端',
    pullAll: '云端 → 本地',
    autoSync: '自动实时同步修改与删除',
    mapsLbl: '已同步导图',
    projLbl: '已同步项目',
    ready: '已就绪。本地数据始终安全保留。',
    syncing: '正在同步导图与项目...',
    signInErr: '无法使用 Google 登录，请重试。',
    quotaErr: '已达到今日免费云端同步额度（明日重置）。',
    imgNote: '较大的本地内嵌图片会保留在设备本地，以确保同步快速且不超过单文档限制。',
    setTitle: '账号与云端同步',
    setSubOut: '可选功能 · 未登录亦可离线使用',
    setBtn: '管理',
    lastSync: '上次同步：',
    never: '尚未同步',
    doneSync: (u, d, pU, pD, rm, sk) =>
      `同步完成：↑${u} · ↓${d} 导图 · ↑${pU} · ↓${pD} 项目`
      + (rm ? ` · 已删除 ${rm}` : '')
      + (sk ? `（跳过 ${sk} 个过大文档）` : ''),
    defaultMap: '导图',
    syncErr: '同步出错，请稍后重试。',
    deletedMap: '已从云端删除导图。',
    deletedProj: '已从云端删除项目。',
  },
}[LANG];

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let currentUser = null;
let authReady = false;
let syncing = false;
let manualSyncing = false;
let pendingSync = false;
let syncStatus = { cls: '', msg: TXT.ready };
let stats = { maps: 0, projects: 0, lastSync: 0 };
let autoTimer = null;
let lastAutoRun = 0;
let unsubMaps = null;
let unsubProjs = null;
let mapsFirstSnap = true;
let projsFirstSnap = true;
const deletingMapIds = new Set();
const deletingProjIds = new Set();

function getAutoSync() {
  try {
    const v = localStorage.getItem(AUTO_SYNC_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

function setAutoSync(on) {
  try { localStorage.setItem(AUTO_SYNC_KEY, on ? '1' : '0'); } catch {}
  if (on && currentUser) {
    startLiveListeners(currentUser);
    scheduleAutoSync(400);
  } else if (!on) {
    stopLiveListeners();
  }
}

function loadLastSync() {
  try {
    const v = Number(localStorage.getItem(LAST_SYNC_KEY) || 0);
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function saveLastSync(ts) {
  stats.lastSync = ts;
  try { localStorage.setItem(LAST_SYNC_KEY, String(ts)); } catch {}
}

// ---- Per-User Sync Metadata (Known IDs + Tombstones) ----
function emptyMeta() {
  return { knownMaps: {}, knownProjs: {}, delMaps: {}, delProjs: {} };
}

function metaKey(uid) {
  return `${META_KEY_PREFIX}${uid || 'anon'}`;
}

function loadMeta(uid) {
  if (!uid) return emptyMeta();
  try {
    const raw = JSON.parse(localStorage.getItem(metaKey(uid)) || 'null');
    if (!raw || typeof raw !== 'object') return emptyMeta();
    const now = Date.now();
    const prune = (obj) => {
      const out = {};
      if (!obj || typeof obj !== 'object') return out;
      for (const [k, v] of Object.entries(obj)) {
        const ts = Number(v) || 0;
        if (ts > 0 && now - ts < TOMBSTONE_TTL_MS) out[k] = ts;
      }
      return out;
    };
    const keep = (obj) => {
      const out = {};
      if (!obj || typeof obj !== 'object') return out;
      for (const [k, v] of Object.entries(obj)) out[k] = Number(v) || 1;
      return out;
    };
    return {
      knownMaps: keep(raw.knownMaps),
      knownProjs: keep(raw.knownProjs),
      delMaps: prune(raw.delMaps),
      delProjs: prune(raw.delProjs),
    };
  } catch {
    return emptyMeta();
  }
}

function saveMeta(uid, meta) {
  if (!uid) return;
  try { localStorage.setItem(metaKey(uid), JSON.stringify(meta)); } catch {}
}

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo: auth?.currentUser?.providerData?.map((p) => ({
        providerId: p.providerId ?? null,
        email: p.email ?? null,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isNotFoundError(err) {
  const code = err && err.code ? String(err.code) : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  return code === 'not-found' || msg.includes('not-found') || msg.includes('No document to update');
}

function isQuotaError(err) {
  const msg = err instanceof Error ? err.message : String(err || '');
  return msg.includes('Quota exceeded');
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function safeId(raw, prefix = 'id') {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `${prefix}_${Date.now().toString(36)}`;
}

function clampStr(v, max) {
  if (v === null || v === undefined) return '';
  return String(v).slice(0, max);
}

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function notifyToast(msg) {
  if (typeof window.toast === 'function') window.toast(msg);
}

function bridge() {
  return window.__cmCloudBridge || null;
}

function getTrashSafeIdSet() {
  const br = bridge();
  const out = new Set();
  if (br && typeof br.getTrashIds === 'function') {
    try {
      const list = br.getTrashIds();
      if (Array.isArray(list)) list.forEach((id) => out.add(safeId(id, 'd')));
    } catch {}
  }
  return out;
}

// ---- Native Firestore Tree <-> Flat List Serialization ----
const NODE_PRIMITIVE_KEYS = ['col', 'note', 'url', 'lb', 'fs', 'b', 'i', 'u', 'tc', 'sh', 'cw', 'ch', 'el', 'ey', 'rot', 'imp', 'pd', 'ta', 'va', 'fit', 'lhm', 'ls'];

function flattenTree(root) {
  const nodes = [];
  if (!root || typeof root !== 'object') return nodes;
  function walk(n, parentId, order) {
    if (nodes.length >= 1500) return;
    const item = {
      id: safeId(n.id, 'n'),
      parentId: parentId ? safeId(parentId, 'n') : '',
      order: Math.max(0, Math.floor(order)),
      t: clampStr(n.t, 1200),
      x: Boolean(n.x),
    };
    for (const k of NODE_PRIMITIVE_KEYS) {
      const val = n[k];
      if (val === undefined || val === null) continue;
      if (typeof val === 'string') item[k] = val.slice(0, k === 'note' ? 4000 : k === 'url' ? 1000 : 120);
      else if (typeof val === 'boolean') item[k] = val;
      else if (isFiniteNum(val)) item[k] = val;
    }
    if (n.img && typeof n.img === 'object') {
      item.hasImg = true;
    }
    nodes.push(item);
    const kids = Array.isArray(n.c) ? n.c : [];
    for (let idx = 0; idx < kids.length; idx++) {
      walk(kids[idx], item.id, idx);
    }
  }
  walk(root, '', 0);
  return nodes;
}

function collectLocalImages(docObj) {
  const map = new Map();
  if (!docObj) return map;
  const scan = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.id && n.img && typeof n.img === 'object' && n.img.s) {
      map.set(String(n.id), n.img);
    }
    if (Array.isArray(n.c)) n.c.forEach(scan);
  };
  if (docObj.S?.root) scan(docObj.S.root);
  if (Array.isArray(docObj.SH)) {
    docObj.SH.forEach((raw) => {
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed?.root) scan(parsed.root);
      } catch {}
    });
  }
  return map;
}

function rebuildTree(nodes, localImgs) {
  if (!Array.isArray(nodes) || !nodes.length) {
    return { id: 'root', t: TXT.defaultMap, c: [] };
  }
  const byId = new Map();
  const kidsMap = new Map();
  let rootNode = null;

  for (const item of nodes) {
    if (!item || typeof item !== 'object') continue;
    const node = {
      id: String(item.id || 'n' + Math.random().toString(36).slice(2, 8)),
      t: typeof item.t === 'string' ? item.t : '',
      c: [],
    };
    if (item.x) node.x = true;
    for (const k of NODE_PRIMITIVE_KEYS) {
      if (item[k] !== undefined && item[k] !== null) node[k] = item[k];
    }
    if (item.hasImg && localImgs && localImgs.has(node.id)) {
      node.img = localImgs.get(node.id);
    }
    byId.set(node.id, node);
    const pid = item.parentId ? String(item.parentId) : '';
    if (!pid) {
      if (!rootNode) rootNode = node;
    } else {
      if (!kidsMap.has(pid)) kidsMap.set(pid, []);
      kidsMap.get(pid).push({ order: Number(item.order) || 0, node });
    }
  }

  for (const [pid, list] of kidsMap.entries()) {
    const parent = byId.get(pid);
    if (!parent) continue;
    list.sort((a, b) => a.order - b.order);
    parent.c = list.map((x) => x.node);
  }

  if (!rootNode) rootNode = byId.values().next().value;
  return rootNode || { id: 'root', t: TXT.defaultMap, c: [] };
}

function sanitizeTexts(texts) {
  if (!Array.isArray(texts)) return [];
  const out = [];
  for (const f of texts.slice(0, 200)) {
    if (!f || typeof f !== 'object') continue;
    const item = {
      id: safeId(f.id, 't'),
      x: isFiniteNum(f.x) ? Math.round(f.x) : 0,
      y: isFiniteNum(f.y) ? Math.round(f.y) : 0,
      t: clampStr(f.t, 2000),
    };
    for (const k of ['fs', 'b', 'i', 'u', 'w', 'h', 'pd', 'lhm', 'ls', 'rot', 'infDx', 'infDy']) {
      if (isFiniteNum(f[k])) item[k] = f[k];
      else if (typeof f[k] === 'boolean') item[k] = f[k];
    }
    for (const k of ['c', 'ta', 'va', 'fit', 'infO']) {
      if (typeof f[k] === 'string' && f[k]) item[k] = f[k].slice(0, 32);
    }
    if (typeof f.infAuto === 'boolean') item.infAuto = f.infAuto;
    if (Array.isArray(f.inf) && f.inf.length) {
      item.inf = f.inf.slice(0, 50).map((x) => safeId(x, 'n'));
    }
    out.push(item);
  }
  return out;
}

function sanitizeTheme(T) {
  if (!T || typeof T !== 'object') return null;
  const out = {};
  for (const k of ['n', 'bg', 'root', 'rf', 'nb', 'tx', 'f', 'pat', 'sc']) {
    if (typeof T[k] === 'string') out[k] = T[k].slice(0, 120);
  }
  for (const k of ['r', 'lw', 'ga', 'ng', 'fo']) {
    if (isFiniteNum(T[k])) out[k] = T[k];
    else if (typeof T[k] === 'boolean') out[k] = T[k];
  }
  if (Array.isArray(T.pal)) out.pal = T.pal.slice(0, 16).map((c) => clampStr(c, 24));
  if (Array.isArray(T.g)) out.g = T.g.slice(0, 6).map((c) => clampStr(c, 24));
  return Object.keys(out).length <= 30 ? out : null;
}

function sanitizeFrame(fr) {
  if (!fr || typeof fr !== 'object') return null;
  const out = {};
  for (const k of ['m', 'c', 'st']) {
    if (typeof fr[k] === 'string') out[k] = fr[k].slice(0, 40);
  }
  for (const k of ['w', 'z', 'o', 'p']) {
    if (isFiniteNum(fr[k])) out[k] = fr[k];
  }
  if (Array.isArray(fr.t)) out.t = fr.t.slice(0, 4).map((x) => clampStr(x, 24));
  return Object.keys(out).length ? out : null;
}

function estimateBytes(obj) {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return 0;
  }
}

function sanitizeLayout(v) {
  return VALID_LAYOUTS.has(v) ? v : 'both';
}

function sanitizeEdge(v) {
  return VALID_EDGES.has(v) ? v : 'curve';
}

// ---- Firestore CRUD Helpers (Always wrapped with handleFirestoreError) ----
async function upsertProfile(user) {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const payload = {
      displayName: clampStr(user.displayName || user.email || 'ClockMind User', 120),
      email: clampStr(user.email || '', 200),
      lastSyncAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL) payload.photoURL = clampStr(user.photoURL, 500);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        uid: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function uploadMap(user, idxEntry, localDoc) {
  const mapId = safeId(idxEntry.id, 'd');
  const mapPath = `users/${user.uid}/maps/${mapId}`;
  const mapRef = doc(db, 'users', user.uid, 'maps', mapId);

  const sheetsRaw = [];
  if (localDoc && Array.isArray(localDoc.SH) && localDoc.SH.length) {
    const ci = Math.min(localDoc.ci || 0, localDoc.SH.length - 1);
    for (let i = 0; i < Math.min(localDoc.SH.length, 50); i++) {
      if (i === ci && localDoc.S) {
        sheetsRaw.push(localDoc.S);
      } else {
        try {
          sheetsRaw.push(typeof localDoc.SH[i] === 'string' ? JSON.parse(localDoc.SH[i]) : localDoc.SH[i]);
        } catch {
          if (localDoc.S) sheetsRaw.push(localDoc.S);
        }
      }
    }
  } else if (localDoc && localDoc.S) {
    sheetsRaw.push(localDoc.S);
  }

  if (!sheetsRaw.length) return { skipped: true };

  const activeIdx = Math.max(0, Math.min(sheetsRaw.length - 1, Number(localDoc.ci) || 0));
  const activeSheet = sheetsRaw[activeIdx] || sheetsRaw[0];
  const activeNodes = flattenTree(activeSheet.root);

  const sheetPayloads = [];
  for (let i = 0; i < sheetsRaw.length; i++) {
    const sh = sheetsRaw[i] || {};
    const nodes = i === activeIdx ? activeNodes : flattenTree(sh.root);
    const texts = sanitizeTexts(sh.texts);
    const sp = isFiniteNum(sh.sp) && sh.sp >= 0 && sh.sp <= 500 ? Math.floor(sh.sp) : undefined;
    const hg = isFiniteNum(sh.hg) && sh.hg >= 0 && sh.hg <= 500 ? sh.hg : undefined;
    const vg = isFiniteNum(sh.vg) && sh.vg >= 0 && sh.vg <= 200 ? sh.vg : undefined;
    const clientUid = i === activeIdx && isFiniteNum(localDoc.uid) && localDoc.uid >= 0 ? Math.floor(localDoc.uid) : undefined;
    const theme = sanitizeTheme(sh.T);
    const frame = sanitizeFrame(sh.fr);

    const sheetObj = {
      mapId,
      ownerId: user.uid,
      sheetIndex: i,
      sheetName: clampStr(sh.root?.t || `Trang ${i + 1}`, 120),
      layout: sanitizeLayout(sh.layout),
      edge: sanitizeEdge(sh.edge),
      nodes,
      texts,
    };
    if (sp !== undefined) sheetObj.sp = sp;
    if (hg !== undefined) sheetObj.hg = hg;
    if (vg !== undefined) sheetObj.vg = vg;
    if (clientUid !== undefined) sheetObj.clientUid = clientUid;
    if (theme) sheetObj.theme = theme;
    if (frame) sheetObj.frame = frame;

    if (estimateBytes(sheetObj) > 850000) {
      return { skipped: true, reason: 'size' };
    }
    sheetPayloads.push(sheetObj);
  }

  let existingMap = null;
  try {
    existingMap = await getDoc(mapRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, mapPath);
  }

  const clientUpdatedAt = Math.max(0, Math.floor(Number(idxEntry.upd) || Date.now()));
  const metaFields = {
    name: clampStr(idxEntry.name || activeSheet.root?.t || TXT.defaultMap, 200),
    layout: sanitizeLayout(activeSheet.layout),
    edge: sanitizeEdge(activeSheet.edge),
    nodeCount: Math.min(5000, activeNodes.length),
    sheetCount: Math.min(50, Math.max(1, sheetPayloads.length)),
    activeSheetIndex: activeIdx,
    clientUpdatedAt,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingMap.exists()) {
      await updateDoc(mapRef, metaFields);
    } else {
      await setDoc(mapRef, {
        mapId,
        ownerId: user.uid,
        ...metaFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existingMap.exists() ? OperationType.UPDATE : OperationType.CREATE, mapPath);
  }

  for (let i = 0; i < sheetPayloads.length; i++) {
    const sheetId = `s${i}`;
    const shPath = `${mapPath}/sheets/${sheetId}`;
    const shRef = doc(db, 'users', user.uid, 'maps', mapId, 'sheets', sheetId);
    let existingSh = null;
    try {
      existingSh = await getDoc(shRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, shPath);
    }
    try {
      if (existingSh.exists()) {
        const { mapId: _m, ownerId: _o, ...mutableFields } = sheetPayloads[i];
        await updateDoc(shRef, { ...mutableFields, updatedAt: serverTimestamp() });
      } else {
        await setDoc(shRef, {
          ...sheetPayloads[i],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingSh.exists() ? OperationType.UPDATE : OperationType.CREATE, shPath);
    }
  }

  try {
    const shCol = collection(db, 'users', user.uid, 'maps', mapId, 'sheets');
    const shSnap = await getDocs(query(shCol, where('ownerId', '==', user.uid), limit(50)));
    for (const d of shSnap.docs) {
      const idx = d.data()?.sheetIndex;
      if (typeof idx === 'number' && idx >= sheetPayloads.length) {
        await deleteDoc(d.ref);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `${mapPath}/sheets`);
  }

  return { skipped: false, clientUpdatedAt };
}

async function deleteMapFromCloud(user, rawId) {
  const mapId = safeId(rawId, 'd');
  const mapPath = `users/${user.uid}/maps/${mapId}`;
  const shPath = `${mapPath}/sheets`;

  // Delete sheets subcollection first
  try {
    const shCol = collection(db, 'users', user.uid, 'maps', mapId, 'sheets');
    const shSnap = await getDocs(query(shCol, where('ownerId', '==', user.uid), limit(50)));
    for (const d of shSnap.docs) {
      try {
        await deleteDoc(d.ref);
      } catch (err) {
        if (!isNotFoundError(err)) handleFirestoreError(err, OperationType.DELETE, `${shPath}/${d.id}`);
      }
    }
  } catch (err) {
    if (!isNotFoundError(err)) handleFirestoreError(err, OperationType.LIST, shPath);
  }

  // Delete map document
  const mapRef = doc(db, 'users', user.uid, 'maps', mapId);
  try {
    await deleteDoc(mapRef);
  } catch (err) {
    if (!isNotFoundError(err)) handleFirestoreError(err, OperationType.DELETE, mapPath);
  }
}

async function downloadMap(user, cloudMeta, localDoc) {
  const mapId = cloudMeta.mapId;
  const shColPath = `users/${user.uid}/maps/${mapId}/sheets`;
  let shSnap;
  try {
    shSnap = await getDocs(query(
      collection(db, 'users', user.uid, 'maps', mapId, 'sheets'),
      where('ownerId', '==', user.uid),
      limit(50),
    ));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, shColPath);
  }

  const localImgs = collectLocalImages(localDoc);
  const sheetDocs = shSnap.docs
    .map((d) => d.data())
    .sort((a, b) => (a.sheetIndex || 0) - (b.sheetIndex || 0));

  if (!sheetDocs.length) return null;

  const builtSheets = sheetDocs.map((sh) => {
    const obj = {
      root: rebuildTree(sh.nodes, localImgs),
      layout: sanitizeLayout(sh.layout),
      edge: sanitizeEdge(sh.edge),
      T: sh.theme ? { ...sh.theme } : { n: 'Light', bg: '#f8fafc', root: '#2f6bff', rf: '#ffffff', nb: '#ffffff', tx: '#1e293b', f: 'jakarta', r: 12, lw: 2.4, pat: 'dot', pal: ['#2f6bff', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'] },
    };
    if (isFiniteNum(sh.sp)) obj.sp = sh.sp;
    if (isFiniteNum(sh.hg)) obj.hg = sh.hg;
    if (isFiniteNum(sh.vg)) obj.vg = sh.vg;
    if (sh.frame) obj.fr = { ...sh.frame };
    if (Array.isArray(sh.texts) && sh.texts.length) obj.texts = sh.texts.map((x) => ({ ...x }));
    if (localDoc?.S?.T?.img && !obj.T.img) obj.T.img = localDoc.S.T.img;
    return obj;
  });

  const activeIdx = Math.max(0, Math.min(builtSheets.length - 1, Number(cloudMeta.activeSheetIndex) || 0));
  const activeS = builtSheets[activeIdx];
  const uidCounter = Number(sheetDocs[activeIdx]?.clientUid) || Number(localDoc?.uid) || Date.now() % 100000;

  return {
    entry: {
      id: mapId,
      name: cloudMeta.name || activeS.root?.t || TXT.defaultMap,
      upd: Number(cloudMeta.clientUpdatedAt) || Date.now(),
    },
    docData: {
      S: activeS,
      uid: uidCounter,
      SH: builtSheets.map((x) => JSON.stringify(x)),
      ci: activeIdx,
    },
  };
}

async function uploadProject(user, proj) {
  const projectId = safeId(proj.id, 'p');
  const pPath = `users/${user.uid}/projects/${projectId}`;
  const pRef = doc(db, 'users', user.uid, 'projects', projectId);

  let existingP = null;
  try {
    existingP = await getDoc(pRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, pPath);
  }

  const clientUpdatedAt = Math.max(0, Math.floor(Number(proj.updatedAt || proj.createdAt) || Date.now()));
  const fields = {
    name: clampStr(proj.name || 'Project', 160),
    desc: clampStr(proj.desc || '', 600),
    color: clampStr(proj.color || '#2f6bff', 20),
    icon: clampStr(proj.icon || '📁', 16),
    docIds: Array.isArray(proj.docIds) ? proj.docIds.slice(0, 500).map((x) => safeId(x, 'd')) : [],
    clientUpdatedAt,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingP.exists()) {
      await updateDoc(pRef, fields);
    } else {
      await setDoc(pRef, {
        projectId,
        ownerId: user.uid,
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existingP.exists() ? OperationType.UPDATE : OperationType.CREATE, pPath);
  }
  return clientUpdatedAt;
}

async function deleteProjectFromCloud(user, rawId) {
  const projectId = safeId(rawId, 'p');
  const pPath = `users/${user.uid}/projects/${projectId}`;
  const pRef = doc(db, 'users', user.uid, 'projects', projectId);
  try {
    await deleteDoc(pRef);
  } catch (err) {
    if (!isNotFoundError(err)) handleFirestoreError(err, OperationType.DELETE, pPath);
  }
}

// ---- Local Mutation Hooks (Called Immediately from app.html & cm-extras-ui.js) ----
async function handleLocalDeleteMap(rawId) {
  if (!rawId) return;
  const id = safeId(rawId, 'd');
  const now = Date.now();
  if (currentUser) {
    const meta = loadMeta(currentUser.uid);
    meta.delMaps[id] = now;
    delete meta.knownMaps[id];
    saveMeta(currentUser.uid, meta);
  }

  if (!authReady || !currentUser || !db || !getAutoSync()) return;
  if (deletingMapIds.has(id)) return;
  deletingMapIds.add(id);
  try {
    await deleteMapFromCloud(currentUser, id);
    const meta = loadMeta(currentUser.uid);
    delete meta.knownMaps[id];
    // Keep tombstone briefly (or rely on TTL) so stale tabs/requests never resurrect it
    meta.delMaps[id] = now;
    saveMeta(currentUser.uid, meta);
    stats.maps = Math.max(0, stats.maps - 1);
    saveLastSync(Date.now());
  } catch (err) {
    if (isQuotaError(err)) {
      setStatus('err', TXT.quotaErr);
    } else {
      console.error('Cloud map delete failed (will retry on next sync):', err);
    }
  } finally {
    deletingMapIds.delete(id);
  }
}

function handleLocalRestoreMap(rawId) {
  if (!rawId) return;
  const id = safeId(rawId, 'd');
  if (currentUser) {
    const meta = loadMeta(currentUser.uid);
    delete meta.delMaps[id];
    saveMeta(currentUser.uid, meta);
  }
  scheduleAutoSync(600);
}

async function handleLocalDeleteProject(rawId) {
  if (!rawId) return;
  const id = safeId(rawId, 'p');
  const now = Date.now();
  if (currentUser) {
    const meta = loadMeta(currentUser.uid);
    meta.delProjs[id] = now;
    delete meta.knownProjs[id];
    saveMeta(currentUser.uid, meta);
  }

  if (!authReady || !currentUser || !db || !getAutoSync()) return;
  if (deletingProjIds.has(id)) return;
  deletingProjIds.add(id);
  try {
    await deleteProjectFromCloud(currentUser, id);
    const meta = loadMeta(currentUser.uid);
    delete meta.knownProjs[id];
    meta.delProjs[id] = now;
    saveMeta(currentUser.uid, meta);
    stats.projects = Math.max(0, stats.projects - 1);
    saveLastSync(Date.now());
  } catch (err) {
    if (isQuotaError(err)) {
      setStatus('err', TXT.quotaErr);
    } else {
      console.error('Cloud project delete failed (will retry on next sync):', err);
    }
  } finally {
    deletingProjIds.delete(id);
  }
}

// ---- Full 2-Way Reconciliation (With Deletion Tombstones & Known-ID Tracking) ----
async function syncAll(mode = 'merge', opts = {}) {
  const silent = Boolean(opts && opts.silent);
  if (!authReady || !currentUser || !db) return;
  if (syncing) {
    pendingSync = true;
    return;
  }
  const br = bridge();
  if (!br) return;

  const user = currentUser;
  const uid = user.uid;
  syncing = true;
  manualSyncing = !silent;
  pendingSync = false;
  if (!silent) {
    setStatus('', TXT.syncing);
    renderUI();
  }

  let mapsUp = 0;
  let mapsDown = 0;
  let projUp = 0;
  let projDown = 0;
  let removed = 0;
  let skipped = 0;

  try {
    const meta = loadMeta(uid);
    const trashIds = getTrashSafeIdSet();

    const mapsPath = `users/${uid}/maps`;
    const projsPath = `users/${uid}/projects`;
    let cloudMapsSnap;
    let cloudProjsSnap;
    try {
      [cloudMapsSnap, cloudProjsSnap] = await Promise.all([
        getDocs(query(collection(db, mapsPath), where('ownerId', '==', uid), limit(200))),
        getDocs(query(collection(db, projsPath), where('ownerId', '==', uid), limit(200))),
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, mapsPath);
    }

    const cloudMaps = new Map();
    cloudMapsSnap.docs.forEach((d) => {
      const data = d.data();
      if (data?.mapId) cloudMaps.set(data.mapId, data);
    });

    const cloudProjs = new Map();
    cloudProjsSnap.docs.forEach((d) => {
      const data = d.data();
      if (data?.projectId) cloudProjs.set(data.projectId, data);
    });

    // ---- Sync Mind Maps ----
    const localIdx = br.getIdx();
    const localMapById = new Map();
    localIdx.forEach((e) => {
      if (e && e.id) localMapById.set(safeId(e.id, 'd'), e);
    });

    const allMapIds = new Set([...localMapById.keys(), ...cloudMaps.keys()]);
    let localChanged = false;
    let activeUpdated = false;
    const activeId = br.getCurId();

    for (const id of allMapIds) {
      const loc = localMapById.get(id);
      const cld = cloudMaps.get(id);
      const locUpd = loc ? Number(loc.upd) || 0 : 0;
      const cldUpd = cld ? Number(cld.clientUpdatedAt) || 0 : 0;
      const delAt = Number(meta.delMaps[id]) || 0;
      const inTrash = trashIds.has(id);
      const wasKnown = Object.prototype.hasOwnProperty.call(meta.knownMaps, id);

      if (mode === 'push') {
        if (loc) {
          const localDoc = br.readDoc(loc.id);
          if (localDoc) {
            const res = await uploadMap(user, { ...loc, id }, localDoc);
            if (res.skipped) skipped++;
            else {
              meta.knownMaps[id] = res.clientUpdatedAt || locUpd || Date.now();
              delete meta.delMaps[id];
              mapsUp++;
            }
          }
        } else if (cld && (delAt > 0 || inTrash)) {
          await deleteMapFromCloud(user, id);
          delete meta.knownMaps[id];
          removed++;
        }
        continue;
      }

      if (mode === 'pull') {
        if (cld) {
          const localDoc = loc ? br.readDoc(loc.id) : null;
          const downloaded = await downloadMap(user, cld, localDoc);
          if (downloaded) {
            br.upsertDoc(downloaded.entry, downloaded.docData);
            meta.knownMaps[id] = cldUpd || Date.now();
            delete meta.delMaps[id];
            localChanged = true;
            mapsDown++;
            if (activeId && safeId(activeId, 'd') === id) activeUpdated = true;
          }
        }
        continue;
      }

      // Merge mode (with full 2-way deletion reconciliation)
      if (!loc && cld) {
        if (inTrash || delAt >= cldUpd) {
          // Locally deleted / moved to trash -> delete from cloud (never resurrect!)
          await deleteMapFromCloud(user, id);
          delete meta.knownMaps[id];
          removed++;
        } else {
          // Brand-new map from another device -> download locally
          const downloaded = await downloadMap(user, cld, null);
          if (downloaded) {
            br.upsertDoc(downloaded.entry, downloaded.docData);
            meta.knownMaps[id] = cldUpd || Date.now();
            delete meta.delMaps[id];
            localChanged = true;
            mapsDown++;
          }
        }
      } else if (loc && !cld) {
        if (wasKnown) {
          // Previously synced map disappeared from cloud -> deleted on another device!
          if (typeof br.removeDocLocal === 'function' && br.removeDocLocal(loc.id)) {
            localChanged = true;
            removed++;
          }
          delete meta.knownMaps[id];
        } else {
          // Brand-new map created locally -> upload to cloud
          const localDoc = br.readDoc(loc.id);
          if (localDoc) {
            const res = await uploadMap(user, { ...loc, id }, localDoc);
            if (res.skipped) skipped++;
            else {
              meta.knownMaps[id] = res.clientUpdatedAt || locUpd || Date.now();
              delete meta.delMaps[id];
              mapsUp++;
            }
          }
        }
      } else if (loc && cld) {
        if (locUpd > cldUpd + UPD_TOLERANCE_MS) {
          const localDoc = br.readDoc(loc.id);
          if (localDoc) {
            const res = await uploadMap(user, { ...loc, id }, localDoc);
            if (res.skipped) skipped++;
            else {
              meta.knownMaps[id] = res.clientUpdatedAt || locUpd || Date.now();
              delete meta.delMaps[id];
              mapsUp++;
            }
          }
        } else if (cldUpd > locUpd + UPD_TOLERANCE_MS) {
          const localDoc = br.readDoc(loc.id);
          const downloaded = await downloadMap(user, cld, localDoc);
          if (downloaded) {
            br.upsertDoc(downloaded.entry, downloaded.docData);
            meta.knownMaps[id] = cldUpd || Date.now();
            delete meta.delMaps[id];
            localChanged = true;
            mapsDown++;
            if (activeId && safeId(activeId, 'd') === id) activeUpdated = true;
          }
        } else {
          meta.knownMaps[id] = Math.max(locUpd, cldUpd) || Date.now();
          delete meta.delMaps[id];
        }
      }
    }

    // ---- Sync Projects ----
    const localProjects = window.__CMX?.getProjects ? window.__CMX.getProjects() : [];
    const localProjById = new Map();
    localProjects.forEach((p) => {
      if (p && p.id) localProjById.set(safeId(p.id, 'p'), p);
    });

    const allProjIds = new Set([...localProjById.keys(), ...cloudProjs.keys()]);
    const mergedProjects = [];
    let projChanged = false;

    for (const id of allProjIds) {
      const loc = localProjById.get(id);
      const cld = cloudProjs.get(id);
      const locUpd = loc ? Number(loc.updatedAt || loc.createdAt) || 0 : 0;
      const cldUpd = cld ? Number(cld.clientUpdatedAt) || 0 : 0;
      const delAt = Number(meta.delProjs[id]) || 0;
      const wasKnown = Object.prototype.hasOwnProperty.call(meta.knownProjs, id);

      if (mode === 'push') {
        if (loc) {
          const pushedAt = await uploadProject(user, { ...loc, id });
          meta.knownProjs[id] = pushedAt;
          delete meta.delProjs[id];
          mergedProjects.push({ ...loc, id, updatedAt: pushedAt });
          projUp++;
        } else if (cld && delAt > 0) {
          await deleteProjectFromCloud(user, id);
          delete meta.knownProjs[id];
          removed++;
        }
        continue;
      }

      if (mode === 'pull') {
        if (cld) {
          mergedProjects.push({
            id: cld.projectId,
            name: cld.name,
            desc: cld.desc || '',
            color: cld.color || '#2f6bff',
            icon: cld.icon || '📁',
            docIds: Array.isArray(cld.docIds) ? cld.docIds.slice() : [],
            createdAt: cld.clientUpdatedAt || Date.now(),
            updatedAt: cld.clientUpdatedAt || Date.now(),
          });
          meta.knownProjs[id] = cldUpd || Date.now();
          delete meta.delProjs[id];
          projChanged = true;
          projDown++;
        }
        continue;
      }

      // Merge mode (with full 2-way deletion reconciliation)
      if (!loc && cld) {
        if (delAt >= cldUpd) {
          await deleteProjectFromCloud(user, id);
          delete meta.knownProjs[id];
          removed++;
        } else {
          mergedProjects.push({
            id: cld.projectId,
            name: cld.name,
            desc: cld.desc || '',
            color: cld.color || '#2f6bff',
            icon: cld.icon || '📁',
            docIds: Array.isArray(cld.docIds) ? cld.docIds.slice() : [],
            createdAt: cld.clientUpdatedAt || Date.now(),
            updatedAt: cld.clientUpdatedAt || Date.now(),
          });
          meta.knownProjs[id] = cldUpd || Date.now();
          delete meta.delProjs[id];
          projChanged = true;
          projDown++;
        }
      } else if (loc && !cld) {
        if (wasKnown) {
          // Previously synced project disappeared from cloud -> deleted on another device!
          delete meta.knownProjs[id];
          projChanged = true;
          removed++;
        } else {
          const pushedAt = await uploadProject(user, { ...loc, id });
          meta.knownProjs[id] = pushedAt;
          delete meta.delProjs[id];
          mergedProjects.push({ ...loc, id, updatedAt: pushedAt });
          projUp++;
        }
      } else if (loc && cld) {
        if (locUpd > cldUpd + UPD_TOLERANCE_MS) {
          const pushedAt = await uploadProject(user, { ...loc, id });
          meta.knownProjs[id] = pushedAt;
          delete meta.delProjs[id];
          mergedProjects.push({ ...loc, id, updatedAt: pushedAt });
          projUp++;
        } else if (cldUpd > locUpd + UPD_TOLERANCE_MS) {
          mergedProjects.push({
            id: cld.projectId,
            name: cld.name,
            desc: cld.desc || '',
            color: cld.color || '#2f6bff',
            icon: cld.icon || '📁',
            docIds: Array.isArray(cld.docIds) ? cld.docIds.slice() : [],
            createdAt: cld.clientUpdatedAt || Date.now(),
            updatedAt: cld.clientUpdatedAt || Date.now(),
          });
          meta.knownProjs[id] = cldUpd || Date.now();
          delete meta.delProjs[id];
          projChanged = true;
          projDown++;
        } else {
          meta.knownProjs[id] = Math.max(locUpd, cldUpd) || Date.now();
          delete meta.delProjs[id];
          mergedProjects.push(loc);
        }
      }
    }

    if (projChanged && window.__CMX?.setProjects) {
      window.__CMX.setProjects(mergedProjects);
    }

    saveMeta(uid, meta);
    await upsertProfile(user);
    saveLastSync(Date.now());
    stats.maps = Object.keys(meta.knownMaps).length;
    stats.projects = Object.keys(meta.knownProjs).length;

    if (localChanged) br.refreshHome();
    if (activeUpdated && activeId && typeof br.reloadActiveDoc === 'function') {
      br.reloadActiveDoc(activeId);
    }

    const msg = TXT.doneSync(mapsUp, mapsDown, projUp, projDown, removed, skipped);
    if (!silent) {
      setStatus('ok', msg);
      if (mapsUp + mapsDown + projUp + projDown + removed > 0 || skipped > 0) {
        notifyToast(msg);
      }
    }
  } catch (err) {
    if (isQuotaError(err)) {
      setStatus('err', TXT.quotaErr);
      if (!silent) notifyToast(TXT.quotaErr);
    } else {
      console.error('ClockMind Cloud Sync error:', err);
      if (!silent) setStatus('err', TXT.syncErr);
    }
  } finally {
    syncing = false;
    manualSyncing = false;
    if (!silent) renderUI();
    else if (overlayEl && overlayEl.classList.contains('open')) renderModal();
    if (pendingSync && authReady && currentUser && getAutoSync()) {
      pendingSync = false;
      scheduleAutoSync(500);
    }
  }
}

// ---- Real-Time Firestore Listeners (2 Bounded Collection Queries) ----
function stopLiveListeners() {
  if (unsubMaps) { try { unsubMaps(); } catch {} unsubMaps = null; }
  if (unsubProjs) { try { unsubProjs(); } catch {} unsubProjs = null; }
  mapsFirstSnap = true;
  projsFirstSnap = true;
}

function startLiveListeners(user) {
  stopLiveListeners();
  if (!user || !db || !getAutoSync()) return;

  const uid = user.uid;
  const mapsPath = `users/${uid}/maps`;
  const projsPath = `users/${uid}/projects`;

  mapsFirstSnap = true;
  unsubMaps = onSnapshot(
    query(collection(db, mapsPath), where('ownerId', '==', uid), limit(200)),
    async (snap) => {
      if (mapsFirstSnap) { mapsFirstSnap = false; return; }
      if (snap.metadata.hasPendingWrites) return;
      if (syncing) { pendingSync = true; return; }
      const br = bridge();
      if (!br || !currentUser || currentUser.uid !== uid) return;

      const meta = loadMeta(uid);
      const localIdx = br.getIdx();
      const localById = new Map();
      localIdx.forEach((e) => { if (e && e.id) localById.set(safeId(e.id, 'd'), e); });
      const activeId = br.getCurId();
      let changed = false;
      let activeUpdated = false;

      for (const ch of snap.docChanges()) {
        const data = ch.doc.data();
        const id = data?.mapId || ch.doc.id;
        if (ch.type === 'removed') {
          if (deletingMapIds.has(id)) continue;
          const loc = localById.get(id);
          if (loc && Object.prototype.hasOwnProperty.call(meta.knownMaps, id)) {
            if (typeof br.removeDocLocal === 'function' && br.removeDocLocal(loc.id)) {
              changed = true;
            }
            delete meta.knownMaps[id];
          }
          continue;
        }
        const cldUpd = Number(data?.clientUpdatedAt) || 0;
        const delAt = Number(meta.delMaps[id]) || 0;
        if (delAt >= cldUpd && delAt > 0) continue;
        const loc = localById.get(id);
        const locUpd = loc ? Number(loc.upd) || 0 : 0;
        if (!loc || cldUpd > locUpd + UPD_TOLERANCE_MS) {
          try {
            const downloaded = await downloadMap(user, data, loc ? br.readDoc(loc.id) : null);
            if (downloaded) {
              br.upsertDoc(downloaded.entry, downloaded.docData);
              meta.knownMaps[id] = cldUpd || Date.now();
              delete meta.delMaps[id];
              changed = true;
              if (activeId && safeId(activeId, 'd') === id) activeUpdated = true;
            }
          } catch (err) {
            console.error('Live map download failed:', err);
          }
        }
      }

      if (changed) {
        saveMeta(uid, meta);
        stats.maps = Object.keys(meta.knownMaps).length;
        saveLastSync(Date.now());
        br.refreshHome();
        if (activeUpdated && activeId && typeof br.reloadActiveDoc === 'function') {
          br.reloadActiveDoc(activeId);
        }
        if (overlayEl && overlayEl.classList.contains('open')) renderModal();
      }
    },
    (err) => {
      if (isQuotaError(err)) {
        setStatus('err', TXT.quotaErr);
      } else {
        console.error('Live maps listener error:', err);
      }
    },
  );

  projsFirstSnap = true;
  unsubProjs = onSnapshot(
    query(collection(db, projsPath), where('ownerId', '==', uid), limit(200)),
    (snap) => {
      if (projsFirstSnap) { projsFirstSnap = false; return; }
      if (snap.metadata.hasPendingWrites) return;
      if (syncing) { pendingSync = true; return; }
      if (!currentUser || currentUser.uid !== uid || !window.__CMX?.getProjects || !window.__CMX?.setProjects) return;

      const meta = loadMeta(uid);
      const localList = window.__CMX.getProjects();
      const map = new Map();
      localList.forEach((p) => { if (p && p.id) map.set(safeId(p.id, 'p'), p); });
      let changed = false;

      for (const ch of snap.docChanges()) {
        const data = ch.doc.data();
        const id = data?.projectId || ch.doc.id;
        if (ch.type === 'removed') {
          if (deletingProjIds.has(id)) continue;
          if (map.has(id) && Object.prototype.hasOwnProperty.call(meta.knownProjs, id)) {
            map.delete(id);
            delete meta.knownProjs[id];
            changed = true;
          }
          continue;
        }
        const cldUpd = Number(data?.clientUpdatedAt) || 0;
        const delAt = Number(meta.delProjs[id]) || 0;
        if (delAt >= cldUpd && delAt > 0) continue;
        const loc = map.get(id);
        const locUpd = loc ? Number(loc.updatedAt || loc.createdAt) || 0 : 0;
        if (!loc || cldUpd > locUpd + UPD_TOLERANCE_MS) {
          map.set(id, {
            id: data.projectId || id,
            name: data.name || 'Project',
            desc: data.desc || '',
            color: data.color || '#2f6bff',
            icon: data.icon || '📁',
            docIds: Array.isArray(data.docIds) ? data.docIds.slice() : [],
            createdAt: cldUpd || Date.now(),
            updatedAt: cldUpd || Date.now(),
          });
          meta.knownProjs[id] = cldUpd || Date.now();
          delete meta.delProjs[id];
          changed = true;
        }
      }

      if (changed) {
        saveMeta(uid, meta);
        window.__CMX.setProjects([...map.values()]);
        stats.projects = Object.keys(meta.knownProjs).length;
        saveLastSync(Date.now());
        if (overlayEl && overlayEl.classList.contains('open')) renderModal();
      }
    },
    (err) => {
      if (isQuotaError(err)) {
        setStatus('err', TXT.quotaErr);
      } else {
        console.error('Live projects listener error:', err);
      }
    },
  );
}

function scheduleAutoSync(customDelayMs) {
  if (!authReady || !currentUser || !getAutoSync()) return;
  if (syncing) {
    pendingSync = true;
    return;
  }
  if (autoTimer) clearTimeout(autoTimer);
  const base = typeof customDelayMs === 'number' ? customDelayMs : 1800;
  const waitMs = Math.max(base, 1200 - (Date.now() - lastAutoRun));
  autoTimer = setTimeout(() => {
    autoTimer = null;
    lastAutoRun = Date.now();
    syncAll('merge', { silent: true });
  }, waitMs);
}

function setStatus(cls, msg) {
  syncStatus = { cls, msg };
}

function fmtTime(ts) {
  if (!ts) return TXT.never;
  try {
    return new Date(ts).toLocaleString(LANG === 'vi' ? 'vi-VN' : LANG === 'zh' ? 'zh-CN' : 'en-US');
  } catch {
    return TXT.never;
  }
}

async function handleSignIn() {
  if (!auth || !googleProvider) return;
  try {
    setStatus('', '...');
    renderUI();
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    console.error('Sign-in error:', err);
    setStatus('err', TXT.signInErr);
    notifyToast(TXT.signInErr);
    renderUI();
  }
}

async function handleSignOut() {
  if (!auth) return;
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  pendingSync = false;
  stopLiveListeners();
  try {
    await signOut(auth);
    setStatus('', TXT.ready);
    renderUI();
  } catch (err) {
    console.error('Sign-out error:', err);
  }
}

// ---- UI Rendering & Mounting ----
let overlayEl = null;

function avatarHtml(user) {
  if (user?.photoURL) {
    return `<img class="cmc-av" src="${escHtml(user.photoURL)}" alt="" referrerpolicy="no-referrer">`;
  }
  const ch = ((user?.displayName || user?.email || '?')[0] || '?').toUpperCase();
  return `<span class="cmc-av-fallback">${escHtml(ch)}</span>`;
}

function ensureModal() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement('div');
  overlayEl.className = 'cmc-ov';
  overlayEl.id = 'cmc-ov';
  overlayEl.addEventListener('click', (e) => {
    if (e.target === overlayEl) closeModal();
  });
  document.body.appendChild(overlayEl);
  return overlayEl;
}

function openModal() {
  ensureModal().classList.add('open');
  renderUI();
}

function closeModal() {
  if (overlayEl) overlayEl.classList.remove('open');
}

function googleIconSvg() {
  return '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.11z"/><path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"/></svg>';
}

function renderModal() {
  if (!overlayEl || !overlayEl.classList.contains('open')) return;
  const user = currentUser;
  const autoOn = getAutoSync();

  if (!user) {
    overlayEl.innerHTML = `
      <div class="cmc-dlg" role="dialog" aria-modal="true">
        <div class="cmc-hd">
          <h3>☁️ ${escHtml(TXT.modalTitle)}</h3>
          <button type="button" class="cmc-x" data-cmc-close>×</button>
        </div>
        <div class="cmc-hero">
          <div class="cmc-hero-ico">☁️</div>
          <p>${escHtml(TXT.heroText)}</p>
        </div>
        ${syncStatus.cls === 'err' ? `<div class="cmc-status err">${escHtml(syncStatus.msg)}</div>` : ''}
        <button type="button" class="cmc-google-btn" id="cmc-signin-btn">${googleIconSvg()}<span>${escHtml(TXT.signInBtn)}</span></button>
        <p class="cmc-note">${escHtml(TXT.imgNote)}</p>
        <div class="cmc-ft">
          <span></span>
          <button type="button" class="btn" data-cmc-close>${escHtml(TXT.close)}</button>
        </div>
      </div>`;
  } else {
    overlayEl.innerHTML = `
      <div class="cmc-dlg" role="dialog" aria-modal="true">
        <div class="cmc-hd">
          <h3>☁️ ${escHtml(TXT.modalTitle)}</h3>
          <button type="button" class="cmc-x" data-cmc-close>×</button>
        </div>
        <div class="cmc-profile">
          ${avatarHtml(user)}
          <div class="cmc-profile-info">
            <div class="cmc-profile-name">${escHtml(user.displayName || 'ClockMind User')}</div>
            <div class="cmc-profile-email">${escHtml(user.email || '')}</div>
          </div>
          <span class="cmc-dot ${manualSyncing ? 'syncing' : syncStatus.cls === 'err' ? 'err' : ''}"></span>
        </div>
        <div class="cmc-stats">
          <div class="cmc-stat"><b>${stats.maps}</b><span>${escHtml(TXT.mapsLbl)}</span></div>
          <div class="cmc-stat"><b>${stats.projects}</b><span>${escHtml(TXT.projLbl)}</span></div>
        </div>
        <div class="cmc-status ${syncStatus.cls}">${escHtml(syncStatus.msg)}</div>
        <label class="cmc-toggle-row">
          <span>${escHtml(TXT.autoSync)}</span>
          <input type="checkbox" id="cmc-auto-chk" ${autoOn ? 'checked' : ''}>
        </label>
        <div class="cmc-actions">
          <button type="button" class="btn p" id="cmc-sync-merge" ${manualSyncing ? 'disabled' : ''}>🔄 ${escHtml(TXT.syncNow)}</button>
          <div class="cmc-actions-2">
            <button type="button" class="btn" id="cmc-sync-push" ${manualSyncing ? 'disabled' : ''}>⬆ ${escHtml(TXT.pushAll)}</button>
            <button type="button" class="btn" id="cmc-sync-pull" ${manualSyncing ? 'disabled' : ''}>⬇ ${escHtml(TXT.pullAll)}</button>
          </div>
        </div>
        <p class="cmc-note">${escHtml(TXT.lastSync)} <b>${escHtml(fmtTime(stats.lastSync))}</b><br>${escHtml(TXT.imgNote)}</p>
        <div class="cmc-ft">
          <button type="button" class="btn dng" id="cmc-signout-btn">${escHtml(TXT.signOutBtn)}</button>
          <button type="button" class="btn" data-cmc-close>${escHtml(TXT.close)}</button>
        </div>
      </div>`;
  }

  overlayEl.querySelectorAll('[data-cmc-close]').forEach((b) => {
    b.onclick = closeModal;
  });
  const si = overlayEl.querySelector('#cmc-signin-btn');
  if (si) si.onclick = handleSignIn;
  const so = overlayEl.querySelector('#cmc-signout-btn');
  if (so) so.onclick = handleSignOut;
  const sm = overlayEl.querySelector('#cmc-sync-merge');
  if (sm) sm.onclick = () => syncAll('merge', { silent: false });
  const sp = overlayEl.querySelector('#cmc-sync-push');
  if (sp) sp.onclick = () => syncAll('push', { silent: false });
  const sl = overlayEl.querySelector('#cmc-sync-pull');
  if (sl) sl.onclick = () => syncAll('pull', { silent: false });
  const ac = overlayEl.querySelector('#cmc-auto-chk');
  if (ac) ac.onchange = () => setAutoSync(ac.checked);
}

function mountButtons() {
  const homeBtns = document.querySelector('#home .top > div:last-child');
  if (homeBtns) {
    let hb = document.getElementById('cmc-home-btn');
    if (!hb) {
      hb = document.createElement('button');
      hb.type = 'button';
      hb.id = 'cmc-home-btn';
      hb.className = 'btn cmc-trigger';
      hb.onclick = openModal;
      const hs = document.getElementById('hS');
      if (hs) homeBtns.insertBefore(hb, hs);
      else homeBtns.appendChild(hb);
    }
    if (currentUser) {
      hb.classList.add('signed-in');
      const short = (currentUser.displayName || currentUser.email || '').split(/[@ ]/)[0].slice(0, 14);
      hb.innerHTML = `${avatarHtml(currentUser)}<span>${escHtml(short)}</span><span class="cmc-dot ${manualSyncing ? 'syncing' : syncStatus.cls === 'err' ? 'err' : ''}"></span>`;
    } else {
      hb.classList.remove('signed-in');
      hb.innerHTML = `☁️ <span>${escHtml(TXT.btnOut)}</span>`;
    }
  }

  const bar = document.getElementById('bar');
  if (bar) {
    let bb = document.getElementById('cmc-bar-btn');
    if (!bb) {
      bb = document.createElement('button');
      bb.type = 'button';
      bb.id = 'cmc-bar-btn';
      bb.className = 'cmc-bar-btn';
      bb.title = TXT.modalTitle;
      bb.onclick = openModal;
      const bk = document.getElementById('bK');
      if (bk) bar.insertBefore(bb, bk);
      else bar.appendChild(bb);
    }
    if (currentUser) {
      bb.innerHTML = `<span class="cmc-dot ${manualSyncing ? 'syncing' : syncStatus.cls === 'err' ? 'err' : ''}"></span><span>${escHtml(TXT.btnBar)}</span>`;
    } else {
      bb.innerHTML = `☁️`;
    }
  }

  const setDlg = document.querySelector('#set > div');
  if (setDlg) {
    let sb = document.getElementById('cmc-set-box');
    if (!sb) {
      sb = document.createElement('div');
      sb.id = 'cmc-set-box';
      sb.className = 'cmc-set-box';
      const firstH4 = setDlg.querySelector('h4');
      if (firstH4) setDlg.insertBefore(sb, firstH4);
      else setDlg.appendChild(sb);
    }
    if (currentUser) {
      sb.innerHTML = `<div><b>☁️ ${escHtml(currentUser.displayName || currentUser.email || '')}</b><small>${escHtml(TXT.lastSync)} ${escHtml(fmtTime(stats.lastSync))}</small></div><button type="button" class="btn p" id="cmc-set-open" style="margin:0">${escHtml(TXT.setBtn)}</button>`;
    } else {
      sb.innerHTML = `<div><b>☁️ ${escHtml(TXT.setTitle)}</b><small>${escHtml(TXT.setSubOut)}</small></div><button type="button" class="btn" id="cmc-set-open" style="margin:0">${escHtml(TXT.btnOut)}</button>`;
    }
    const openBtn = sb.querySelector('#cmc-set-open');
    if (openBtn) openBtn.onclick = openModal;
  }
}

function renderUI() {
  mountButtons();
  renderModal();
}

async function initFirebase() {
  stats.lastSync = loadLastSync();
  renderUI();

  // Always attach local hooks early so deletes/saves never get missed
  window.__cmCloudNotifySave = () => scheduleAutoSync();
  window.__cmCloudDeleteMap = handleLocalDeleteMap;
  window.__cmCloudRestoreMap = handleLocalRestoreMap;
  window.__cmCloudDeleteProject = handleLocalDeleteProject;

  try {
    const cfg = await fetch('/firebase-applet-config.json', { cache: 'no-store' }).then((r) => r.json());
    if (!cfg || !cfg.projectId || !cfg.firestoreDatabaseId) {
      console.warn('ClockMind Cloud: missing firebase-applet-config.json');
      return;
    }
    app = getApps().length ? getApp() : initializeApp(cfg);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();

    if (typeof window !== 'undefined') {
      testConnection();
    }

    onAuthStateChanged(auth, async (user) => {
      authReady = true;
      currentUser = user || null;
      stopLiveListeners();
      if (user) {
        stats.lastSync = loadLastSync();
        const meta = loadMeta(user.uid);
        stats.maps = Object.keys(meta.knownMaps).length;
        stats.projects = Object.keys(meta.knownProjs).length;
        renderUI();
        if (getAutoSync()) {
          await syncAll('merge', { silent: true });
          if (currentUser && currentUser.uid === user.uid && getAutoSync()) {
            startLiveListeners(user);
          }
        }
      } else {
        stats.maps = 0;
        stats.projects = 0;
        setStatus('', TXT.ready);
        renderUI();
      }
    });

    // Re-sync gently when tab regains focus or network returns
    window.addEventListener('online', () => {
      if (authReady && currentUser && getAutoSync()) scheduleAutoSync(600);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && authReady && currentUser && getAutoSync()) {
        scheduleAutoSync(800);
      }
    });
  } catch (err) {
    console.warn('ClockMind Cloud init skipped (offline?):', err);
  }
}

window.__cmCloud = {
  open: openModal,
  sync: () => syncAll('merge'),
  scheduleAutoSync,
  deleteMap: handleLocalDeleteMap,
  restoreMap: handleLocalRestoreMap,
  deleteProject: handleLocalDeleteProject,
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { initFirebase(); });
} else {
  initFirebase();
}

setTimeout(renderUI, 450);
