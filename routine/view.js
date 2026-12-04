(async function () {
  'use strict';

  var embedded = window.frameElement && window.frameElement.hasAttribute('data-routine-shell');
  if (embedded) document.querySelector('.home').href = 'chooser.html';

  var params = new URLSearchParams(window.location.search);
  var routines;
  try {
    var response = await fetch('routines.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    routines = await response.json();
  } catch (error) {
    console.error('Unable to load routine configuration:', error);
    var main = document.querySelector('main');
    main.setAttribute('role', 'alert');
    main.textContent = 'Unable to load routines. Please try again.';
    return;
  }
  var routineName = params.get('routine') || 'morning-week';
  var routine = Object.prototype.hasOwnProperty.call(routines, routineName) ? routines[routineName] : routines['morning-week'];
  document.title = routine.icon;
  if (routineName === 'evening') {
    document.body.classList.add('evening');
    document.querySelector('meta[name="theme-color"]').content = '#171923';
  }
  if (embedded) {
    window.parent.document.title = document.title;
    window.parent.document.querySelector('meta[name="theme-color"]').content =
      document.querySelector('meta[name="theme-color"]').content;
  }
  var tasks = document.getElementById('tasks');
  if (routine === routines['morning-week']) {
    tasks.classList.add('morning-week');
  }
  if (routine.popup) {
    var popupButton = document.querySelector('.popup-button');
    var popupError = document.querySelector('.popup-error');
    var popupLink = popupError.querySelector('a');
    popupButton.textContent = routine.popup.icon;
    popupButton.setAttribute('aria-label', routine.popup.label);
    popupLink.href = routine.popup.url;
    popupLink.textContent = routine.popup.label + ' in a new tab';
    popupButton.hidden = false;
    popupButton.addEventListener('click', function () {
      var popup = window.open(popupLink.href, '_blank', 'popup,width=400,height=760');
      if (popup) {
        popup.opener = null;
        popupError.hidden = true;
      } else {
        popupError.hidden = false;
      }
    });
  }
  if (routineName === 'evening') {
    tasks.classList.add('evening');
    document.querySelector('main').classList.add('evening');
  }
  routine.tasks.forEach(function (task) {
    var button = document.createElement('button');
    button.className = 'task';
    button.type = 'button';
    button.dataset.task = task.id;
    button.dataset.dependsOn = (task.dependsOn || []).join(' ');
    button.setAttribute('aria-label', task.label);
    button.innerHTML = '<span class="icon" aria-hidden="true"></span><span class="check" aria-hidden="true">✅</span>';
    button.querySelector('.icon').textContent = task.icon;
    tasks.appendChild(button);
  });

  // Optional URL overrides, e.g. ?time=07:30&minutes=60
  var timeParam = /^(\d{1,2}):(\d{2})$/.exec(params.get('time') || '');
  var TARGET_HOUR = timeParam ? Math.min(23, parseInt(timeParam[1], 10)) : routine.hour;
  var TARGET_MINUTE = timeParam ? Math.min(59, parseInt(timeParam[2], 10)) : routine.minute;
  var minutesParam = parseInt(params.get('minutes'), 10);
  var FULL_MINUTES = minutesParam > 0 && minutesParam <= 720 ? minutesParam : 60;
  var FULL_MS = FULL_MINUTES * 60 * 1000;
  var TIME_UP_MS = 4 * 60 * 60 * 1000; // keep showing "time's up" for 4h after the target time

  var remainingPath = document.getElementById('remaining');
  var timeUp = document.getElementById('timeup');
  var ticks = document.getElementById('ticks');
  var hourHand = document.getElementById('hour-hand');
  var minuteHand = document.getElementById('minute-hand');
  var party = document.getElementById('party');
  party.textContent = routine.successIcon;
  var taskButtons = Array.prototype.slice.call(document.querySelectorAll('.task'));

  // Clock-face ticks (12 positions).
  for (var i = 0; i < 12; i++) {
    var a = (i / 12) * 2 * Math.PI;
    var inner = i % 3 === 0 ? 78 : 84;
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', 100 + inner * Math.sin(a));
    line.setAttribute('y1', 100 - inner * Math.cos(a));
    line.setAttribute('x2', 100 + 92 * Math.sin(a));
    line.setAttribute('y2', 100 - 92 * Math.cos(a));
    line.setAttribute('stroke-width', i % 3 === 0 ? 4 : 2);
    ticks.appendChild(line);
  }

  function getTarget(now) {
    var target = new Date(now);
    target.setHours(TARGET_HOUR, TARGET_MINUTE, 0, 0);
    if (now - target > TIME_UP_MS) {
      target.setDate(target.getDate() + 1);
    }
    return target;
  }

  // Draw the remaining-time slice clockwise from the current minute-hand position.
  function sectorPath(startAngle, fraction) {
    if (fraction <= 0) return '';
    if (fraction >= 1) return 'M100,10 A90,90 0 1,1 100,190 A90,90 0 1,1 100,10 Z';
    var endAngle = startAngle + fraction * 2 * Math.PI;
    var startX = 100 + 90 * Math.sin(startAngle);
    var startY = 100 - 90 * Math.cos(startAngle);
    var endX = 100 + 90 * Math.sin(endAngle);
    var endY = 100 - 90 * Math.cos(endAngle);
    var largeArc = fraction > 0.5 ? 1 : 0;
    return 'M100,100 L' + startX.toFixed(2) + ',' + startY.toFixed(2) +
      ' A90,90 0 ' + largeArc + ',1 ' + endX.toFixed(2) + ',' + endY.toFixed(2) + ' Z';
  }

  function updateTimer() {
    var now = new Date();
    var remainingMs = getTarget(now) - now;
    var fraction = Math.max(0, Math.min(1, remainingMs / FULL_MS));
    var minuteAngle = (now.getMinutes() + now.getSeconds() / 60) * 2 * Math.PI / 60;
    var hourAngle = ((now.getHours() % 12) + now.getMinutes() / 60 + now.getSeconds() / 3600) * 2 * Math.PI / 12;
    var minuteX = 100 + 72 * Math.sin(minuteAngle);
    var minuteY = 100 - 72 * Math.cos(minuteAngle);
    var hourX = 100 + 50 * Math.sin(hourAngle);
    var hourY = 100 - 50 * Math.cos(hourAngle);
    minuteHand.setAttribute('x2', minuteX.toFixed(2));
    minuteHand.setAttribute('y2', minuteY.toFixed(2));
    hourHand.setAttribute('x2', hourX.toFixed(2));
    hourHand.setAttribute('y2', hourY.toFixed(2));
    remainingPath.setAttribute('d', sectorPath(minuteAngle, fraction));
    var color = '#4caf50';
    if (fraction <= 1 / 12) color = '#e53935';
    else if (fraction <= 1 / 3) color = '#ff9800';
    remainingPath.setAttribute('fill', color);
    timeUp.classList.toggle('show', remainingMs <= 0);
  }

  // Task state is separate for each routine and day.
  function todayKey() {
    var d = new Date();
    return routine.storage + '-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function loadState() {
    try {
      return JSON.parse(window.localStorage.getItem(todayKey())) || {};
    } catch (e) {
      return {};
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(todayKey(), JSON.stringify(state));
    } catch (e) { /* ignore */ }
  }

  var currentKey = todayKey();
  var state = loadState();

  function render() {
    var allDone = true;
    var stateChanged = false;
    taskButtons.forEach(function (btn) {
      var dependencies = btn.dataset.dependsOn ? btn.dataset.dependsOn.split(' ') : [];
      var blocked = dependencies.some(function (dependency) {
        return !state[dependency];
      });
      if (blocked && state[btn.dataset.task]) {
        state[btn.dataset.task] = false;
        stateChanged = true;
      }
      var done = !!state[btn.dataset.task];
      btn.disabled = blocked;
      btn.classList.toggle('done', done);
      btn.setAttribute('aria-pressed', done);
      if (!done) allDone = false;
    });
    if (stateChanged) saveState(state);
    party.classList.toggle('show', allDone);
  }

  taskButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state[btn.dataset.task] = !state[btn.dataset.task];
      saveState(state);
      render();
    });
  });

  // Full screen + keep the screen awake (best effort, requires a user gesture).
  var wakeLock = null;
  function requestWakeLock() {
    if ('wakeLock' in navigator && !wakeLock) {
      navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        lock.addEventListener('release', function () { wakeLock = null; });
      }).catch(function () { /* ignore */ });
    }
  }
  document.addEventListener('click', function (event) {
    if (event.target.closest('a')) return;
    var fullscreenDocument = embedded ? window.parent.document : document;
    var el = fullscreenDocument.documentElement;
    var fs = el.requestFullscreen || el.webkitRequestFullscreen;
    var isFullscreen = fullscreenDocument.fullscreenElement || fullscreenDocument.webkitFullscreenElement;
    if (!event.target.closest('button')) {
      if (isFullscreen) {
        var exitFullscreen = fullscreenDocument.exitFullscreen || fullscreenDocument.webkitExitFullscreen;
        if (exitFullscreen) {
          try {
            var exitPromise = exitFullscreen.call(fullscreenDocument);
            if (exitPromise && exitPromise.catch) exitPromise.catch(function (error) { console.warn('Unable to exit fullscreen:', error); });
          } catch (error) { console.warn('Unable to exit fullscreen:', error); }
        }
      } else if (fs) {
        try {
          var requestPromise = fs.call(el);
          if (requestPromise && requestPromise.catch) requestPromise.catch(function (error) { console.warn('Unable to enter fullscreen:', error); });
        } catch (error) { console.warn('Unable to enter fullscreen:', error); }
      } else {
        console.warn('Fullscreen is not supported by this browser.');
      }
    }
    requestWakeLock();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') requestWakeLock();
  });

  function tick() {
    if (todayKey() !== currentKey) {
      currentKey = todayKey();
      state = loadState();
      render();
    }
    updateTimer();
  }

  render();
  tick();
  setInterval(tick, 1000);
})();
