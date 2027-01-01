// Configurable website chat widget. Uses localStorage, no cookies.
// Defaults to https://cta.verdran.com; see chat-widget/README.md.
(function () {
  "use strict";
  // BEGIN widget defaults
  var DEFAULTS = {
    "apiBase": "https://cta.verdran.com",
    "primary": "",
    "accent": "",
    "background": "",
    "text": "",
    "fontFamily": "",
    "title": "Chat with us",
    "subtitle": "Send us a message and we'll reply here.",
    "greeting": "Hi \ud83d\udc4b How can we help? Ask us here.",
    "privacyUrl": "/privacy/",
    "agentName": "Support",
    "contactEmail": "",
    "storageKey": "site-chat"
  };
  // END widget defaults
  var script = document.currentScript;
  var OPTIONS = {
    "apiBase": "data-api",
    "primary": "data-primary",
    "accent": "data-accent",
    "background": "data-background",
    "text": "data-text",
    "fontFamily": "data-font-family",
    "title": "data-title",
    "subtitle": "data-subtitle",
    "greeting": "data-greeting",
    "privacyUrl": "data-privacy-url",
    "agentName": "data-agent-name",
    "contactEmail": "data-contact-email",
    "storageKey": "data-storage-key"
  };

  function safeUrl(value, allowPath) {
    if (typeof value !== "string" || !value) return null;
    try {
      var u = new URL(value, window.location.href);
      if (u.protocol !== "https:" && u.protocol !== "http:") return null;
      if (u.username || u.password) return null;
      if (!allowPath && !/^https?:\/\//i.test(value) && value.charAt(0) !== "/") return null;
      return value;
    } catch (e) { return null; }
  }

  function initWidget(fileConfig) {
    var cfg = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      cfg[k] = DEFAULTS[k];
      if (fileConfig && Object.prototype.hasOwnProperty.call(fileConfig, k) && typeof fileConfig[k] === "string") {
        cfg[k] = fileConfig[k];
      }
      if (script && script.hasAttribute(OPTIONS[k])) cfg[k] = script.getAttribute(OPTIONS[k]);
    });
    var API = (safeUrl(cfg.apiBase, false) || DEFAULTS.apiBase).replace(/\/+$/, "");
    var STORAGE = /^[A-Za-z0-9_-]{1,64}$/.test(cfg.storageKey) ? cfg.storageKey : DEFAULTS.storageKey;
    var KEY_ID = STORAGE + "-visitor";
    var KEY_LOG = STORAGE + "-log";
    var KEY_META = STORAGE + "-meta";
    var POLL_OPEN_MS = 4000;
    var POLL_CLOSED_MS = 20000;
    var GREETING = cfg.greeting;
    // Optional starters are kept separate from DEFAULTS, which site builds may replace.
    var startersConfig = DEFAULTS.starters || "";
    if (fileConfig && Object.prototype.hasOwnProperty.call(fileConfig, "starters") && typeof fileConfig.starters === "string") {
      startersConfig = fileConfig.starters;
    }
    if (script && script.hasAttribute("data-starters")) startersConfig = script.getAttribute("data-starters");
    // Ignore entries longer than the maximum message length accepted by the server.
    var STARTERS = startersConfig.split("|").map(function (s) { return s.trim(); }).filter(function (s) {
      return s && s.length <= 2000;
    });

    function sendStarter(text) {
      if (locked || sending || log.length) return;
      var draft = input.value;
      var draftHeight = input.style.height;
      input.value = text;
      if (form.requestSubmit) form.requestSubmit(); else sendBtn.click();
      if (draft && !input.value) {
        input.value = draft;
        input.style.height = draftHeight;
      }
      // The clicked button has been removed; keep keyboard focus inside the chat.
      if (!locked && open) input.focus();
    }

    function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

    function randomId() {
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
      var out = "";
      var buf = new Uint8Array(32);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(buf);
      } else {
        for (var i = 0; i < 32; i++) buf[i] = Math.floor(Math.random() * 256);
      }
      for (var j = 0; j < 32; j++) out += chars.charAt(buf[j] % 64);
      return out;
    }

    var visitorId = lsGet(KEY_ID);
    if (!visitorId || !/^[A-Za-z0-9_-]{16,64}$/.test(visitorId)) {
      visitorId = randomId();
      lsSet(KEY_ID, visitorId);
    }

    function loadLog() {
      try {
        var v = JSON.parse(lsGet(KEY_LOG) || "[]");
        return Array.isArray(v) ? v : [];
      } catch (e) { return []; }
    }
    function loadMeta() {
      try {
        var v = JSON.parse(lsGet(KEY_META) || "{}");
        return v && typeof v === "object" ? v : {};
      } catch (e) { return {}; }
    }
    var log = loadLog();
    var meta = loadMeta();
    function saveLog() { lsSet(KEY_LOG, JSON.stringify(log.slice(-200))); }
    function saveMeta() { lsSet(KEY_META, JSON.stringify(meta)); }

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function svg(paths) {
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 24 24");
      s.setAttribute("width", "26");
      s.setAttribute("height", "26");
      s.setAttribute("aria-hidden", "true");
      s.setAttribute("focusable", "false");
      paths.forEach(function (d) {
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        p.setAttribute("fill", "currentColor");
        s.appendChild(p);
      });
      return s;
    }

    // ---- DOM -------------------------------------------------------------
    // Additional optional settings, separate from DEFAULTS so site builds retain them.
    var extraOptions = {
      "logo": "data-logo",
      "headerBackground": "data-header-background",
      "headerText": "data-header-text",
      "launcherBackground": "data-launcher-background",
      "launcherText": "data-launcher-text",
      "layout": "data-layout",
      "inputLabel": "data-input-label",
      "inputPlaceholder": "data-input-placeholder",
      "sendLabel": "data-send-label",
      "teaser": "data-teaser",
      "buttonStyle": "data-button-style",
      "sendBackground": "data-send-background",
      "sendText": "data-send-text",
      "starterColor": "data-starter-color",
      "footerNote": "data-footer-note",
      "fontSize": "data-font-size"
    };
    Object.keys(extraOptions).forEach(function (k) {
      cfg[k] = typeof DEFAULTS[k] === "string" ? DEFAULTS[k] : "";
      if (fileConfig && Object.prototype.hasOwnProperty.call(fileConfig, k) && typeof fileConfig[k] === "string") cfg[k] = fileConfig[k];
      if (script && script.hasAttribute(extraOptions[k])) cfg[k] = script.getAttribute(extraOptions[k]);
    });
    var COMPACT = cfg.layout === "compact";

    var root = el("div", "vc-chat");
    root.setAttribute("data-open", "false");

    var greet = el("div", "vc-greet");
    greet.id = "vc-greet";
    var greetBtn = el("button", "vc-greet-text", GREETING);
    greetBtn.type = "button";
    var greetClose = el("button", "vc-greet-close", "\u00D7");
    greetClose.type = "button";
    greetClose.setAttribute("aria-label", "Close");
    greet.appendChild(greetBtn);
    greet.appendChild(greetClose);

    var launcher = el("button", "vc-launcher");
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open chat");
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "vc-panel");
    var iconChat = svg(["M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"]);
    iconChat.setAttribute("class", "vc-icon-chat");
    var iconClose = svg(["M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4 17.6 5 12 10.6z"]);
    iconClose.setAttribute("class", "vc-icon-close");
    var badge = el("span", "vc-badge");
    badge.hidden = true;
    badge.setAttribute("aria-hidden", "true");
    if (COMPACT) {
      // Filled speech bubble and a downward chevron, as used by the compact layout.
      iconChat.setAttribute("viewBox", "0 0 32 32");
      iconChat.firstChild.setAttribute("d", "M16 5C9.4 5 4 9.5 4 15c0 3 1.6 5.700 4.200 7.500L7.500 27.500l5.300-3C13.800 24.800 14.900 25 16 25c6.600 0 12-4.500 12-10S22.600 5 16 5z");
      var lines = document.createElementNS("http://www.w3.org/2000/svg", "path");
      lines.setAttribute("d", "M10.5 13h11M10.5 17.5h7");
      lines.setAttribute("class", "vc-icon-lines");
      iconChat.appendChild(lines);
      iconClose.setAttribute("viewBox", "0 0 24 24");
      iconClose.firstChild.setAttribute("d", "M5 9l7 7 7-7");
    }
    launcher.appendChild(iconChat);
    launcher.appendChild(iconClose);
    launcher.appendChild(badge);

    var panel = el("div", "vc-panel");
    panel.id = "vc-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "vc-title");
    panel.hidden = true;

    var head = el("div", "vc-head");
    var headText = el("div", "vc-head-text");
    var title = el("p", "vc-title", cfg.title);
    title.id = "vc-title";
    headText.appendChild(title);
    if (cfg.subtitle) headText.appendChild(el("p", "vc-sub", cfg.subtitle));
    var closeBtn = el("button", "vc-close", "\u00D7");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close chat");
    var logoUrl = safeUrl(cfg.logo, true);
    if (logoUrl) {
      var logo = el("img", "vc-logo");
      logo.src = logoUrl;
      logo.alt = "";
      logo.width = 40;
      logo.height = 40;
      head.appendChild(logo);
      head.classList.add("vc-head-logo");
    }
    head.appendChild(headText);
    head.appendChild(closeBtn);

    var list = el("div", "vc-log");
    list.setAttribute("role", "log");
    list.setAttribute("aria-live", "polite");
    list.setAttribute("aria-label", "Conversation");

    var status = el("p", "vc-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    var WAIT_NOTICE = "Please wait for a reply before sending more messages.";
    var lockNotice = el("p", "vc-status vc-lock-notice", WAIT_NOTICE);
    lockNotice.id = "vc-lock-notice";
    lockNotice.setAttribute("role", "status");
    lockNotice.setAttribute("aria-live", "polite");
    lockNotice.hidden = true;

    var form = el("form", "vc-form");
    var inputLabel = el("label", "vc-sr", "Your message");
    inputLabel.htmlFor = "vc-input";
    var input = el("textarea", "vc-input");
    input.id = "vc-input";
    input.rows = 1;
    input.maxLength = 2000;
    input.placeholder = "Write a message\u2026";
    var sendBtn = el("button", "vc-send");
    sendBtn.type = "submit";
    sendBtn.setAttribute("aria-label", "Send message");
    var sendIcon = svg(["M3 20.5v-6l8-2.5-8-2.5v-6l19 8.5z"]);
    sendBtn.appendChild(sendIcon);
    if (COMPACT) {
      root.classList.add("vc-compact");
      input.rows = 2;
      if (cfg.inputLabel) {
        inputLabel.className = "vc-label";
        inputLabel.textContent = cfg.inputLabel;
      }
      if (cfg.sendLabel) {
        sendBtn.textContent = cfg.sendLabel;
        sendBtn.setAttribute("aria-label", cfg.sendLabel);
      }
    }
    if (cfg.inputPlaceholder) input.placeholder = cfg.inputPlaceholder;
    form.appendChild(inputLabel);
    form.appendChild(input);
    form.appendChild(sendBtn);

    var foot = el("p", "vc-foot");
    foot.appendChild(document.createTextNode((cfg.footerNote || "Replies appear here.") + " See our "));
    var priv = el("a", null, "Privacy Policy");
    priv.href = safeUrl(cfg.privacyUrl, true) || "/privacy/";
    foot.appendChild(priv);
    foot.appendChild(document.createTextNode("."));

    panel.appendChild(head);
    panel.appendChild(list);
    panel.appendChild(status);
    panel.appendChild(lockNotice);
    panel.appendChild(form);
    input.setAttribute("aria-describedby", lockNotice.id);
    panel.appendChild(foot);
    root.appendChild(greet);
    root.appendChild(panel);
    root.appendChild(launcher);
    var theme = {
      primary: ["--forest"],
      accent: ["--mint"],
      background: ["--paper"],
      text: ["--ink"],
      fontFamily: ["--font"]
    };
    Object.keys(theme).forEach(function (k) {
      if (cfg[k]) root.style.setProperty(theme[k][0], cfg[k]);
    });
    if (cfg.primary) root.style.setProperty("--vc-primary-hover", cfg.primary);
    if (cfg.accent) {
      root.style.setProperty("--vc-accent-hover", cfg.accent);
    }
    if (cfg.primary) root.style.setProperty("--fern", cfg.primary);
    if (cfg.text) {
      root.style.setProperty("--muted", cfg.text);
    }
    if (cfg.background) {
      root.style.setProperty("--vc-surface", cfg.background);
    }
    var extraTheme = {
      headerBackground: "--vc-header-background",
      headerText: "--vc-header-text",
      launcherBackground: "--vc-launcher-background",
      launcherText: "--vc-launcher-text"
    };
    Object.keys(extraTheme).forEach(function (k) {
      if (cfg[k]) root.style.setProperty(extraTheme[k], cfg[k]);
    });
    if (cfg.headerBackground) head.style.background = "var(--vc-header-background)";
    if (cfg.headerText) {
      head.style.color = "var(--vc-header-text)";
      var subtitle = head.querySelector(".vc-sub");
      if (subtitle) subtitle.style.color = "var(--vc-header-text)";
      closeBtn.style.color = "var(--vc-header-text)";
    }
    if (cfg.launcherBackground) {
      root.classList.add("vc-launcher-custom");
    }
    if (cfg.launcherText) root.classList.add("vc-launcher-text-custom");
    if (cfg.buttonStyle === "pill" || cfg.buttonStyle === "rounded" || cfg.buttonStyle === "outline") {
      root.classList.add("vc-buttons-" + cfg.buttonStyle);
    }
    var buttonTheme = {
      sendBackground: "--vc-send-background",
      sendText: "--vc-send-text",
      starterColor: "--vc-starter-color"
    };
    Object.keys(buttonTheme).forEach(function (k) {
      if (cfg[k]) {
        root.style.setProperty(buttonTheme[k], cfg[k]);
        root.classList.add("vc-custom-" + k.replace(/[A-Z]/g, function (c) { return "-" + c.toLowerCase(); }));
      }
    });
    if (cfg.fontSize && /^[0-9]{1,2}(px)?$/.test(cfg.fontSize)) {
      var fontPx = parseInt(cfg.fontSize, 10);
      if (fontPx >= 12 && fontPx <= 32) {
        root.style.setProperty("--vc-font-size", fontPx + "px");
        root.style.setProperty("--vc-title-size", (fontPx + 4) + "px");
        root.classList.add("vc-font-size-custom");
      }
    }
    if (document.body) document.body.appendChild(root);
    else document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(root); });

    // ---- rendering -------------------------------------------------------
    function fmtTime(ts) {
      try {
        return new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      } catch (e) { return ""; }
    }
    function render() {
      list.textContent = "";
      if (!log.length) {
        var hello = el("div", COMPACT ? "vc-msg vc-agent vc-initial" : "vc-msg vc-agent");
        hello.appendChild(el("p", "vc-bubble", GREETING));
        list.appendChild(hello);
        if (STARTERS.length) {
          var starterBox = el("div", "vc-starters");
          starterBox.setAttribute("role", "group");
          starterBox.setAttribute("aria-label", "Suggested messages");
          STARTERS.forEach(function (text) {
            var button = el("button", "vc-starter", text);
            button.type = "button";
            button.disabled = locked || sending;
            button.addEventListener("click", function () { sendStarter(text); });
            starterBox.appendChild(button);
          });
          list.appendChild(starterBox);
        }
      }
      log.forEach(function (m) {
        var row = el("div", "vc-msg " + (m.from === "agent" ? "vc-agent" : "vc-visitor") + (m.pending ? " vc-pending" : "") + (m.failed ? " vc-failed" : ""));
        var who = el("span", "vc-sr", m.from === "agent" ? cfg.agentName + ": " : "You: ");
        row.appendChild(who);
        row.appendChild(el("p", "vc-bubble", m.text));
        var note = m.failed ? "Not sent. " : m.pending ? "Sending\u2026 " : "";
        if (m.ts) row.appendChild(el("span", "vc-time", note + fmtTime(m.ts)));
        else if (note) row.appendChild(el("span", "vc-time", note));
        list.appendChild(row);
      });
      list.scrollTop = list.scrollHeight;
      updateBadge();
    }
    function updateBadge() {
      var unread = 0;
      if (!isOpen()) {
        log.forEach(function (m) { if (m.from === "agent" && m.seq > (meta.seen || 0)) unread++; });
      }
      badge.hidden = unread === 0;
      badge.textContent = unread ? String(unread) : "";
      launcher.setAttribute("aria-label", isOpen() ? "Close chat" : (unread ? "Open chat, " + unread + " new " + (unread === 1 ? "reply" : "replies") : "Open chat"));
    }
    function setStatus(t) { status.textContent = t || ""; }

    // ---- state -----------------------------------------------------------
    var open = false;
    function isOpen() { return open; }
    var timer = null;

    function showGreeting(show) {
      greet.hidden = !show || cfg.teaser === "false";
    }
    showGreeting(!meta.greetDismissed && !log.length);

    function markSeen() {
      var max = meta.seen || 0;
      log.forEach(function (m) { if (m.seq && m.seq > max) max = m.seq; });
      meta.seen = max;
      saveMeta();
    }

    function openPanel() {
      open = true;
      panel.hidden = false;
      root.setAttribute("data-open", "true");
      launcher.setAttribute("aria-expanded", "true");
      showGreeting(false);
      meta.greetDismissed = true;
      markSeen();
      render();
      schedulePoll(0);
      window.setTimeout(function () { input.focus(); }, 0);
    }
    function closePanel(returnFocus) {
      open = false;
      panel.hidden = true;
      root.setAttribute("data-open", "false");
      launcher.setAttribute("aria-expanded", "false");
      updateBadge();
      schedulePoll(POLL_CLOSED_MS);
      if (returnFocus !== false) launcher.focus();
    }

    launcher.addEventListener("click", function () { if (open) closePanel(); else openPanel(); });
    closeBtn.addEventListener("click", function () { closePanel(); });
    greetBtn.addEventListener("click", function () { openPanel(); });
    greetClose.addEventListener("click", function () {
      meta.greetDismissed = true;
      saveMeta();
      showGreeting(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && open) {
        e.preventDefault();
        closePanel();
      }
    });

    // ---- networking ------------------------------------------------------
    function lastSeq() {
      var max = 0;
      log.forEach(function (m) { if (m.seq && m.seq > max) max = m.seq; });
      return max;
    }
    function mergeServer(msgs) {
      var changed = false;
      msgs.forEach(function (m) {
        if (!m || typeof m.seq !== "number") return;
        for (var i = 0; i < log.length; i++) if (log[i].seq === m.seq) return;
        if (m.from === "visitor") {
          // Replace the matching optimistic entry, if any.
          for (var j = 0; j < log.length; j++) {
            if (log[j].from === "visitor" && !log[j].seq && log[j].text === m.text) {
              log[j].seq = m.seq; log[j].ts = m.ts; log[j].pending = false; changed = true;
              return;
            }
          }
        }
        log.push({ seq: m.seq, from: m.from === "agent" ? "agent" : "visitor", text: String(m.text), ts: m.ts });
        changed = true;
      });
      if (changed) {
        log.sort(function (a, b) {
          if (a.seq && b.seq) return a.seq - b.seq;
          return 0;
        });
        saveLog();
        if (open) markSeen();
        render();
      }
    }
    var locked = false;
    var sending = false;
    var lockVersion = 0;
    function setLocked(value) {
      var next = !!value;
      if (next !== locked) lockVersion++;
      locked = next;
      lockNotice.hidden = !locked;
      input.disabled = locked;
      sendBtn.disabled = locked || sending;
      if (STARTERS.length) {
        var starterButtons = list.querySelectorAll(".vc-starter");
        for (var i = 0; i < starterButtons.length; i++) starterButtons[i].disabled = locked || sending;
      }
      if (locked) setStatus("");
    }

    var polling = false;
    var pollAgain = false;
    function poll() {
      if (polling || document.hidden) return;
      if (!log.length && !open) return;
      polling = true;
      pollAgain = false;
      var startedVersion = lockVersion;
      var startedDuringSend = sending;
      fetch(API + "/chat/poll?visitor_id=" + encodeURIComponent(visitorId) + "&after=" + lastSeq() + "&include_locked=1", {
        method: "GET", credentials: "omit", cache: "no-store"
      }).then(function (r) {
        if (!r.ok) throw new Error("poll " + r.status);
        return r.json();
      }).then(function (data) {
        var msgs = Array.isArray(data) ? data : (data && data.messages);
        if (Array.isArray(msgs)) mergeServer(msgs);
        if (data && !Array.isArray(data) && typeof data.locked === "boolean") {
          // A poll overlapping a send may have read the state before that send finished.
          if (sending || startedDuringSend || startedVersion !== lockVersion) {
            pollAgain = true;
          } else {
            setLocked(data.locked);
          }
        }
      }).catch(function () {}).then(function () {
        polling = false;
        schedulePoll(pollAgain && !sending ? 0 : undefined);
      });
    }
    function schedulePoll(delay) {
      if (timer) window.clearTimeout(timer);
      timer = null;
      if (document.hidden) return;
      if (!open && !log.length) return;
      var d = delay != null ? delay : (open ? POLL_OPEN_MS : POLL_CLOSED_MS);
      timer = window.setTimeout(poll, d);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (timer) window.clearTimeout(timer);
        timer = null;
      } else {
        schedulePoll(0);
      }
    });
    window.addEventListener("storage", function (e) {
      if (e.key === KEY_LOG) { log = loadLog(); render(); }
    });

    function post(payload) {
      return fetch(API + "/chat/send", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (b) { return { status: r.status, body: b }; });
      });
    }

    function errorText(status) {
      if (status === 429) return "You are sending messages quickly. Please wait a moment and try again.";
      if (status === 503) return cfg.contactEmail ? "Chat is unavailable right now. Please email " + cfg.contactEmail + "." : "Chat is unavailable right now. Please try again later.";
      return cfg.contactEmail ? "Your message could not be sent. Please try again, or email " + cfg.contactEmail + "." : "Your message could not be sent. Please try again.";
    }

    var publicCompletion = null;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (locked) return;
      var text = input.value.trim();
      if (!text) { input.focus(); return; }
      var entry = { from: "visitor", text: text, ts: Math.floor(Date.now() / 1000), pending: true };
      log.push(entry);
      saveLog();
      render();
      input.value = "";
      input.style.height = "";
      setStatus("");
      sending = true;
      lockVersion++;
      sendBtn.disabled = true;
      var payload = { visitor_id: visitorId, text: text, page: window.location.pathname };
      var completePublic = publicCompletion;
      publicCompletion = null;
      var delivery = post(payload).then(function (res) {
        sending = false;
        lockVersion++;
        if (res.status === 200 && res.body && res.body.ok) {
          entry.pending = false;
          if (Array.isArray(res.body.messages)) mergeServer(res.body.messages);
          if (typeof res.body.locked === "boolean") setLocked(res.body.locked);
          saveLog();
          render();
          schedulePoll(pollAgain ? 0 : POLL_OPEN_MS);
        } else if (res.status === 429 && res.body && res.body.error === "awaiting_reply") {
          // Keep the unsent text so the visitor can send it after a reply.
          var idx = log.indexOf(entry);
          if (idx !== -1) log.splice(idx, 1);
          if (!input.value) input.value = text;
          saveLog();
          render();
          setLocked(true);
          schedulePoll(POLL_OPEN_MS);
        } else {
          entry.pending = false;
          entry.failed = true;
          saveLog();
          render();
          setStatus(errorText(res.status));
        }
        input.disabled = locked;
        sendBtn.disabled = locked;
        if (!locked) input.focus();
      }).catch(function () {
        sending = false;
        lockVersion++;
        sendBtn.disabled = locked;
        entry.pending = false;
        entry.failed = true;
        saveLog();
        render();
        setStatus(errorText(0));
      });
      if (completePublic) {
        delivery.then(function () {
          completePublic(!entry.pending && !entry.failed && log.indexOf(entry) !== -1);
        });
      }
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (locked) return;
        if (form.requestSubmit) form.requestSubmit(); else sendBtn.click();
      }
    });
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 140) + "px";
    });

    if (script && script.getAttribute("data-public-api") === "true") {
      window.VerdranChat = {
        open: function () {
          if (!open) openPanel();
        },
        send: function (value) {
          if (!open) openPanel();
          var text = typeof value === "string" ? value.trim() : "";
          if (!text || text.length > input.maxLength) return Promise.resolve(false);
          if (locked || sending) return Promise.resolve(false);
          return new Promise(function (resolve) {
            var draft = input.value;
            var draftHeight = input.style.height;
            input.value = text;
            publicCompletion = resolve;
            form.dispatchEvent(new Event("submit", { cancelable: true }));
            if (draft && !input.value) {
              input.value = draft;
              input.style.height = draftHeight;
            }
            if (publicCompletion) {
              var unresolved = publicCompletion;
              publicCompletion = null;
              unresolved(false);
            }
          });
        }
      };
    }

    render();
    schedulePoll(log.length ? 1000 : null);
    if (!log.length && !open) { if (timer) window.clearTimeout(timer); timer = null; }
  }

  if (window.__verdranSharedChatLoaded) return;
  window.__verdranSharedChatLoaded = true;
  var configUrl = script && script.getAttribute("data-config");
  if (configUrl) {
    var resolved = safeUrl(configUrl, true);
    if (!resolved) { initWidget({}); return; }
    fetch(resolved, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error("chat config " + r.status);
      return r.json();
    }).then(function (data) {
      initWidget(data && typeof data === "object" && !Array.isArray(data) ? data : {});
    }).catch(function () { initWidget({}); });
  } else {
    initWidget({});
  }
})();
