(function () {
  'use strict';

  var SPLASH_KEY = 'kgs_atlas_splash_shown_v1';
  var INSTALL_DISMISS_KEY = 'kgs_atlas_install_dismissed_v1';
  var INSTALL_DONE_KEY = 'kgs_atlas_install_done_v1';
  var INSTALL_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

  var deferredPrompt = null;
  var installEl = null;

  function removeSplashImmediately() {
    var splash = document.getElementById('appSplash');
    if (splash && splash.parentNode) {
      splash.parentNode.removeChild(splash);
    }
  }

  function hideSplash() {
    var splash = document.getElementById('appSplash');
    if (!splash) return;

    splash.classList.add('is-hidden');
    window.setTimeout(function () {
      if (splash.parentNode) {
        splash.parentNode.removeChild(splash);
      }
    }, 520);
  }

  function initSplash() {
    var splash = document.getElementById('appSplash');
    if (!splash) return;

    var alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(SPLASH_KEY) === '1';
    } catch (err) {}

    if (alreadyShown) {
      removeSplashImmediately();
      return;
    }

    try {
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch (err) {}

    var started = Date.now();
    var minVisible = 720;

    function finish() {
      var wait = Math.max(0, minVisible - (Date.now() - started));
      window.setTimeout(hideSplash, wait);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', finish, { once: true });
    } else {
      finish();
    }
  }

  function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    window.addEventListener('load', function () {
      navigator.serviceWorker
        .register('service-worker.js', { scope: './' })
        .catch(function () {});
    });
  }

  /* ---------------- Install prompt ---------------- */

  function isStandalone() {
    if (window.navigator.standalone === true) return true;
    return !!(
      window.matchMedia &&
      window.matchMedia('(display-mode: standalone)').matches
    );
  }

  function isIosDevice() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function readStore(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (err) {}
  }

  function installDismissed() {
    var raw = readStore(INSTALL_DISMISS_KEY);
    if (!raw) return false;
    var when = parseInt(raw, 10);
    if (!when || isNaN(when)) return false;
    return Date.now() - when < INSTALL_DISMISS_MS;
  }

  function dismissInstall() {
    writeStore(INSTALL_DISMISS_KEY, String(Date.now()));
    hideInstallPrompt();
  }

  function hideInstallPrompt() {
    if (!installEl) return;
    installEl.classList.remove('is-visible');
    var el = installEl;
    installEl = null;
    window.setTimeout(function () {
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 320);
  }

  function buildInstallPrompt(mode) {
    var wrap = document.createElement('div');
    wrap.id = 'kgsInstallPrompt';
    wrap.className = 'kgs-install';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-live', 'polite');
    wrap.setAttribute('aria-label', 'Install KGS Atlas app');

    var copy =
      mode === 'ios'
        ? 'Tap the Share button, then choose \u201cAdd to Home Screen\u201d.'
        : 'Add KGS Atlas to your home screen for faster access and offline learning.';

    wrap.innerHTML =
      '<div class="kgs-install-card">' +
        '<div class="kgs-install-icon">' +
          '<img src="icons/icon-192.png" alt="" width="48" height="48" loading="lazy" decoding="async">' +
        '</div>' +
        '<div class="kgs-install-copy">' +
          '<p class="kgs-install-title">Install KGS Atlas</p>' +
          '<p class="kgs-install-text">' + copy + '</p>' +
        '</div>' +
        (mode === 'ios'
          ? ''
          : '<div class="kgs-install-actions">' +
              '<button type="button" class="kgs-install-btn" id="kgsInstallBtn">Install</button>' +
            '</div>') +
        '<button type="button" class="kgs-install-close" id="kgsInstallClose" aria-label="Dismiss install prompt">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
            '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>' +
          '</svg>' +
        '</button>' +
      '</div>';

    document.body.appendChild(wrap);
    installEl = wrap;

    // Force a style flush so the enter transition runs reliably.
    void wrap.offsetWidth;
    wrap.classList.add('is-visible');

    var closeBtn = document.getElementById('kgsInstallClose');
    if (closeBtn) {
      closeBtn.addEventListener('click', dismissInstall);
    }

    var installBtn = document.getElementById('kgsInstallBtn');
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferredPrompt) {
          hideInstallPrompt();
          return;
        }

        var promptEvent = deferredPrompt;
        deferredPrompt = null;
        installBtn.disabled = true;
        hideInstallPrompt();

        promptEvent.prompt();

        if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
          promptEvent.userChoice
            .then(function (choice) {
              if (choice && choice.outcome === 'dismissed') {
                writeStore(INSTALL_DISMISS_KEY, String(Date.now()));
              }
            })
            .catch(function () {});
        }
      });
    }
  }

  function showInstallPrompt(mode) {
    if (installEl) return;
    if (isStandalone()) return;
    if (readStore(INSTALL_DONE_KEY) === '1') return;
    if (installDismissed()) return;

    buildInstallPrompt(mode);
  }

  function initInstallPrompt() {
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredPrompt = event;
      window.setTimeout(function () {
        showInstallPrompt('native');
      }, 1500);
    });

    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      writeStore(INSTALL_DONE_KEY, '1');
      hideInstallPrompt();
    });

    if (isIosDevice() && !isStandalone()) {
      window.setTimeout(function () {
        showInstallPrompt('ios');
      }, 1800);
    }
  }

  function init() {
    initSplash();
    initServiceWorker();
  }

  // Attach install listeners immediately so the event is never missed.
  initInstallPrompt();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
