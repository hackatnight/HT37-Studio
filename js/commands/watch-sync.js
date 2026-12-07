/**
 * @file     js/commands/watch-sync.js
 * @layer    WATCH COMMANDS (one "put the real data on the watch" routine)
 * @summary  After a face is flashed (and after pairing) the watch must show the REAL time, date, units and weather, not whatever it had. This file
 *           sends, in order, everything the tool knows how to push:
 *             1. time + date from this computer (0x02/0x01) and the 12/24-hour + F/C units (0x02/0x18)   [syncWatchClockQuiet in js/dfu/ota.js]
 *             2. weather for the saved Live Weather location (0x02/0x36 via HT37.liveWeather.send): current temperature, today's high/low, 6-day forecast, sky icon
 *             3. a read of the watch's own battery, steps, distance and calories (HT37.liveData.pullNow), so the tool's readouts match the watch
 *           Steps, heart rate, SpO2, blood pressure, sleep and compass are measured BY the watch and are never pushed.
 *           afterFlash(): the watch applies a new face for a while (it may ignore or drop the link), so the sync is retried at 3, 8, 15, 30 and 60 s
 *           until it gets through; if the link stays down it says what to do. Nothing is sent while a flash is running.
 * API      HT37.watchPush = { all(why), afterFlash(), state }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const state = { running: false, last: '' };
  const say = (m, k) => { state.last = m; if (typeof log === 'function') log(m, k || 'ok'); };
  const linked = () => { try { return typeof cmdChar !== 'undefined' && cmdChar && typeof bleServer !== 'undefined' && bleServer && bleServer.connected; } catch (e) { return false; } };
  const busy = () => { try { return typeof isTransferRunning !== 'undefined' && isTransferRunning; } catch (e) { return false; } };

  /** Sends time, units, weather and reads the watch values. Returns true when the clock went out. */
  async function all(why) {
    if (state.running || busy() || !linked()) return false;
    state.running = true;
    try {
      say('🔄 Syncing the watch (' + (why || 'now') + '): time, date, units, weather...');
      const ok = typeof syncWatchClockQuiet === 'function' ? await syncWatchClockQuiet(why || 'sync') : false;
      if (!ok) return false;
      const LW = HT37.liveWeather; let wx = false;
      if (LW) {
        try {
          if (LW.state.lat == null && HT37.localData) await HT37.localData.refreshWeather(); // uses an already-granted GPS permission, never prompts
          if (LW.state.lat != null) { await LW.send(); wx = true; say('🌤️ Weather sent for ' + LW.state.label); }
          else say('ℹ️ No weather location saved: choose one in Alerts > Live Weather once and it will be sent after every flash.', 'warn');
        } catch (e) { say('Weather not sent: ' + (e.message || e), 'warn'); }
      }
      if (HT37.liveData && HT37.liveData.pullNow) { await new Promise((r) => setTimeout(r, 300)); await HT37.liveData.pullNow(); }
      say('✅ Watch synced: time, date, units' + (wx ? ', weather' : ' (weather not sent)') + '.');
      return true;
    } catch (e) { say('Watch sync failed: ' + (e.message || e), 'warn'); return false; }
    finally { state.running = false; }
  }

  /** Called when a flash has finished: retry until the watch takes the data. */
  function afterFlash() {
    const delays = [3, 8, 15, 30, 60]; let i = 0, done = false;
    const next = async () => {
      if (done) return;
      if (linked() && await all('after flash')) { done = true; return; }
      if (++i < delays.length) setTimeout(next, (delays[i] - delays[i - 1]) * 1000);
      else say('⚠️ The watch did not take the time/weather after the flash (the link may have dropped while it applied the face). Pair & Bind again: the sync then runs by itself.', 'warn');
    };
    setTimeout(next, delays[0] * 1000);
  }

  HT37.watchPush = { all, afterFlash, state };
})();
