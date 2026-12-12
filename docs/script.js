document.addEventListener("DOMContentLoaded", () => {
  // ۱. تب‌ها
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-tab");
      const targetPanel = document.getElementById(targetId);
      if (!targetPanel) return;

      tabButtons.forEach((b) => b.classList.remove("active"));
      tabPanels.forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      targetPanel.classList.add("active");
    });
  });

  // ۲. افکت صدا
  let audioCtx = null;
  let userHasInteracted = false;

  function ensureAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return null;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    return audioCtx;
  }

  function markUserInteraction() {
    userHasInteracted = true;
    ensureAudioContext();
  }

  window.addEventListener("pointerdown", markUserInteraction, {
    passive: true,
  });

  window.addEventListener("keydown", markUserInteraction, {
    passive: true,
  });

  function createNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    return buffer;
  }

  function playClapBurst(ctx, startTime, intensity = 0.25) {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.09);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1350 + Math.random() * 550, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(intensity, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.085);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(startTime);
    noise.stop(startTime + 0.09);
  }

  function playCheerAndApplause(ctx, now) {
    let cursor = now;
    const totalClaps = 26;

    for (let i = 0; i < totalClaps; i++) {
      const jitter = (Math.random() - 0.5) * 0.035;
      const step = 0.065 + Math.random() * 0.045;
      const amp = 0.16 + Math.random() * 0.14;

      playClapBurst(ctx, Math.max(now, cursor + jitter), amp);
      cursor += step;
    }

    const cheerNoise = ctx.createBufferSource();
    cheerNoise.buffer = createNoiseBuffer(ctx, 1.8);

    const cheerFilter = ctx.createBiquadFilter();
    cheerFilter.type = "bandpass";
    cheerFilter.frequency.setValueAtTime(520, now);
    cheerFilter.frequency.linearRampToValueAtTime(780, now + 0.6);
    cheerFilter.frequency.linearRampToValueAtTime(480, now + 1.8);
    cheerFilter.Q.setValueAtTime(0.8, now);

    const cheerGain = ctx.createGain();
    cheerGain.gain.setValueAtTime(0.001, now);
    cheerGain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    cheerGain.gain.setValueAtTime(0.09, now + 1.1);
    cheerGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    cheerNoise.connect(cheerFilter);
    cheerFilter.connect(cheerGain);
    cheerGain.connect(ctx.destination);

    cheerNoise.start(now);
    cheerNoise.stop(now + 1.82);

    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = now + idx * 0.12;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.09, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(startAt + 0.36);
    });
  }

  function playSound(type = "pop", forceAfterGesture = false) {
    if (!userHasInteracted && !forceAfterGesture) return;

    const ctxNow = ensureAudioContext();
    if (!ctxNow || ctxNow.state === "suspended") return;

    const now = ctxNow.currentTime;

    if (type === "pop") {
      const osc = ctxNow.createOscillator();
      const gain = ctxNow.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctxNow.destination);

      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "spin") {
      const osc = ctxNow.createOscillator();
      const gain = ctxNow.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(420, now + 0.25);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctxNow.destination);

      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "celebrate") {
      playCheerAndApplause(ctxNow, now);
    }
  }

  // ۳. افکت برف و جشن
  const bgCanvas = document.getElementById("bg-canvas");
  const ctx = bgCanvas ? bgCanvas.getContext("2d") : null;

  let snowflakes = [];
  let celebrationParticles = [];
  let celebrationTriggered = false;

  function resizeCanvas() {
    if (!bgCanvas) return;

    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
  }

  function createSnowflakes(count = 55) {
    if (!bgCanvas) return;

    snowflakes = Array.from({ length: count }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      r: 1.5 + Math.random() * 3,
      speedY: 0.7 + Math.random() * 1.4,
      driftX: -0.5 + Math.random() * 1,
      alpha: 0.35 + Math.random() * 0.55,
    }));
  }

  function triggerYaldaCelebration() {
    if (!bgCanvas || celebrationTriggered) return;

    celebrationTriggered = true;
    playSound("celebrate");

    const colors = ["#ff4d5a", "#f4a261", "#ffd166", "#ffffff", "#e63946"];

    const centerX = bgCanvas.width / 2;
    const centerY = bgCanvas.height / 2.4;

    celebrationParticles = Array.from({ length: 110 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6.5;

      return {
        x: centerX + (-80 + Math.random() * 160),
        y: centerY + (-40 + Math.random() * 80),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.008 + Math.random() * 0.01,
        rotation: Math.random() * Math.PI * 2,
        vRot: -0.12 + Math.random() * 0.24,
      };
    });
  }

  function renderBackground() {
    if (!bgCanvas || !ctx) return;

    ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);

    for (const flake of snowflakes) {
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`;
      ctx.fill();

      flake.y += flake.speedY;
      flake.x += flake.driftX;

      if (flake.y > bgCanvas.height) {
        flake.y = -flake.r;
        flake.x = Math.random() * bgCanvas.width;
      }

      if (flake.x > bgCanvas.width) flake.x = 0;
      if (flake.x < 0) flake.x = bgCanvas.width;
    }

    if (celebrationParticles.length > 0) {
      const nextParticles = [];

      for (const p of celebrationParticles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha > 0 && p.y < bgCanvas.height + 30) {
          nextParticles.push(p);
        }
      }

      celebrationParticles = nextParticles;
    }

    requestAnimationFrame(renderBackground);
  }

  resizeCanvas();
  createSnowflakes();
  renderBackground();

  window.addEventListener("resize", () => {
    resizeCanvas();
    createSnowflakes();
  });

  // ۴. شمارش معکوس شب یلدا
  const yaldaTarget = new Date("2026-12-21T16:30:00Z");

  function updateCountdown() {
    const diff = yaldaTarget.getTime() - Date.now();

    const daysEl = document.getElementById("days");
    const hoursEl = document.getElementById("hours");
    const minutesEl = document.getElementById("minutes");
    const secondsEl = document.getElementById("seconds");
    const msgEl = document.getElementById("yalda-message");

    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    if (diff <= 0) {
      daysEl.textContent =
        hoursEl.textContent =
        minutesEl.textContent =
        secondsEl.textContent =
          "00";

      if (msgEl) {
        msgEl.textContent = "شب یلدا از راه رسید! یلدایتان مبارک";
      }

      triggerYaldaCelebration();
      return;
    }

    const totalSec = Math.floor(diff / 1000);

    daysEl.textContent = String(Math.floor(totalSec / 86400)).padStart(2, "0");

    hoursEl.textContent = String(
      Math.floor((totalSec % 86400) / 3600)
    ).padStart(2, "0");

    minutesEl.textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(
      2,
      "0"
    );

    secondsEl.textContent = String(totalSec % 60).padStart(2, "0");
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ۵. فال حافظ
  const drawFalBtn = document.getElementById("draw-fal-btn");
  const falTitleEl = document.getElementById("fal-title");
  const falPoemEl = document.getElementById("fal-poem");
  const falMeaningEl = document.getElementById("fal-meaning");

  async function fetchFalFromGanjoor() {
    if (!falTitleEl || !falPoemEl || !falMeaningEl || !drawFalBtn) {
      return;
    }

    drawFalBtn.disabled = true;

    falTitleEl.textContent = "";
    falPoemEl.textContent = "";
    falMeaningEl.textContent = "در حال دریافت فال...";

    try {
      const response = await fetch("https://yalda.onrender.com/interpret");

      if (!response.ok) {
        throw new Error("دریافت فال ناموفق بود");
      }

      const falData = await response.json();

      falTitleEl.textContent = falData.title || "";
      falPoemEl.textContent = falData.poem || "";
      falMeaningEl.textContent = falData.taabir || "";
    } catch (error) {
      console.log("خطا در دریافت فال:", error);
      falMeaningEl.textContent = "دریافت فال با مشکل مواجه شد.";
    } finally {
      drawFalBtn.disabled = false;
    }
  }

  if (drawFalBtn) {
    drawFalBtn.addEventListener("click", fetchFalFromGanjoor);
  }

  // ۶. بازی شکار انار و هندوانه
  const gameArea = document.getElementById("game-area");
  const scoreEl = document.getElementById("score");
  const bestScoreEl = document.getElementById("best-score");
  const gameTimeEl = document.getElementById("game-time");
  const startGameBtn = document.getElementById("start-game-btn");

  function createPomegranateBadge() {
    const wrap = document.createElement("span");

    wrap.style.display = "inline-flex";
    wrap.style.alignItems = "center";
    wrap.style.justifyContent = "center";
    wrap.style.width = "38px";
    wrap.style.height = "38px";
    wrap.style.borderRadius = "50%";
    wrap.style.background =
      "radial-gradient(circle at 35% 30%, #ff4d5a, #9b0c15)";
    wrap.style.border = "2px solid #f4a261";
    wrap.style.boxShadow = "0 2px 8px rgba(0,0,0,0.45)";
    wrap.style.fontSize = "1rem";
    wrap.style.color = "#ffe8d6";
    wrap.textContent = "❖";

    return wrap;
  }

  function spawnBurstEffect(centerX, centerY, isWatermelon) {
    if (!gameArea) return;

    const palette = isWatermelon
      ? ["#2a9d8f", "#ff4d5a", "#e9c46a", "#ffffff"]
      : ["#ff4d5a", "#f4a261", "#ffd166", "#ffffff"];

    for (let i = 0; i < 8; i++) {
      const spark = document.createElement("span");
      spark.className = "burst-spark";

      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;

      const dist = 20 + Math.random() * 18;

      spark.style.left = `${centerX}px`;
      spark.style.top = `${centerY}px`;
      spark.style.backgroundColor = palette[i % palette.length];

      spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);

      gameArea.appendChild(spark);

      setTimeout(() => spark.remove(), 350);
    }
  }

  if (gameArea && scoreEl && gameTimeEl && startGameBtn) {
    let score = 0;
    let bestScore = Number(localStorage.getItem("yaldaBestScore") || 0);

    if (bestScoreEl) {
      bestScoreEl.textContent = String(bestScore);
    }

    let timeLeft = 20;
    let isPlaying = false;
    let items = [];
    let spawnTimer = null;
    let clockTimer = null;
    let rafId = null;

    function setStartButtonHidden(hidden) {
      startGameBtn.hidden = hidden;
      startGameBtn.style.display = hidden ? "none" : "";
    }

    function stopGame() {
      isPlaying = false;

      clearInterval(spawnTimer);
      clearInterval(clockTimer);

      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      items.forEach((item) => item.el.remove());
      items = [];

      setStartButtonHidden(false);
    }

    function spawnFruit() {
      if (!isPlaying) return;

      const width = gameArea.clientWidth;
      if (width <= 0) return;

      // ۱۸ درصد احتمال ظاهر شدن آیتم منفی
      const isBad = Math.random() < 0.18;

      if (isBad) {
        const warning = document.getElementById("game-warning");

        if (warning) {
          warning.textContent = "⚠️ مراقب لیمو باش! امتیاز کم می‌کنه.";
          warning.classList.add("show");

          setTimeout(() => {
            warning.classList.remove("show");
          }, 2000);
        }
      }

      // انتخاب انار یا هندوانه
      const isWatermelon = Math.random() > 0.5;

      const el = document.createElement("button");
      el.type = "button";
      el.style.position = "absolute";
      el.style.top = "-46px";

      const leftPx = Math.random() * Math.max(0, width - 48);

      el.style.left = `${leftPx}px`;
      el.style.background = "none";
      el.style.border = "none";
      el.style.cursor = "pointer";
      el.style.padding = "0";
      el.style.lineHeight = "1";

      if (isBad) {
        el.style.fontSize = "2.15rem";
        el.textContent = "🍋";
      } else if (isWatermelon) {
        el.style.fontSize = "2.15rem";
        el.textContent = "🍉";
      } else {
        el.appendChild(createPomegranateBadge());
      }

      // با هر ۵ امتیاز، سرعت بیشتر می‌شود
      const difficultyLevel = Math.floor(score / 5);

      const item = {
        el,
        x: leftPx + 19,
        y: -46,
        speed: 2.3 + Math.random() * 2.4,
        points: isBad ? -5 : isWatermelon ? 15 : 10,
        caught: false,
      };

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();

        if (!isPlaying || item.caught) return;

        item.caught = true;

        playSound("pop");

        // امتیاز از صفر پایین‌تر نمی‌رود
        score = Math.max(0, score + item.points);

        scoreEl.textContent = String(score);

        if (score > bestScore) {
          bestScore = score;

          if (bestScoreEl) {
            bestScoreEl.textContent = String(bestScore);
          }

          localStorage.setItem("yaldaBestScore", String(bestScore));
        }

        items = items.filter((i) => i !== item);

        spawnBurstEffect(item.x, item.y + 19, isWatermelon && !isBad);

        el.classList.add("fruit-burst");

        setTimeout(() => el.remove(), 290);
      });

      gameArea.appendChild(el);
      items.push(item);
    }

    function loopFruits() {
      if (!isPlaying) return;

      const height = gameArea.clientHeight;
      const nextItems = [];

      for (const item of items) {
        if (item.caught) continue;

        item.y += item.speed;
        item.el.style.top = `${item.y}px`;

        if (item.y < height) {
          nextItems.push(item);
        } else {
          item.el.remove();
        }
      }

      items = nextItems;
      rafId = requestAnimationFrame(loopFruits);
    }

    startGameBtn.addEventListener("click", () => {
      stopGame();

      isPlaying = true;
      score = 0;
      timeLeft = 20;

      scoreEl.textContent = "0";
      gameTimeEl.textContent = "20";

      gameArea.innerHTML = "";
      setStartButtonHidden(true);

      spawnFruit();

      spawnTimer = setInterval(spawnFruit, 400);
      rafId = requestAnimationFrame(loopFruits);

      clockTimer = setInterval(() => {
        timeLeft -= 1;

        gameTimeEl.textContent = String(Math.max(0, timeLeft));

        if (timeLeft <= 0) {
          const finalScore = score;

          stopGame();

          gameArea.innerHTML = `
            <div style="
              height:100%;
              display:flex;
              flex-direction:column;
              align-items:center;
              justify-content:center;
              gap:0.75rem;
            ">
              <h3 style="color:#f4a261;font-size:1.4rem;">
                بازی تموم شد! 🍉
              </h3>

              <p style="font-size:1.15rem;">
                امتیاز شما:
                <strong>${finalScore}</strong>
              </p>

              <p style="color:#b7e4c7;font-size:0.95rem;">
                برای بازی دوباره، دکمه شروع بازی رو بزنید.
              </p>
            </div>
          `;
        }
      }, 1000);
    });
  }

  // ۷. گردونه شانس
  const prizes = [
    // قرمز: چالش
    [
      "یه سؤال بپرس که جوابش همه رو غافلگیر کنه!",
      "یه معما بپرس",
      "اگه می‌تونستی به خودت در ۵ سال پیش یه چیزی بگی، چی می‌گفتی؟",
      "سه تا چیز بگو که بدون فکر انتخابشون می‌کنی.",
      "یه حقیقت جالب درباره خودت بگو که کمتر کسی می‌دونه.",
    ],

    // سبز: حال‌وهوای یلدا
    [
      "اگه قرار بود یلدا رو فقط با سه چیز جشن بگیری، چی انتخاب می‌کردی؟",
      "یه بیت شعر بخون که به حال‌وهوای امشب بخوره.",
      "یه رسم قدیمی یلدا رو تعریف کن.",
      "یه فال حافظ برای جمع بگیر!",
      "از یکی بخواه یه سؤال ازت بپرسه؛ جوابش رو صادقانه بده!",
    ],

    // بنفش: خاطره‌بازی
    [
      "کدوم خاطره رو حاضری بارها و بارها تکرار کنی؟",
      "از یه روز بگو که برخلاف انتظارت خیلی خوب تموم شد.",
      "اولین خاطره‌ای که با شنیدن اسم یلدا یادت میاد چیه؟",
      "خنده‌دارترین سوتی‌ای که دادی چی بوده؟",
      "اگه می‌تونستی به یکی از روزهای گذشته برگردی، کدوم روز بود؟",
    ],

    // نارنجی: بمب خنده
    [
      "یه جمله معمولی رو طوری بگو انگار خبر خیلی مهمی داری!",
      "یه خاطره تعریف کن که آخرش همه رو غافلگیر کنه!",
      "اگه قرار بود مجری یه برنامه تلویزیونی باشی، چطور جمع رو معرفی می‌کردی؟",
      "اگه یلدا یه رنگ دیگه داشت، چه رنگی براش انتخاب می‌کردی؟",
      "اگه قرار بود برای یلدا یه اسم جدید بذاری، چی انتخاب می‌کردی؟",
    ],
  ];

  let usedPrizes = prizes.map(() => []);
  let currentRotation = 0;
  let isSpinning = false;

  const spinBtn = document.getElementById("spin-btn");
  const wheelResult = document.getElementById("wheel-result");
  const wheelResultText = document.getElementById("wheel-result-text");
  const closeWheelResult = document.getElementById("close-wheel-result");

  // بستن پنجره نتیجه
  if (closeWheelResult && wheelResult) {
    closeWheelResult.addEventListener("click", () => {
      wheelResult.classList.remove("show");
    });
  }

  // چرخاندن گردونه
  if (spinBtn && wheelResult && wheelResultText) {
    spinBtn.addEventListener("click", () => {
      if (isSpinning) return;

      isSpinning = true;
      spinBtn.disabled = true;

      wheelResult.classList.remove("show");

      playSound("spin");

      const extraDeg = Math.floor(Math.random() * 360);
      currentRotation += 720 + extraDeg;

      const disc = document.getElementById("wheel-disc");

      if (disc) {
        disc.style.transform = `rotate(${currentRotation}deg)`;
      }

      const normalizedDeg = (360 - (currentRotation % 360) + 360) % 360;

      const segmentAngle = 360 / prizes.length;
      const idx = Math.floor(normalizedDeg / segmentAngle) % prizes.length;

      let availablePrizes = prizes[idx].filter(
        (prize) => !usedPrizes[idx].includes(prize)
      );

      if (availablePrizes.length === 0) {
        usedPrizes[idx] = [];
        availablePrizes = [...prizes[idx]];
      }

      const selectedPrize =
        availablePrizes[Math.floor(Math.random() * availablePrizes.length)];

      usedPrizes[idx].push(selectedPrize);

      setTimeout(() => {
        wheelResultText.textContent = selectedPrize;
        wheelResult.classList.add("show");

        isSpinning = false;
        spinBtn.disabled = false;
      }, 3200);
    });
  }

  // ۸. کارت تبریک
  const updateCardBtn = document.getElementById("update-card-btn");
  const copyCardBtn = document.getElementById("copy-card-btn");
  const msgSelect = document.getElementById("card-message-select");

  function applyCardUpdates() {
    const toVal =
      document.getElementById("recipient-name")?.value.trim() || "دوست عزیز";

    const fromVal =
      document.getElementById("sender-name")?.value.trim() || "همراه شما";

    const bodyVal = msgSelect?.value || "";

    const outTo = document.getElementById("out-to");
    const outBody = document.getElementById("out-body");
    const outFrom = document.getElementById("out-from");

    if (outTo) outTo.textContent = toVal;
    if (outBody) outBody.textContent = bodyVal;
    if (outFrom) outFrom.textContent = fromVal;
  }

  if (updateCardBtn) {
    updateCardBtn.addEventListener("click", applyCardUpdates);
  }

  if (msgSelect) {
    msgSelect.addEventListener("change", applyCardUpdates);
  }

  if (copyCardBtn) {
    copyCardBtn.addEventListener("click", async () => {
      const toText = document.getElementById("out-to")?.textContent || "";

      const bodyText = document.getElementById("out-body")?.textContent || "";

      const fromText = document.getElementById("out-from")?.textContent || "";

      const statusEl = document.getElementById("copy-status");

      const fullText = `${toText}\n${bodyText}\n${fromText}`;

      try {
        await navigator.clipboard.writeText(fullText);

        if (statusEl) {
          statusEl.textContent = "متن کارت کپی شد 🍉";
        }
      } catch (_) {
        // خطای کپی
      }
    });
  }
});
