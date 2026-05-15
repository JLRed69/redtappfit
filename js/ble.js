// ble.js — BLE manager for GymCode ESP32 device

const GymBLE = (() => {

  // ── UUIDs (must match firmware) ──────────────────
  const SERVICE_UUID      = '12340000-beef-dead-cafe-000000000000';
  const REP_NOTIFY_UUID   = '12340001-beef-dead-cafe-000000000000';
  const TARGET_WRITE_UUID = '12340002-beef-dead-cafe-000000000000';
  const STATUS_UUID       = '12340003-beef-dead-cafe-000000000000';

  // ── State ────────────────────────────────────────
  let device       = null;
  let server       = null;
  let service      = null;
  let repChar      = null;
  let targetChar   = null;
  let statusChar   = null;

  let _onRep         = null;
  let _onSetComplete = null;
  let _onDisconnect  = null;
  let _onStatusChange = null;

  let status = 'disconnected'; // disconnected | connecting | connected | error

  function setStatus(s) {
    status = s;
    _onStatusChange?.(s);
  }

  // ── Public API ───────────────────────────────────
  function isSupported() {
    return !!navigator.bluetooth;
  }

  async function connect() {
    if (!isSupported()) {
      setStatus('error');
      throw new Error('Web Bluetooth no está disponible en este navegador. Usa Chrome en Android o Desktop.');
    }

    try {
      setStatus('connecting');

      device = await navigator.bluetooth.requestDevice({
        filters: [{ name: 'GymCode' }],
        optionalServices: [SERVICE_UUID],
      });

      device.addEventListener('gattserverdisconnected', _handleDisconnect);

      server  = await device.gatt.connect();
      service = await server.getPrimaryService(SERVICE_UUID);

      repChar    = await service.getCharacteristic(REP_NOTIFY_UUID);
      targetChar = await service.getCharacteristic(TARGET_WRITE_UUID);
      statusChar = await service.getCharacteristic(STATUS_UUID).catch(() => null);

      await repChar.startNotifications();
      repChar.addEventListener('characteristicvaluechanged', _handleRepNotification);

      setStatus('connected');
      return true;
    } catch (err) {
      setStatus('disconnected');
      throw err;
    }
  }

  async function disconnect() {
    if (device && device.gatt.connected) {
      device.gatt.disconnect();
    }
    _cleanup();
    setStatus('disconnected');
  }

  async function setTargetReps(reps) {
    if (!targetChar) return;
    const buf = new Uint8Array([Math.min(255, Math.max(0, reps))]);
    await targetChar.writeValue(buf);
  }

  async function resetCounter() {
    await setTargetReps(0);
  }

  function getStatus() { return status; }
  function getDeviceName() { return device?.name || null; }

  // ── Callbacks ────────────────────────────────────
  function onRep(fn)          { _onRep = fn; }
  function onSetComplete(fn)  { _onSetComplete = fn; }
  function onDisconnect(fn)   { _onDisconnect = fn; }
  function onStatusChange(fn) { _onStatusChange = fn; }

  // ── Internal ─────────────────────────────────────
  function _handleRepNotification(event) {
    const data = event.target.value;
    // Byte 0: rep count, Byte 1: state (0=counting, 1=set_complete)
    const repCount = data.getUint8(0);
    const state    = data.getUint8(1);

    if (state === 1) {
      _onSetComplete?.(repCount);
    } else {
      _onRep?.(repCount);
    }
  }

  function _handleDisconnect() {
    _cleanup();
    setStatus('disconnected');
    _onDisconnect?.();
  }

  function _cleanup() {
    if (repChar) {
      repChar.removeEventListener('characteristicvaluechanged', _handleRepNotification);
      repChar.stopNotifications().catch(() => {});
    }
    repChar = targetChar = statusChar = service = server = null;
    // Keep device reference for reconnect possibility
  }

  return {
    isSupported,
    connect,
    disconnect,
    setTargetReps,
    resetCounter,
    getStatus,
    getDeviceName,
    onRep,
    onSetComplete,
    onDisconnect,
    onStatusChange,
  };
})();
