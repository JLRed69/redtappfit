// db.js — IndexedDB persistence layer

const GymDB = (() => {
  const DB_NAME = 'gymcode_db';
  const DB_VERSION = 1;
  let db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (db) { resolve(db); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('profile')) {
          d.createObjectStore('profile', { keyPath: 'id' });
        }
        if (!d.objectStoreNames.contains('logs')) {
          const ls = d.createObjectStore('logs', { keyPath: 'id', autoIncrement: true });
          ls.createIndex('date', 'date', { unique: false });
        }
        if (!d.objectStoreNames.contains('goals')) {
          d.createObjectStore('goals', { keyPath: 'exerciseId' });
        }
      };

      req.onsuccess = (e) => { db = e.target.result; resolve(db); };
      req.onerror  = (e) => reject(e.target.error);
    });
  }

  function tx(storeName, mode = 'readonly') {
    return db.transaction(storeName, mode).objectStore(storeName);
  }

  // ── Profile ──────────────────────────────────
  async function getProfile() {
    await open();
    return new Promise((resolve) => {
      const req = tx('profile').get('user');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function saveProfile(profile) {
    await open();
    return new Promise((resolve, reject) => {
      const data = { ...profile, id: 'user' };
      const req = tx('profile', 'readwrite').put(data);
      req.onsuccess = () => resolve(data);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  // ── Workout Logs ─────────────────────────────
  async function getLogs() {
    await open();
    return new Promise((resolve) => {
      const req = tx('logs').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async function getLogsByExercise(exerciseId) {
    const all = await getLogs();
    return all.filter(log =>
      log.exercises && log.exercises.some(e => e.exerciseId === exerciseId)
    ).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  async function saveLog(log) {
    await open();
    return new Promise((resolve, reject) => {
      const data = { ...log, date: log.date || new Date().toISOString() };
      const req = tx('logs', 'readwrite').add(data);
      req.onsuccess = () => resolve({ ...data, id: req.result });
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteLog(id) {
    await open();
    return new Promise((resolve, reject) => {
      const req = tx('logs', 'readwrite').delete(id);
      req.onsuccess = () => resolve();
      req.onerror = (e) => reject(e.target.error);
    });
  }

  // ── Goals ────────────────────────────────────
  async function getGoals() {
    await open();
    return new Promise((resolve) => {
      const req = tx('goals').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async function getGoal(exerciseId) {
    await open();
    return new Promise((resolve) => {
      const req = tx('goals').get(exerciseId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function saveGoal(goal) {
    await open();
    return new Promise((resolve, reject) => {
      const req = tx('goals', 'readwrite').put(goal);
      req.onsuccess = () => resolve(goal);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteGoal(exerciseId) {
    await open();
    return new Promise((resolve, reject) => {
      const req = tx('goals', 'readwrite').delete(exerciseId);
      req.onsuccess = () => resolve();
      req.onerror = (e) => reject(e.target.error);
    });
  }

  return {
    open,
    getProfile, saveProfile,
    getLogs, getLogsByExercise, saveLog, deleteLog,
    getGoals, getGoal, saveGoal, deleteGoal,
  };
})();
