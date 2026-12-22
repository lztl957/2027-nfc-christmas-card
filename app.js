(() => {
  "use strict";

  const config = window.CARD_CONFIG || {};
  const params = new URLSearchParams(window.location.search);
  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const defaults = {
    year: String(config.year || "2027"),
    chineseTitle: String(config.chineseTitle || "双旦共庆 · 温暖相伴"),
    recipient: String(config.recipient || "亲爱的朋友"),
    sender: String(config.sender || "来自一份小小的祝福"),
    message: String(config.message || "愿你在新的一年里，心有暖阳，所行皆坦途。愿每一个平凡的日子，都有值得期待的小惊喜。")
  };

  const state = {
    recipient: params.has("to") ? params.get("to") : defaults.recipient,
    sender: params.has("from") ? params.get("from") : defaults.sender,
    message: params.has("message") ? params.get("message") : defaults.message
  };

  const byId = (id) => document.getElementById(id);
  const tree = byId("christmasTree");
  const panel = byId("personalizePanel");
  const toggleButton = byId("personalizeToggle");
  const formStatus = byId("formStatus");
  const messageInput = byId("messageInput");
  const recipientInput = byId("recipientInput");
  const senderInput = byId("senderInput");

  function cleanText(value, maxLength) {
    return String(value || "").trim().slice(0, maxLength);
  }

  function renderGreeting() {
    byId("yearText").textContent = defaults.year;
    byId("chineseTitle").textContent = defaults.chineseTitle;
    byId("recipientLine").textContent = state.recipient
      ? `致：${state.recipient}`
      : "致：你";
    byId("messageText").textContent = state.message || defaults.message;
    byId("senderLine").textContent = state.sender || "来自一份小小的祝福";
    document.title = `${defaults.year} · Merry Christmas & Happy New Year`;
  }

  function setFormValues() {
    recipientInput.value = state.recipient === defaults.recipient ? "" : state.recipient;
    messageInput.value = state.message === defaults.message ? "" : state.message;
    senderInput.value = state.sender === defaults.sender ? "" : state.sender;
    updateCharacterCount();
  }

  function updateCharacterCount() {
    byId("charCount").textContent = String(messageInput.value.length);
  }

  function replayLights() {
    if (!tree) return;
    tree.classList.remove("is-lit");
    // 强制重排，让动画可以重新播放。
    void tree.getBoundingClientRect();
    tree.classList.add("is-lit");
  }

  function buildPersonalizedUrl() {
    const url = new URL(window.location.href);
    const values = {
      to: state.recipient === defaults.recipient ? "" : state.recipient,
      from: state.sender === defaults.sender ? "" : state.sender,
      message: state.message === defaults.message ? "" : state.message
    };

    Object.entries(values).forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    });
    return url.toString();
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const temporary = document.createElement("textarea");
    temporary.value = text;
    temporary.setAttribute("readonly", "");
    temporary.style.position = "fixed";
    temporary.style.opacity = "0";
    document.body.appendChild(temporary);
    temporary.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    }
    temporary.remove();

    if (!copied) {
      window.prompt("请复制下面的专属祝福链接：", text);
    }
    return copied;
  }

  async function shareGreeting() {
    const url = buildPersonalizedUrl();
    const shareData = {
      title: `${defaults.year} 双旦祝福`,
      text: state.message || defaults.message,
      url
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        formStatus.textContent = "祝福已交给分享菜单，选择你想发送的对象即可。";
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }

    try {
      const copied = await copyText(url);
      formStatus.textContent = copied
        ? "专属链接已复制，可以粘贴发送给朋友。"
        : "如果没有自动复制，请在弹出的窗口中手动复制链接。";
    } catch (_) {
      window.prompt("请复制下面的专属祝福链接：", url);
    }
  }

  function openPanel() {
    panel.hidden = false;
    toggleButton.setAttribute("aria-expanded", "true");
    setFormValues();
    panel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }

  function closePanel() {
    panel.hidden = true;
    toggleButton.setAttribute("aria-expanded", "false");
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    state.recipient = cleanText(recipientInput.value, 30) || defaults.recipient;
    state.message = cleanText(messageInput.value, 160) || defaults.message;
    state.sender = cleanText(senderInput.value, 30) || defaults.sender;

    renderGreeting();

    const updatedUrl = buildPersonalizedUrl();
    window.history.replaceState({}, "", updatedUrl);

    formStatus.textContent = "专属祝福已生成。点击“分享这份祝福”即可发送链接；也可以复制当前网址。";
  }

  function initSnow() {
    if (reducedMotion) return null;

    const canvas = byId("snowCanvas");
    if (!canvas) return null;
    const context = canvas.getContext("2d");
    if (!context) return null;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let baseFlakes = [];
    let burstFlakes = [];
    let animationFrame = 0;
    let gustUntil = 0;
    let burstTimer = 0;

    function makeBaseFlake() {
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: .7 + Math.random() * 2,
        speed: .35 + Math.random() * .9,
        drift: -.28 + Math.random() * .56,
        alpha: .22 + Math.random() * .56,
        phase: Math.random() * Math.PI * 2
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const count = Math.min(95, Math.max(28, Math.floor(width / 5)));
      baseFlakes = Array.from({ length: count }, makeBaseFlake);
      burstFlakes = [];
    }

    // 摇一摇（或点击按钮）时触发：从顶部洒下一大团更密更快的雪，并让底雪短暂加速。
    function spawnBurst() {
      const count = Math.min(150, Math.max(80, Math.floor(width / 2.8)));
      for (let i = 0; i < count; i += 1) {
        burstFlakes.push({
          x: Math.random() * width,
          y: -12 - Math.random() * height * .38,
          radius: 1.1 + Math.random() * 2.6,
          speed: 2.3 + Math.random() * 3.6,
          drift: -.9 + Math.random() * 1.8,
          alpha: .45 + Math.random() * .5,
          phase: Math.random() * Math.PI * 2
        });
      }
      gustUntil = performance.now() + 1900;
      canvas.classList.add("is-bursting");
      window.clearTimeout(burstTimer);
      burstTimer = window.setTimeout(() => canvas.classList.remove("is-bursting"), 2300);
    }

    function draw() {
      const gusting = performance.now() < gustUntil;
      context.clearRect(0, 0, width, height);

      for (const flake of baseFlakes) {
        context.beginPath();
        context.fillStyle = `rgba(255, 246, 220, ${flake.alpha})`;
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();

        flake.y += flake.speed * (gusting ? 1.9 : 1);
        flake.x += flake.drift + (gusting ? .35 : 0) + Math.sin(flake.y * .008 + flake.phase) * .12;

        if (flake.y > height + 6) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
      }

      for (let i = burstFlakes.length - 1; i >= 0; i -= 1) {
        const flake = burstFlakes[i];
        context.beginPath();
        context.fillStyle = `rgba(255, 248, 228, ${flake.alpha})`;
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();

        flake.y += flake.speed;
        flake.x += flake.drift + Math.sin(flake.y * .012 + flake.phase) * 1.1;
        flake.alpha *= .997;

        if (flake.y > height + 14 || flake.alpha < .05) burstFlakes.splice(i, 1);
      }

      animationFrame = window.requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener("resize", () => {
      window.cancelAnimationFrame(animationFrame);
      resize();
      draw();
    }, { passive: true });

    return { spawnBurst };
  }

  // 摇晃手机触发雪花特效；没有运动传感器或未授权时，仍可点击按钮手动触发。
  function initSnowShake(snow) {
    const button = byId("snowButton");
    const buttonText = byId("snowButtonText");
    const toast = byId("snowToast");
    if (!button || !snow) {
      if (button) button.hidden = true;
      return;
    }

    const motionSupported = typeof window.DeviceMotionEvent !== "undefined";
    const needsPermission = motionSupported &&
      typeof window.DeviceMotionEvent.requestPermission === "function";

    if (buttonText) {
      buttonText.textContent = motionSupported ? "摇一摇手机 · 下雪" : "点我 · 下一场雪";
    }

    let toastTimer = 0;
    let motionBound = false;
    let lastTriggerAt = 0;
    let shakeHits = [];

    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add("is-visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1900);
    }

    function triggerSnow(message) {
      snow.spawnBurst();
      showToast(message);
    }

    function handleMotion(event) {
      const gravity = event.accelerationIncludingGravity;
      if (!gravity) return;
      const x = Number(gravity.x) || 0;
      const y = Number(gravity.y) || 0;
      const z = Number(gravity.z) || 0;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      if (magnitude === 0) return;

      const now = performance.now();
      if (Math.abs(magnitude - 9.81) > 5.5) {
        shakeHits.push(now);
        shakeHits = shakeHits.filter((time) => now - time < 400);
        if (shakeHits.length >= 3 && now - lastTriggerAt > 1600) {
          lastTriggerAt = now;
          shakeHits = [];
          triggerSnow("❄ 摇一摇，下雪啦");
        }
      }
    }

    function bindMotion() {
      if (motionBound) return;
      motionBound = true;
      window.addEventListener("devicemotion", handleMotion, { passive: true });
    }

    if (motionSupported && !needsPermission) bindMotion();

    button.addEventListener("click", async () => {
      if (needsPermission && !motionBound) {
        try {
          const result = await window.DeviceMotionEvent.requestPermission();
          if (result === "granted") bindMotion();
        } catch (_) {
          // 用户拒绝或浏览器不支持时忽略，仍然提供点击下雪。
        }
      }
      triggerSnow("❄ 下雪啦");
    });
  }

  function init() {
    renderGreeting();
    replayLights();
    const snow = initSnow();
    initSnowShake(snow);

    byId("replayButton").addEventListener("click", replayLights);
    toggleButton.addEventListener("click", () => {
      if (panel.hidden) openPanel();
      else closePanel();
    });
    byId("closePersonalize").addEventListener("click", closePanel);
    byId("shareButton").addEventListener("click", shareGreeting);
    panel.addEventListener("submit", handleFormSubmit);
    messageInput.addEventListener("input", updateCharacterCount);

    // 当链接中含有专属内容时，打开页面即可直接显示该内容。
    if (params.has("to") || params.has("from") || params.has("message")) {
      formStatus.textContent = "这是一份专属祝福链接。你也可以编辑内容，再生成自己的链接。";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
