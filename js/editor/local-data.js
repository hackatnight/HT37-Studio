/**
 * @file     js/editor/local-data.js
 * @layer    EDITOR logic (live values from THIS computer)
 * @summary  Every face that is loaded shows real values from the machine the editor runs on instead of placeholder numbers:
 *             - time, seconds, date (all formats), weekday, year: the computer clock (or the stopped time typed in the Simulation card);
 *             - battery %: the computer's battery (navigator.getBattery) until a watch reports its own;
 *             - weather temperature, today's high/low and sky icon: the location saved in Live Weather (ZIP/city/GPS), fetched quietly on load.
 *               GPS is only asked for if the browser has ALREADY granted it; otherwise pick a location once in Alerts > Live Weather.
 *           Anything with no local source (blood pressure, SpO2, heading ...) keeps the sample value from catalog.js.
 * API      HT37.localData = { sim(), text(type, sub, hasAmPm), refreshWeather(), state }   (text() used by js/decompiler/vault.js)
 * Needs    js/studio2/catalog.js (value table), js/commands/live-weather.js (optional), global `sensors`.
 */
(function () {
  window.HT37 = window.HT37 || {};
  const state = { battery: null, charging: false, hiC: null, loC: null, place: '', weatherAt: 0, msg: '' };
  const $ = (id) => document.getElementById(id);
  const toF = (c) => c * 9 / 5 + 32;

  /** Values for catalog.text(): real clock when live, else the Simulation card's typed time/date/weekday. */
  function sim() {
    const S = (window.HT37S && HT37S.catalog) ? HT37S.catalog.defaultSim() : {};
    const live = !window.simClock || window.simClock.live, n = new Date();
    S.live = true; // clock fields below are filled by hand when stopped
    if (!live) {
      const t = window.getSimClockParts(), d = $('simDateInput'), w = $('simWeekdaySelect'), mt = d && /^(\d{1,2})\/(\d{1,2})/.exec(d.value || '');
      S.live = false; S.h = t.h; S.m = t.m; S.s = Math.floor(t.s); S.year = n.getFullYear();
      S.mon = mt ? +mt[1] : n.getMonth() + 1; S.day = mt ? +mt[2] : n.getDate(); S.dow = w ? +w.value : (n.getDay() + 6) % 7;
    }
    const se = typeof sensors !== 'undefined' ? sensors : {};
    const imperial = ((($('decompLocaleSelect') || {}).value) || 'EN_IMPERIAL') === 'EN_IMPERIAL';
    if (se.steps != null) S.steps = Math.round(se.steps);
    if (se.hr != null) S.hr = Math.round(se.hr);
    if (se.battery != null) S.batt = Math.round(se.battery);
    if (se.heading != null) S.heading = Math.round(se.heading);
    if (se.spo2 > 0) S.spo2 = se.spo2;
    if (se.bpSys > 0) { S.bpSys = se.bpSys; S.bpDia = se.bpDia; }
    S.kcal = Math.round(S.steps * 0.0151); S.distMi = S.steps * 0.000475;
    S.fahrenheit = imperial;
    if (se.weatherTemp != null) S.tempF = toF(se.weatherTemp);
    if (state.hiC != null) { S.hiF = toF(state.hiC); S.loF = toF(state.loC); }
    else if (se.weatherTemp != null) { S.hiF = toF(se.weatherTemp) + 4; S.loF = toF(se.weatherTemp) - 8; }
    return S;
  }

  /** Printed value for a number widget (type 2 or 3). Temperatures follow the metric/imperial selector. */
  function text(type, sub, hasAmPm) {
    if (!(window.HT37S && HT37S.catalog)) return '00';
    const S = sim(); let s = HT37S.catalog.text(type, sub, S, hasAmPm);
    if (!S.fahrenheit && /^-?\d+F$/.test(s)) s = Math.round((parseInt(s, 10) - 32) * 5 / 9) + 'C';
    return s;
  }

  // ---- computer battery ----
  function setBattery(b) {
    state.battery = Math.round(b.level * 100); state.charging = !!b.charging;
    const LD = HT37.liveData; if (LD && LD.isLive && LD.isLive()) return; // a connected watch reports its own battery
    if (typeof sensors !== 'undefined') { sensors.battery = state.battery; sensors.charging = state.charging; }
    const sl = $('simBat'), v = $('valBat'); if (sl) sl.value = state.battery; if (v) v.textContent = state.battery;
    if (typeof window.syncBinWidgetsWithSensors === 'function') window.syncBinWidgetsWithSensors();
  }
  function startBattery() {
    if (!navigator.getBattery) return;
    navigator.getBattery().then((b) => { setBattery(b); ['levelchange', 'chargingchange'].forEach((e) => b.addEventListener(e, () => setBattery(b))); }).catch(() => {});
  }

  // ---- weather from the saved location (no permission prompt) ----
  async function refreshWeather() {
    const LW = HT37.liveWeather; if (!LW || !LW.state) return false;
    try {
      if (LW.state.lat == null && navigator.permissions && navigator.geolocation) {
        const p = await navigator.permissions.query({ name: 'geolocation' });
        if (p.state === 'granted') await LW.locate();
      }
      if (LW.state.lat == null) { state.msg = 'No location yet: choose one in Alerts > Live Weather to see local weather on the face.'; return false; }
      const fc = await LW.fetchForecast(LW.state.lat, LW.state.lon);
      state.hiC = fc.days[0].max; state.loC = fc.days[0].min; state.place = LW.state.label || ''; state.weatherAt = Date.now();
      if (typeof sensors !== 'undefined') {
        sensors.weatherTemp = Math.round(fc.cur.temperature_2m);
        const code = LW.wmoToSky(fc.cur.weather_code), k = (window.HT37_SKY_MAP || {}), name = Object.keys(typeof HT37_SKY_MAP !== 'undefined' ? HT37_SKY_MAP : k).find((x) => HT37_SKY_MAP[x] === code);
        if (name) sensors.weatherCond = name;
      }
      state.msg = 'Weather for ' + state.place;
      if (typeof window.syncBinWidgetsWithSensors === 'function') window.syncBinWidgetsWithSensors();
      return true;
    } catch (e) { state.msg = 'Weather lookup failed: ' + (e.message || e); return false; }
  }

  HT37.localData = { sim, text, refreshWeather, state };
  setTimeout(startBattery, 400);
  setTimeout(refreshWeather, 1200);
  setInterval(() => { if (Date.now() - state.weatherAt > 30 * 60 * 1000) refreshWeather(); }, 60 * 1000);
})();
