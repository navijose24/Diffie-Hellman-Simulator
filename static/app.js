/**
 * Frontend controller for Secure Channel: The Game & Diffie-Hellman Simulator.
 */
(() => {
  const STORAGE_KEY = "dh_game_progress_v1";
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const els = {
    tabMission: document.getElementById("tabMission"),
    tabAttacker: document.getElementById("tabAttacker"),
    tabSandbox: document.getElementById("tabSandbox"),
    missionTabBadge: document.getElementById("missionTabBadge"),
    quickLevelStrip: document.getElementById("quickLevelStrip"),

    totalStarsBadge: document.getElementById("totalStarsBadge"),
    headerStarsRow: document.getElementById("headerStarsRow"),
    headerObjective: document.getElementById("headerObjective"),
    progressLevelsText: document.getElementById("progressLevelsText"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    soundIcon: document.getElementById("soundIcon"),
    soundText: document.getElementById("soundText"),

    arenaGrid: document.getElementById("arenaGrid"),
    inspectorSection: document.getElementById("inspectorSection"),
    levelSelectPanel: document.getElementById("levelSelectPanel"),
    missionGrid: document.getElementById("missionGrid"),
    backToMissionBtn: document.getElementById("backToMissionBtn"),
    resetProgressBtn: document.getElementById("resetProgressBtn"),

    attackerPanel: document.getElementById("attackerPanel"),
    attackerHeading: document.getElementById("attackerHeading"),
    attackerTabs: document.getElementById("attackerTabs"),
    attackerBody: document.getElementById("attackerBody"),

    missionHud: document.getElementById("missionHud"),
    hudLevelBadge: document.getElementById("hudLevelBadge"),
    hudTitle: document.getElementById("hudTitle"),
    hudHazardBadge: document.getElementById("hudHazardBadge"),
    hudObjective: document.getElementById("hudObjective"),
    hudPdr: document.getElementById("hudPdr"),
    hudLatency: document.getElementById("hudLatency"),
    hudRetries: document.getElementById("hudRetries"),
    hudStars: document.getElementById("hudStars"),
    hudHintBtn: document.getElementById("hudHintBtn"),
    hudLevelsBtn: document.getElementById("hudLevelsBtn"),

    controlsPanel: document.getElementById("controlsPanel"),
    controlsHeading: document.getElementById("controlsHeading"),
    missionBriefBar: document.getElementById("missionBriefBar"),
    dhPanel: document.getElementById("dhPanel"),
    networkPanel: document.getElementById("networkPanel"),

    messageInput: document.getElementById("messageInput"),
    groupSelect: document.getElementById("groupSelect"),
    packetSizeSelect: document.getElementById("packetSizeSelect"),
    pktMinusBtn: document.getElementById("pktMinusBtn"),
    pktPlusBtn: document.getElementById("pktPlusBtn"),
    routingSelect: document.getElementById("routingSelect"),
    lossField: document.getElementById("lossField"),
    lossSlider: document.getElementById("lossSlider"),
    lossValue: document.getElementById("lossValue"),
    retransmitToggle: document.getElementById("retransmitToggle"),
    retransmitLabel: document.getElementById("retransmitLabel"),
    runBtn: document.getElementById("runBtn"),
    replayBtn: document.getElementById("replayBtn"),

    kxStageHeading: document.getElementById("kxStageHeading"),
    dhStatusBadge: document.getElementById("dhStatusBadge"),
    wireSourceNode: document.getElementById("wireSourceNode"),
    wireDestNode: document.getElementById("wireDestNode"),
    wireSourceState: document.getElementById("wireSourceState"),
    wireDestState: document.getElementById("wireDestState"),
    wireTokenA: document.getElementById("wireTokenA"),
    wireTokenB: document.getElementById("wireTokenB"),
    wireStageNote: document.getElementById("wireStageNote"),
    sharedSecretBadge: document.getElementById("sharedSecretBadge"),
    sharedSecretTitle: document.getElementById("sharedSecretTitle"),
    sharedSecretFormula: document.getElementById("sharedSecretFormula"),
    srcDhCard: document.getElementById("srcDhCard"),
    dstDhCard: document.getElementById("dstDhCard"),

    srcPriv: document.getElementById("srcPriv"),
    srcPub: document.getElementById("srcPub"),
    srcShared: document.getElementById("srcShared"),
    dhPrime: document.getElementById("dhPrime"),
    aesKey: document.getElementById("aesKey"),
    cipherPreview: document.getElementById("cipherPreview"),
    dstPriv: document.getElementById("dstPriv"),
    dstPub: document.getElementById("dstPub"),
    dstShared: document.getElementById("dstShared"),

    hudIntegrityCard: document.getElementById("hudIntegrityCard"),
    decryptBadgeText: document.getElementById("decryptBadgeText"),
    hudLatencyTarget: document.getElementById("hudLatencyTarget"),
    hudStarTarget: document.getElementById("hudStarTarget"),
    arenaEventLog: document.getElementById("arenaEventLog"),

    metricPdr: document.getElementById("metricPdr"),
    metricLossSub: document.getElementById("metricLossSub"),
    metricPackets: document.getElementById("metricPackets"),
    metricRetrySub: document.getElementById("metricRetrySub"),
    metricLatency: document.getElementById("metricLatency"),
    metricBytesSub: document.getElementById("metricBytesSub"),
    metricDecrypt: document.getElementById("metricDecrypt"),
    metricGroupSub: document.getElementById("metricGroupSub"),
    topologySvg: document.getElementById("topologySvg"),
    decryptBadge: document.getElementById("decryptBadge"),
    decryptedOutput: document.getElementById("decryptedOutput"),
    packetTableBody: document.getElementById("packetTableBody"),
    copyToast: document.getElementById("copyToast"),

    resultModal: document.getElementById("resultModal"),
    modalEyebrow: document.getElementById("modalEyebrow"),
    modalTitle: document.getElementById("modalTitle"),
    modalStars: document.getElementById("modalStars"),
    modalSummary: document.getElementById("modalSummary"),
    modalBreakdown: document.getElementById("modalBreakdown"),
    modalHintBox: document.getElementById("modalHintBox"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalReplayBtn: document.getElementById("modalReplayBtn"),
    modalRetryBtn: document.getElementById("modalRetryBtn"),
    modalNextBtn: document.getElementById("modalNextBtn"),
  };

  // Remap backend 660x260 coordinates onto the 700x325 2D arena canvas (leaving room for Eve below)
  const ARENA_POS = {
    Source: [78, 132],
    R1: [248, 66],
    R2: [248, 198],
    R3: [448, 66],
    R4: [448, 198],
    Destination: [618, 132],
  };

  const DEFAULT_TOPOLOGY = {
    nodes: ARENA_POS,
    edges: [
      { from: "Source", to: "R1", latency_ms: 8 },
      { from: "Source", to: "R2", latency_ms: 12 },
      { from: "R1", to: "R3", latency_ms: 10 },
      { from: "R1", to: "R2", latency_ms: 6 },
      { from: "R2", to: "R4", latency_ms: 11 },
      { from: "R3", to: "R4", latency_ms: 7 },
      { from: "R3", to: "Destination", latency_ms: 9 },
      { from: "R4", to: "Destination", latency_ms: 10 },
    ],
  };

  let state = {
    mode: "mission", // "mission" | "attacker" | "sandbox"
    levels: { missions: [], attacker_levels: [] },
    activeMission: null,
    activeContext: null,
    lastResult: null,
    sandboxInitialized: false,
    progress: loadProgress(),
    activeAnimationIds: [],
    activeTimers: [],
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.missions === "object") return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return { missions: {} };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore storage errors
    }
  }

  function starString(count) {
    const filled = Math.max(0, Math.min(3, count));
    return "★".repeat(filled) + "☆".repeat(3 - filled);
  }

    function updateHeaderScoreboard() {
      const missions = state.levels.missions;
      const total = missions.reduce((sum, m) => sum + (state.progress.missions[m.id]?.stars || 0), 0);
      const maxStars = missions.length * 3 || 15;
      const completedCount = missions.filter((m) => (state.progress.missions[m.id]?.stars || 0) > 0).length;

      els.totalStarsBadge.textContent = `STARS: ${total}/${maxStars}`;
      // 5-star visual summary gauge scaled out of 15
      const fiveScale = Math.round((total / maxStars) * 5);
      els.headerStarsRow.textContent = "★".repeat(fiveScale) + "☆".repeat(5 - fiveScale);
      els.progressLevelsText.textContent = `PROGRESS: ${completedCount}/${missions.length || 5} Levels`;

      if (state.mode === "mission" && state.activeMission) {
        els.headerObjective.textContent = `LEVEL ${state.activeMission.number}: ${state.activeMission.objective}`;
      } else if (state.mode === "attacker") {
        els.headerObjective.textContent = "ATTACKER LAB: Test Eve & Mallory exploits";
      } else {
        els.headerObjective.textContent = "SANDBOX: Free channel & routing experiment";
      }
    }

    function renderQuickLevelStrip() {
      if (!els.quickLevelStrip) return;
      if (state.mode !== "mission") {
        els.quickLevelStrip.classList.add("hidden");
        return;
      }
      els.quickLevelStrip.classList.remove("hidden");
      els.quickLevelStrip.innerHTML = state.levels.missions
        .map((m) => {
          const stars = state.progress.missions[m.id]?.stars || 0;
          const active = state.activeMission && state.activeMission.id === m.id;
          return `
          <button type="button" class="lvl-chip ${active ? "active" : ""}" data-id="${m.id}" title="${m.title}">
            <span>L${m.number}</span>
            <span class="lvl-star">${starString(stars)}</span>
          </button>`;
        })
        .join("");

      els.quickLevelStrip.querySelectorAll(".lvl-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mission = state.levels.missions.find((m) => m.id === btn.dataset.id);
          if (mission) startMission(mission);
        });
      });
    }

    function shortHex(hex, head = 16, tail = 10) {
      if (!hex || hex.length <= head + tail + 3) return hex;
      return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
    }

    function setCopyable(el, fullValue, displayValue) {
      el.textContent = displayValue ?? shortHex(fullValue);
      el.dataset.fullValue = fullValue;
      el.title = `Click to copy full value (${fullValue.length} chars)`;
    }

    function showToast(msg) {
      els.copyToast.textContent = msg;
      els.copyToast.classList.add("visible");
      window.clearTimeout(showToast.timer);
      showToast.timer = window.setTimeout(() => {
        els.copyToast.classList.remove("visible");
      }, 1800);
    }

    function updateSoundBtn() {
      const muted = window.GameAudio ? window.GameAudio.isMuted() : false;
      els.soundToggleBtn.textContent = muted ? "Sound: Off" : "Sound: On";
      els.soundIcon.textContent = muted ? "🔇" : "🔊";
      els.soundText.textContent = muted ? "Sound: Off" : "Sound: On";
      els.soundToggleBtn.setAttribute("aria-pressed", String(muted));
    }

    function clearAnimations() {
      state.activeAnimationIds.forEach((id) => cancelAnimationFrame(id));
      state.activeAnimationIds = [];
      state.activeTimers.forEach((id) => window.clearTimeout(id));
      state.activeTimers = [];
      if (typeof window.stopAttackerAnimations === "function") {
        window.stopAttackerAnimations();
      }
    }

    function svgEl(tag, attrs) {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
      return el;
    }

    function appendEventLog(lines) {
      els.arenaEventLog.textContent = Array.isArray(lines) ? lines.join("\n") : String(lines);
      els.arenaEventLog.scrollTop = els.arenaEventLog.scrollHeight;
    }

    function formatHazardLabel(cfg) {
      if (!cfg) return "";
      const parts = [];
      if (cfg.node_down && cfg.node_down.node) {
        parts.push(`${cfg.node_down.node} fails after Pkt #${cfg.node_down.after_packet}`);
        parts.push(`Warning: ${cfg.node_down.node} fails after Packet #${cfg.node_down.after_packet}!`);
      }
      const overrides = cfg.link_loss_overrides || {};
      Object.entries(overrides).forEach(([edge, prob]) => {
        parts.push(`${edge.replace("|", "–")} ${Math.round(prob * 100)}% loss`);
        parts.push(`Warning: Link ${edge.replace("|", "→")} has ${Math.round(prob * 100)}% packet loss!`);
      });
      return parts.join(" · ");
      return parts.join(" ");
    }

    function syncStepperButtons() {
      const opts = Array.from(els.packetSizeSelect.options).filter((o) => !o.disabled);
      const idx = opts.findIndex((o) => o.value === els.packetSizeSelect.value);
      els.pktMinusBtn.disabled = idx <= 0;
      els.pktPlusBtn.disabled = idx < 0 || idx >= opts.length - 1;
    }

    function stepPacketSize(delta) {
      const opts = Array.from(els.packetSizeSelect.options).filter((o) => !o.disabled);
      const idx = opts.findIndex((o) => o.value === els.packetSizeSelect.value);
      const nextIdx = Math.max(0, Math.min(opts.length - 1, idx + delta));
      if (opts[nextIdx]) {
        els.packetSizeSelect.value = opts[nextIdx].value;
        syncStepperButtons();
      }
    }

    function renderLevelSelect() {
      updateTotalStars();
      updateHeaderScoreboard();
      els.missionGrid.innerHTML = state.levels.missions
        .map((m) => {
          const record = state.progress.missions[m.id] || { stars: 0, bestLatency: null };
          const completed = record.stars > 0;
          const bestText =
            record.bestLatency != null ? `Best: ${record.bestLatency} ms` : "Not attempted";
          const bestText = record.bestLatency != null ? `Best: ${record.bestLatency} ms` : "Not attempted";
          return `
          <article class="level-card ${completed ? "completed" : ""}">
            <div>
              <div class="level-card-top">
                <span class="status-pill status-slate">${m.subtitle}</span>
                <span class="chip-tag">${m.subtitle}</span>
                <span class="star-row" aria-label="${record.stars} of 3 stars">${starString(record.stars)}</span>
              </div>
              <h3>${m.title}</h3>
              <h3>L${m.number}: ${m.title}</h3>
              <p>${m.briefing}</p>
            </div>
            <div class="level-obj">${m.objective}</div>
            <div class="level-card-foot">
              <span class="metric-sub">${bestText}</span>
              <button class="btn-primary btn-compact play-mission-btn" data-id="${m.id}" type="button">
                ${completed ? "Replay" : "Start"}
              <button class="toy-btn toy-btn-coral btn-xs play-mission-btn" data-id="${m.id}" type="button">
                ${completed ? "Replay" : "Play"}
              </button>
            </div>
          </article>
        `;
        })
        .join("");

      els.missionGrid.querySelectorAll(".play-mission-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mission = state.levels.missions.find((m) => m.id === btn.dataset.id);
          if (mission) startMission(mission);
        });
      });
    }

    function applyControlLocks(mission) {
      const isMission = Boolean(mission);
      if (!isMission) {
        els.messageInput.readOnly = false;
        els.messageInput.value = "Meet at Gate 4 at 18:30. Coordinates encrypted via DH-AES.";
        [els.groupSelect, els.packetSizeSelect, els.routingSelect].forEach((sel) => {
          Array.from(sel.options).forEach((opt) => {
            opt.disabled = false;
          });
        });
        els.lossSlider.disabled = false;
        els.retransmitToggle.disabled = false;
        els.retransmitToggle.closest(".toggle").classList.remove("locked");
        els.missionBriefBar.classList.add("hidden");
        els.controlsHeading.textContent = "Channel & Network Parameters";
        els.runBtn.textContent = "Run Simulation";
        els.retransmitToggle.closest(".game-toggle").classList.remove("locked");
        els.controlsHeading.textContent = "SANDBOX SIMULATOR";
        els.hudLevelBadge.textContent = "FREE";
        els.hudStars.textContent = "☆☆☆";
        els.hudHazardBadge.classList.add("hidden");
        els.hudHintBtn.classList.add("hidden");
        els.hudObjective.textContent = "Experiment freely with Diffie-Hellman primes, packet sizes, link loss, and ARQ.";
        els.missionBriefBar.textContent = "";
        els.runBtn.textContent = "INITIATE TRANSMISSION";
        els.hudLatencyTarget.textContent = "Free play";
        els.hudStarTarget.textContent = "Sandbox";
        syncStepperButtons();
        return;
      }

      const ctrl = mission.controls;
      els.messageInput.value = mission.message;
      els.messageInput.readOnly = true;

      Array.from(els.groupSelect.options).forEach((opt) => {
        opt.disabled = !ctrl.allowed_groups.includes(opt.value);
      });
      els.groupSelect.value = ctrl.defaults.dh_group;

      Array.from(els.packetSizeSelect.options).forEach((opt) => {
        opt.disabled = !ctrl.allowed_packet_sizes.includes(Number(opt.value));
      });
      els.packetSizeSelect.value = String(ctrl.defaults.packet_size);

      Array.from(els.routingSelect.options).forEach((opt) => {
        opt.disabled = !ctrl.allowed_routing.includes(opt.value);
      });
      els.routingSelect.value = ctrl.defaults.routing_mode;

      els.lossSlider.value = String(ctrl.locked_loss);
      els.lossValue.textContent = `${ctrl.locked_loss}% (Locked)`;
      els.lossSlider.disabled = true;

      els.retransmitToggle.checked = Boolean(ctrl.defaults.retransmit);
      els.retransmitToggle.disabled = !ctrl.allow_retransmit;
      els.retransmitToggle.closest(".toggle").classList.toggle("locked", !ctrl.allow_retransmit);
      els.retransmitToggle.closest(".game-toggle").classList.toggle("locked", !ctrl.allow_retransmit);
      els.retransmitLabel.textContent = !ctrl.allow_retransmit
        ? "Locked Off"
          ? "LOCKED"
          : els.retransmitToggle.checked
            ? "On (Auto-Retry)"
            : "Off (Unreliable)";
      ?"ON"
      : "OFF";

      const hazard = formatHazardLabel(mission.config);
      els.missionBriefBar.innerHTML = `
      <span><strong>Mission ${mission.number}:</strong> ${mission.briefing}</span>
      ${hazard ? `<span class="status-pill status-warn">${hazard}</span>` : ""}
    `;
      els.missionBriefBar.classList.remove("hidden");
      els.controlsHeading.textContent = `Mission ${mission.number}: ${mission.title}`;
      els.runBtn.textContent = "Launch Mission";
      els.missionBriefBar.textContent = hazard || mission.briefing;
      els.controlsHeading.textContent = `LEVEL ${mission.number}: ${mission.title}`;
      els.hudHintBtn.classList.remove("hidden");
      els.runBtn.textContent = "INITIATE TRANSMISSION";
      els.hudLatencyTarget.textContent = `Target <= ${mission.win.max_avg_latency_ms} ms`;
      els.hudStarTarget.textContent = `3★ <= ${mission.stars.three_star_max_latency_ms} ms`;
      syncStepperButtons();
    }

    function resetSimulationView() {
      clearAnimations();
      const grp = els.groupSelect.value;
      els.kxStageHeading.textContent = `Key Exchange Ready (DH ${grp}-bit)`;
      els.dhStatusBadge.textContent = "Awaiting Run";
      els.dhStatusBadge.className = "status-pill status-slate";
      [els.srcPriv, els.srcPub, els.srcShared, els.dhPrime, els.aesKey, els.cipherPreview, els.dstPriv, els.dstPub, els.dstShared].forEach(
        (el) => {
          el.textContent = "—";
          delete el.dataset.fullValue;
        }
      );
      els.dhStatusBadge.className = "arena-badge";
      els.sharedSecretBadge.classList.add("hidden");
      els.sharedSecretBadge.classList.remove("tampered");

      [
        els.srcPriv,
        els.srcPub,
        els.srcShared,
        els.dhPrime,
        els.aesKey,
        els.cipherPreview,
        els.dstPriv,
        els.dstPub,
        els.dstShared,
      ].forEach((el) => {
        el.textContent = "—";
        delete el.dataset.fullValue;
      });

      els.wireSourceNode.classList.remove("lit", "tampered");
      els.wireDestNode.classList.remove("lit", "tampered");
      els.srcDhCard.classList.remove("lit", "tampered");
      els.dstDhCard.classList.remove("lit", "tampered");
      els.wireSourceState.textContent = "Idle";
      els.wireDestState.textContent = "Idle";
      els.wireStageNote.textContent = "Ready for key exchange";
      els.wireSourceState.textContent = "holding public A = gᵃ mod p";
      els.wireDestState.textContent = "holding public B = gᵇ mod p";
      els.wireStageNote.textContent = "Click INITIATE TRANSMISSION to begin";
      els.wireTokenA.style.opacity = "0";
      els.wireTokenB.style.opacity = "0";

      els.metricPdr.textContent = "—";
      els.metricLossSub.textContent = "Loss: —";
      els.metricPackets.textContent = "—";
      els.metricRetrySub.textContent = "Retransmissions: —";
      els.metricRetrySub.textContent = "Retries: —";
      els.metricLatency.textContent = "—";
      els.metricBytesSub.textContent = "Wire overhead: —";
      els.metricBytesSub.textContent = "Wire: —";
      els.metricDecrypt.textContent = "—";
      els.metricGroupSub.textContent = "Group: —";
      els.decryptBadgeText.textContent = "Awaiting run";
      els.hudIntegrityCard.classList.remove("hud-card-red");
      els.hudIntegrityCard.classList.add("hud-card-green");
      els.metricGroupSub.textContent = `DH ${grp}-bit`;
      els.decryptBadge.textContent = "—";
      els.decryptBadge.className = "status-pill";
      els.decryptedOutput.textContent = "Launch the mission to inspect decrypted data.";
      els.decryptedOutput.textContent = "Initiate transmission to verify decrypted output.";
      els.packetTableBody.innerHTML = `<tr><td colspan="7" class="empty-cell">No packets transmitted yet.</td></tr>`;
      appendEventLog("0.00s: Ready! Configure parameters and click INITIATE TRANSMISSION.");
    }

    function startMission(mission) {
      state.activeMission = mission;
      state.activeContext = mission.config;
      state.lastResult = null;
      closeModal();

      els.levelSelectPanel.classList.add("hidden");
      els.missionHud.classList.remove("hidden");
      els.controlsPanel.classList.remove("hidden");
      els.dhPanel.classList.remove("hidden");
      els.networkPanel.classList.remove("hidden");
      els.attackerPanel.classList.add("hidden");
      els.arenaGrid.classList.remove("hidden");
      els.inspectorSection.classList.remove("hidden");

      els.missionTabBadge.textContent = `LEVEL ${mission.number}: ${mission.title.toUpperCase()}`;
      els.hudLevelBadge.textContent = mission.subtitle;
      els.hudTitle.textContent = mission.title;
      els.hudObjective.textContent = `Objective: ${mission.objective}`;
      els.hudObjective.textContent = mission.objective;

      const hazard = formatHazardLabel(mission.config);
      if (hazard) {
        els.hudHazardBadge.textContent = hazard;
        els.hudHazardBadge.classList.remove("hidden");
      } else {
        els.hudHazardBadge.classList.add("hidden");
      }

      const bestStars = state.progress.missions[mission.id]?.stars || 0;
      els.hudPdr.textContent = "—";
      els.hudLatency.textContent = "—";
      els.hudRetries.textContent = "—";
      els.hudStars.textContent = starString(bestStars);

      applyControlLocks(mission);
      resetSimulationView();
      // Draw idle topology with mission hazards visible before running.
      renderTopology(
        {
          nodes: {
            Source: [70, 130],
            R1: [235, 65],
            R2: [235, 195],
            R3: [425, 65],
            R4: [425, 195],
            Destination: [590, 130],
          },
          edges: [
            { from: "Source", to: "R1", latency_ms: 8 },
            { from: "Source", to: "R2", latency_ms: 12 },
            { from: "R1", to: "R3", latency_ms: 10 },
            { from: "R1", to: "R2", latency_ms: 6 },
            { from: "R2", to: "R4", latency_ms: 11 },
            { from: "R3", to: "R4", latency_ms: 7 },
            { from: "R3", to: "Destination", latency_ms: 9 },
            { from: "R4", to: "Destination", latency_ms: 10 },
          ],
        },
        [],
        mission.config
      );
      updateHeaderScoreboard();
      renderQuickLevelStrip();
      renderTopology(DEFAULT_TOPOLOGY, [], mission.config);
    }

    function showLevelSelect() {
      state.activeMission = null;
      state.activeContext = null;
      closeModal();
      els.missionHud.classList.add("hidden");
      els.controlsPanel.classList.add("hidden");
      els.dhPanel.classList.add("hidden");
      els.networkPanel.classList.add("hidden");
      els.arenaGrid.classList.add("hidden");
      els.inspectorSection.classList.add("hidden");
      els.attackerPanel.classList.add("hidden");
      els.levelSelectPanel.classList.remove("hidden");
      renderLevelSelect();
    }

    function setMode(nextMode) {
      state.mode = nextMode;
      clearAnimations();
      closeModal();

      const tabs = [
        [els.tabMission, nextMode === "mission"],
        [els.tabAttacker, nextMode === "attacker"],
        [els.tabSandbox, nextMode === "sandbox"],
      ];
      tabs.forEach(([el, active]) => {
        el.classList.toggle("active", active);
        el.setAttribute("aria-selected", String(active));
      });

      if (nextMode === "sandbox") {
        state.activeMission = null;
        state.activeContext = null;
        els.levelSelectPanel.classList.add("hidden");
        els.missionHud.classList.add("hidden");
        els.attackerPanel.classList.add("hidden");
        els.controlsPanel.classList.remove("hidden");
        els.dhPanel.classList.remove("hidden");
        els.networkPanel.classList.remove("hidden");
        els.arenaGrid.classList.remove("hidden");
        els.inspectorSection.classList.remove("hidden");
        applyControlLocks(null);
        els.lossValue.textContent = `${els.lossSlider.value}%`;
        els.retransmitLabel.textContent = els.retransmitToggle.checked
          ? "On (Auto-Retry)"
          : "Off (Unreliable)";
        els.retransmitLabel.textContent = els.retransmitToggle.checked ? "ON" : "OFF";
        updateHeaderScoreboard();
        renderQuickLevelStrip();
        if (!state.sandboxInitialized) {
          state.sandboxInitialized = true;
          runSimulation();
        } else {
          renderTopology(DEFAULT_TOPOLOGY, [], null);
        }
        return;
      }

      if (nextMode === "attacker") {
        els.levelSelectPanel.classList.add("hidden");
        els.missionHud.classList.add("hidden");
        els.controlsPanel.classList.add("hidden");
        els.dhPanel.classList.add("hidden");
        els.networkPanel.classList.add("hidden");
        els.arenaGrid.classList.add("hidden");
        els.inspectorSection.classList.add("hidden");
        els.attackerPanel.classList.remove("hidden");
        updateHeaderScoreboard();
        renderQuickLevelStrip();
        if (typeof window.renderAttackerMode === "function") {
          window.renderAttackerMode(state.levels.attacker_levels);
        }
        return;
      }

      // Mission Mode
      // Mission Mode: jump directly into active mission (or first unfinished)
      els.attackerPanel.classList.add("hidden");
      if (!state.activeMission && state.levels.missions.length) {
        const nextUnfinished =
          state.levels.missions.find((m) => !(state.progress.missions[m.id]?.stars > 0)) ||
          state.levels.missions[0];
        state.activeMission = nextUnfinished;
      }
      if (state.activeMission) {
        startMission(state.activeMission);
      } else {
        showLevelSelect();
      }
    }

    function evaluateMission(mission, data, chosenGroup) {
      const win = mission.win;
      const starsCfg = mission.stars;
      const m = data.metrics;
      const verifiedOk = !win.require_verified || data.decryption.verified;
      const pdrOk = m.delivery_rate_pct >= win.min_pdr;
      const latencyOk = m.avg_latency_ms <= win.max_avg_latency_ms;
      const retriesOk = win.max_retransmissions == null || m.retransmissions <= win.max_retransmissions;
      const groupOk = !win.allowed_groups || win.allowed_groups.includes(chosenGroup);

      const passed = verifiedOk && pdrOk && latencyOk && retriesOk && groupOk;
      let stars = 0;
      if (passed) {
        stars = 1;
        if (m.avg_latency_ms <= starsCfg.two_star_max_latency_ms) {
          stars = 2;
        }
        if (m.avg_latency_ms <= starsCfg.two_star_max_latency_ms) stars = 2;
        if (
          m.avg_latency_ms <= starsCfg.three_star_max_latency_ms &&
          m.retransmissions <= starsCfg.three_star_max_retransmissions &&
          (!starsCfg.three_star_group || chosenGroup === starsCfg.three_star_group)
        ) {
          stars = 3;
        }
      }

      const checks = [
        {
          label: "AES-256-GCM Integrity",
          value: data.decryption.verified ? "Verified" : "Failed",
          ok: verifiedOk,
        },
        {
          label: `Delivery Rate (>= ${win.min_pdr}%)`,
          value: `${m.delivery_rate_pct}%`,
          ok: pdrOk,
        },
        {
          label: `Average Latency (<= ${win.max_avg_latency_ms} ms)`,
          value: `${m.avg_latency_ms} ms`,
          ok: latencyOk,
        },
      ];
      if (win.max_retransmissions != null) {
        checks.push({
          label: `Retransmissions (<= ${win.max_retransmissions})`,
          value: String(m.retransmissions),
          ok: retriesOk,
        });
      }
      if (win.allowed_groups) {
        checks.push({
          label: `DH Prime Group (${win.allowed_groups.join(" / ")})`,
          value: `${chosenGroup}-bit`,
          ok: groupOk,
        });
      }

      if (passed) {
        const prev = state.progress.missions[mission.id] || { stars: 0, bestLatency: null };
        state.progress.missions[mission.id] = {
          stars: Math.max(prev.stars, stars),
          bestLatency:
            prev.bestLatency == null ? m.avg_latency_ms : Math.min(prev.bestLatency, m.avg_latency_ms),
        };
        saveProgress();
        updateTotalStars();
        updateHeaderScoreboard();
        renderQuickLevelStrip();
      }

      return { passed, stars, checks };
    }

    function openResultModal(mission, outcome) {
      const idx = state.levels.missions.findIndex((m) => m.id === mission.id);
      const nextMission = idx >= 0 && idx + 1 < state.levels.missions.length
        ? state.levels.missions[idx + 1]
        : null;
      const nextMission =
        idx >= 0 && idx + 1 < state.levels.missions.length ? state.levels.missions[idx + 1] : null;

      els.modalEyebrow.textContent = `Mission ${mission.number} · ${mission.title}`;
      els.modalTitle.textContent = outcome.passed ? "Channel Secured" : "Objective Missed";
      els.modalEyebrow.textContent = `LEVEL ${mission.number} · ${mission.title.toUpperCase()}`;
      els.modalTitle.textContent = outcome.passed ? "Channel Secured!" : "Objective Missed!";
      els.modalStars.textContent = starString(outcome.stars);
      els.modalSummary.textContent = outcome.passed
        ? outcome.stars === 3
          ? "Flawless execution — optimal cryptography, routing, and latency budget."
          : "Mission complete! Tweak packet size, routing, or DH group to earn all 3 stars."
        : "The channel did not meet all mission constraints. Inspect the breakdown and retry.";
        ?"Flawless 3-star run! Optimal cryptography, routing, and latency."
        : "Level cleared! Tune packet size, routing, or DH group for all 3 stars."
      : "The channel missed one or more level goals. Check the breakdown below!";

      els.modalBreakdown.innerHTML = outcome.checks
        .map(
          (c) => `
      <li>
        <span>${c.label}</span>
        <span class="status-pill ${c.ok ? "status-slate" : "status-warn"}">
          ${c.ok ? "Pass" : "Miss"} · ${c.value}
          ${c.ok ? "PASS" : "MISS"} · ${c.value}
        </span>
      </li>`
        )
        .join("");

      if (!outcome.passed || outcome.stars < 3) {
        els.modalHintBox.textContent = `Tip: ${mission.hint}`;
        els.modalHintBox.classList.remove("hidden");
      } else {
        els.modalHintBox.classList.add("hidden");
      }

      els.modalNextBtn.classList.toggle("hidden", !outcome.passed || !nextMission);
      els.modalNextBtn.onclick = () => {
        if (nextMission) startMission(nextMission);
      };

      els.resultModal.classList.remove("hidden");
      if (window.GameAudio) {
        if (outcome.passed) window.GameAudio.win();
        else window.GameAudio.fail();
      }
      els.modalCloseBtn.focus();
    }

    function closeModal() {
      els.resultModal.classList.add("hidden");
    }

    function renderTopology(topology, packets, simConfig = null) {
      // Draw cute 2D blocky/isometric SVG sprites on the dark blueprint topology map
      function drawWorkstationSprite(parent, x, y) {
        const g = svgEl("g", { transform: `translate(${x}, ${y})` });
        // Glow halo
        g.appendChild(svgEl("circle", { cx: 0, cy: 0, r: 28, fill: "rgba(56, 189, 248, 0.14)" }));
        // Monitor body
        g.appendChild(svgEl("rect", { x: -22, y: -20, width: 44, height: 30, rx: 5, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2.2 }));
        g.appendChild(svgEl("rect", { x: -17, y: -15, width: 34, height: 20, rx: 2.5, fill: "#38bdf8", stroke: "#0f172a", "stroke-width": 1.6 }));
        g.appendChild(svgEl("path", { d: "M-11 -7H7M-11 -1H12", stroke: "#e0f2fe", "stroke-width": 2.2, "stroke-linecap": "round" }));
        // Stand + keyboard base
        g.appendChild(svgEl("rect", { x: -7, y: 10, width: 14, height: 5, fill: "#64748b", stroke: "#0f172a", "stroke-width": 1.8 }));
        g.appendChild(svgEl("rect", { x: -16, y: 15, width: 32, height: 5, rx: 2, fill: "#e2e8f0", stroke: "#0f172a", "stroke-width": 1.8 }));
        // Labels
        const t1 = svgEl("text", { x: 0, y: 34, "text-anchor": "middle", fill: "#ffffff", "font-size": 11, "font-weight": 800, "font-family": "Fredoka, sans-serif" });
        t1.textContent = "ALICE";
        const t2 = svgEl("text", { x: 0, y: 46, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9, "font-weight": 700, "font-family": "Nunito, sans-serif" });
        t2.textContent = "(Origin)";
        g.appendChild(t1);
        g.appendChild(t2);
        parent.appendChild(g);
      }

      function drawBobSprite(parent, x, y) {
        const g = svgEl("g", { transform: `translate(${x}, ${y})` });
        g.appendChild(svgEl("circle", { cx: 0, cy: 0, r: 28, fill: "rgba(59, 130, 246, 0.16)" }));
        // Cap
        g.appendChild(svgEl("path", { d: "M-14 -12C-14 -21 -7 -25 0 -25C7 -25 14 -21 14 -12Z", fill: "#ef4444", stroke: "#0f172a", "stroke-width": 2 }));
        g.appendChild(svgEl("rect", { x: -16, y: -14, width: 34, height: 5, rx: 2.5, fill: "#2563eb", stroke: "#0f172a", "stroke-width": 1.8 }));
        // Blocky face
        g.appendChild(svgEl("rect", { x: -13, y: -10, width: 26, height: 19, rx: 5, fill: "#fed7aa", stroke: "#0f172a", "stroke-width": 2 }));
        g.appendChild(svgEl("circle", { cx: -5, cy: -2, r: 2, fill: "#0f172a" }));
        g.appendChild(svgEl("circle", { cx: 5, cy: -2, r: 2, fill: "#0f172a" }));
        g.appendChild(svgEl("path", { d: "M-4 4Q0 7 4 4", fill: "none", stroke: "#0f172a", "stroke-width": 1.8, "stroke-linecap": "round" }));
        // Shirt
        g.appendChild(svgEl("rect", { x: -15, y: 9, width: 30, height: 12, rx: 4, fill: "#3b82f6", stroke: "#0f172a", "stroke-width": 2 }));
        const t1 = svgEl("text", { x: 0, y: 35, "text-anchor": "middle", fill: "#ffffff", "font-size": 11, "font-weight": 800, "font-family": "Fredoka, sans-serif" });
        t1.textContent = "BOB";
        const t2 = svgEl("text", { x: 0, y: 47, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9, "font-weight": 700, "font-family": "Nunito, sans-serif" });
        t2.textContent = "(Destination)";
        g.appendChild(t1);
        g.appendChild(t2);
        parent.appendChild(g);
      }

      function drawRouterSprite(parent, name, x, y, status) {
        // status: "ok" | "warn" | "down"
        const topFill = status === "warn" ? "#ef4444" : status === "down" ? "#64748b" : "#38bdf8";
        const sideFill = status === "warn" ? "#b91c1c" : status === "down" ? "#475569" : "#0284c7";
        const g = svgEl("g", { id: `topoNode_${name}`, transform: `translate(${x}, ${y})` });

        // Subtle status halo
        g.appendChild(
          svgEl("circle", {
            cx: 0,
            cy: 0,
            r: 25,
            fill: status === "warn" ? "rgba(239, 68, 68, 0.22)" : "rgba(56, 189, 248, 0.12)",
          })
        );
        // Antennas
        g.appendChild(svgEl("line", { x1: -10, y1: -8, x2: -13, y2: -21, stroke: "#cbd5e1", "stroke-width": 2.4, "stroke-linecap": "round" }));
        g.appendChild(svgEl("line", { x1: 10, y1: -8, x2: 13, y2: -21, stroke: "#cbd5e1", "stroke-width": 2.4, "stroke-linecap": "round" }));
        g.appendChild(svgEl("circle", { cx: -13, cy: -22, r: 2.5, fill: topFill, stroke: "#0f172a", "stroke-width": 1.3 }));
        g.appendChild(svgEl("circle", { cx: 13, cy: -22, r: 2.5, fill: topFill, stroke: "#0f172a", "stroke-width": 1.3 }));
        // 3D Puck Base + Top
        g.appendChild(svgEl("rect", { x: -20, y: -3, width: 40, height: 17, rx: 7, fill: sideFill, stroke: "#0f172a", "stroke-width": 2 }));
        g.appendChild(svgEl("ellipse", { cx: 0, cy: -4, rx: 20, ry: 9, fill: topFill, stroke: "#0f172a", "stroke-width": 2 }));
        // Cross arrows on top
        g.appendChild(svgEl("path", { d: "M-8 -4H8M0 -8V0", stroke: "#ffffff", "stroke-width": 2, "stroke-linecap": "round" }));
        // LEDs
        g.appendChild(svgEl("circle", { cx: -9, cy: 7, r: 2, fill: status === "down" ? "#f87171" : "#86efac" }));
        g.appendChild(svgEl("circle", { cx: 0, cy: 7, r: 2, fill: "#fde047" }));

        const label = svgEl("text", {
          x: 0,
          y: 28,
          "text-anchor": "middle",
          fill: "#f8fafc",
          "font-size": 10.5,
          "font-weight": 800,
          "font-family": "Fredoka, sans-serif",
        });
        label.textContent = `Router ${name}`;
        g.appendChild(label);

        if (status === "down") {
          const badge = svgEl("text", {
            x: 0,
            y: -28,
            "text-anchor": "middle",
            fill: "#fca5a5",
            "font-size": 9,
            "font-weight": 800,
            "font-family": "JetBrains Mono, monospace",
          });
          badge.textContent = "OFFLINE TARGET";
          g.appendChild(badge);
        }

        parent.appendChild(g);
      }

      function drawEveSprite(parent) {
        const g = svgEl("g", { transform: "translate(350, 272)" });
        // Dotted eavesdropper sightline up to R2/R4 trunk
        g.appendChild(
          svgEl("line", {
            x1: 0,
            y1: -24,
            x2: 0,
            y2: -72,
            stroke: "rgba(148, 163, 184, 0.45)",
            "stroke-width": 1.6,
            "stroke-dasharray": "4 4",
          })
        );
        // Hoodie & face
        g.appendChild(svgEl("path", { d: "M-16 6C-16 -14 -9 -22 0 -22C9 -22 16 -14 16 6Z", fill: "#1e293b", stroke: "#020617", "stroke-width": 2 }));
        g.appendChild(svgEl("rect", { x: -10, y: -14, width: 20, height: 14, rx: 4, fill: "#334155" }));
        g.appendChild(svgEl("circle", { cx: -4, cy: -8, r: 1.8, fill: "#f8fafc" }));
        g.appendChild(svgEl("circle", { cx: 4, cy: -8, r: 1.8, fill: "#f8fafc" }));
        // Laptop
        g.appendChild(svgEl("polygon", { points: "-12,2 12,2 16,13 -16,13", fill: "#94a3b8", stroke: "#0f172a", "stroke-width": 1.6 }));
        g.appendChild(svgEl("circle", { cx: 0, cy: 7.5, r: 1.5, fill: "#38bdf8" }));

        const t1 = svgEl("text", { x: 0, y: 27, "text-anchor": "middle", fill: "#f8fafc", "font-size": 10.5, "font-weight": 800, "font-family": "Fredoka, sans-serif" });
        t1.textContent = "EVE / MALLORY";
        const t2 = svgEl("text", { x: 0, y: 39, "text-anchor": "middle", fill: "#94a3b8", "font-size": 8.8, "font-weight": 700, "font-family": "Nunito, sans-serif" });
        t2.textContent = "Locked out — observing AES-GCM ciphertext";
        g.appendChild(t1);
        g.appendChild(t2);
        parent.appendChild(g);
      }

      function renderTopology(rawTopology, packets, simConfig = null) {
        const svg = els.topologySvg;
        svg.innerHTML = "";

        const nodes = ARENA_POS;
        const edges = rawTopology && rawTopology.edges ? rawTopology.edges : DEFAULT_TOPOLOGY.edges;

        const usedEdges = new Set();
        packets.forEach((pkt) => {
          const trace = pkt.attempt_trace && pkt.attempt_trace.length ? pkt.attempt_trace : [{ route: pkt.route }];
          trace.forEach((att) => {
            for (let i = 0; i < att.route.length - 1; i++) {
              usedEdges.add([att.route[i], att.route[i + 1]].sort().join("|"));
            }
          });
        });

        const overrides = (simConfig && simConfig.link_loss_overrides) || {};
        const normalizedOverrides = {};
        Object.entries(overrides).forEach(([k, v]) => {
          const parts = k.split(/->|\||-/).map((s) => s.trim()).filter(Boolean);
          if (parts.length === 2) normalizedOverrides[parts.sort().join("|")] = v;
        });

        const downNode = simConfig && simConfig.node_down ? simConfig.node_down.node : null;
        const warnRouters = new Set();
        Object.entries(normalizedOverrides).forEach(([edgeKey, loss]) => {
          if (loss >= 0.4) {
            edgeKey.split("|").forEach((n) => warnRouters.add(n));
          }
        });

        // Draw links
        topology.edges.forEach((edge) => {
          const a = topology.nodes[edge.from];
          const b = topology.nodes[edge.to];
          // Draw edges
          edges.forEach((edge) => {
            const a = nodes[edge.from];
            const b = nodes[edge.to];
            if (!a || !b) return;
            const key = [edge.from, edge.to].sort().join("|");
            const active = usedEdges.has(key);
            const overrideLoss = normalizedOverrides[key];

            const strokeColor = overrideLoss
              ? "#ef4444"
              : active
                ? "#38bdf8"
                : "rgba(148, 163, 184, 0.45)";

            // Soft glow underlay for active or hazard edges
            if (active || overrideLoss) {
              svg.appendChild(
                svgEl("line", {
                  x1: a[0],
                  y1: a[1],
                  x2: b[0],
                  y2: b[1],
                  stroke: overrideLoss ? "rgba(239, 68, 68, 0.28)" : "rgba(56, 189, 248, 0.24)",
                  "stroke-width": 9,
                  "stroke-linecap": "round",
                })
              );
            }

            svg.appendChild(
              svgEl("line", {
                x1: a[0],
                y1: a[1],
                x2: b[0],
                y2: b[1],
                stroke: overrideLoss ? "#b6ab9c" : active ? "#1f1f1f" : "#b6ab9c",
                "stroke-width": overrideLoss ? 3 : active ? 2.4 : 1.3,
                "stroke-dasharray": overrideLoss ? "6 4" : active ? "none" : "4 4",
                "stroke-opacity": overrideLoss ? 0.95 : active ? 0.78 : 0.55,
                stroke: strokeColor,
                "stroke-width": overrideLoss ? 3.5 : active ? 3.2 : 2,
                "stroke-dasharray": overrideLoss ? "7 5" : active ? "none" : "5 5",
                "stroke-linecap": "round",
              })
            );

            const mx = (a[0] + b[0]) / 2;
            const my = (a[1] + b[1]) / 2 - 6;
            const my = (a[1] + b[1]) / 2 - 7;
            const pillText = overrideLoss
              ? `${edge.latency_ms}ms (${Math.round(overrideLoss * 100)}% LOSS)`
              : `${edge.latency_ms}ms`;

            const pillW = overrideLoss ? 96 : 38;
            svg.appendChild(
              svgEl("rect", {
                x: mx - pillW / 2,
                y: my - 10,
                width: pillW,
                height: 14,
                rx: 5,
                fill: overrideLoss ? "#7f1d1d" : "#0f172a",
                stroke: overrideLoss ? "#f87171" : "rgba(148, 163, 184, 0.35)",
                "stroke-width": 1,
              })
            );

            const label = svgEl("text", {
              x: mx,
              y: my,
              "text-anchor": "middle",
              fill: overrideLoss ? "#1f1f1f" : "#7c7265",
              "font-size": 10,
              "font-weight": overrideLoss ? 600 : 400,
              fill: overrideLoss ? "#fecaca" : "#cbd5e1",
              "font-size": 9,
              "font-weight": 700,
              "font-family": "JetBrains Mono, monospace",
            });
            label.textContent = overrideLoss
              ? `${edge.latency_ms}ms (${Math.round(overrideLoss * 100)}% loss)`
              : `${edge.latency_ms}ms`;
            label.textContent = pillText;
            svg.appendChild(label);
          });

          const packetLayer = svgEl("g", { id: "packetLayer" });
          svg.appendChild(packetLayer);

          // Draw nodes above packet layer
          Object.entries(topology.nodes).forEach(([name, [x, y]]) => {
            const isEndpoint = name === "Source" || name === "Destination";
            const isDownTarget = downNode === name;
            svg.appendChild(
              svgEl("circle", {
                id: `topoNode_${name}`,
                cx: x,
                cy: y,
                r: isEndpoint ? 21 : 17,
                fill: isEndpoint ? "#1f1f1f" : "#fdfefe",
                stroke: isDownTarget ? "#b6ab9c" : isEndpoint ? "#1f1f1f" : "#b9c5cf",
                "stroke-width": isDownTarget ? 2.8 : isEndpoint ? 2 : 2.5,
                "stroke-dasharray": isDownTarget ? "3 2" : "none",
              })
            );

            const text = svgEl("text", {
              x,
              y: y + 4,
              "text-anchor": "middle",
              fill: isEndpoint ? "#fdfefe" : "#1f1f1f",
              "font-size": isEndpoint ? 10 : 11,
              "font-weight": 600,
              "font-family": "Inter, sans-serif",
            });
            text.textContent = name === "Destination" ? "Dest" : name;
            svg.appendChild(text);
            // Draw 2D characters & toy routers
            drawWorkstationSprite(svg, nodes.Source[0], nodes.Source[1]);
            drawBobSprite(svg, nodes.Destination[0], nodes.Destination[1]);
            ["R1", "R2", "R3", "R4"].forEach((r) => {
              const status = downNode === r ? "down" : warnRouters.has(r) ? "warn" : "ok";
              drawRouterSprite(svg, r, nodes[r][0], nodes[r][1], status);
            });
            drawEveSprite(svg);

            if (packets.length) {
              return animatePackets(topology.nodes, packets, packetLayer, simConfig);
              return animatePackets(nodes, packets, packetLayer);
            }
            return 0;
          }

  function spawnBurst(layer, x, y, color = "#1f1f1f") {
              function spawnDropStarburst(layer, x, y, labelText = "LOST") {
                const g = svgEl("g", { transform: `translate(${x}, ${y})` });
                const poly = svgEl("polygon", {
                  points: "0,-14 4,-5 14,-6 6,2 10,12 0,6 -10,12 -6,2 -14,-6 -4,-5",
                  fill: "#f97316",
                  stroke: "#fef08a",
                  "stroke-width": 1.6,
                });
                const txt = svgEl("text", {
                  x: 0,
                  y: -18,
                  "text-anchor": "middle",
                  fill: "#fca5a5",
                  "font-size": 9.5,
                  "font-weight": 800,
                  "font-family": "Fredoka, sans-serif",
                });
                txt.textContent = labelText;
                g.appendChild(poly);
                g.appendChild(txt);
                layer.appendChild(g);

                const t0 = performance.now();
                const dur = 520;
                function step(now) {
                  const p = Math.min(1, (now - t0) / dur);
                  const scale = 0.8 + p * 0.65;
                  g.setAttribute("transform", `translate(${x}, ${y}) scale(${scale})`);
                  g.setAttribute("opacity", String(1 - p));
                  if (p < 1) {
                    state.activeAnimationIds.push(requestAnimationFrame(step));
                  } else {
                    g.remove();
                  }
                }
                state.activeAnimationIds.push(requestAnimationFrame(step));
              }

              function spawnBurst(layer, x, y, color = "#4ade80") {
                const ring = svgEl("circle", {
                  cx: x,
                  cy: y,
                  r: 5,
                  fill: "none",
                  stroke: color,
                  "stroke-width": 2,
                  opacity: 0.9,
                  "stroke-width": 2.4,
                  opacity: 0.95,
                });
                layer.appendChild(ring);
                const t0 = performance.now();
                const dur = 420;
                function step(now) {
                  const p = Math.min(1, (now - t0) / dur);
                  ring.setAttribute("r", String(5 + p * 15));
                  ring.setAttribute("opacity", String(0.9 * (1 - p)));
                  ring.setAttribute("r", String(5 + p * 18));
                  ring.setAttribute("opacity", String(0.95 * (1 - p)));
                  if (p < 1) {
                    state.activeAnimationIds.push(requestAnimationFrame(step));
                  } else {
                    ring.remove();
                  }
                }
                state.activeAnimationIds.push(requestAnimationFrame(step));
              }

              function markNodeOfflineSvg(nodeName) {
                const circle = document.getElementById(`topoNode_${nodeName}`);
                if (!circle) return;
                circle.setAttribute("fill", "#ece6de");
                circle.setAttribute("stroke", "#1f1f1f");
                circle.setAttribute("stroke-dasharray", "3 3");
                circle.setAttribute("opacity", "0.55");
                const g = document.getElementById(`topoNode_${nodeName}`);
                if (!g) return;
                g.setAttribute("opacity", "0.42");
              }

              function animateHandshake(kx) {
                const reduced = prefersReducedMotion();
                els.wireSourceNode.classList.remove("lit", "tampered");
                els.wireDestNode.classList.remove("lit", "tampered");
                els.srcDhCard.classList.remove("lit", "tampered");
                els.dstDhCard.classList.remove("lit", "tampered");
                els.sharedSecretBadge.classList.add("hidden");
                els.sharedSecretBadge.classList.remove("tampered");

                const finishState = () => {
                  const cls = kx.secrets_match ? "lit" : "tampered";
                  els.wireSourceNode.classList.add(cls);
                  els.wireDestNode.classList.add(cls);
                  els.srcDhCard.classList.add(cls);
                  els.dstDhCard.classList.add(cls);
                  els.wireSourceState.textContent = kx.secrets_match ? "Key Matched" : "Mismatch";
                  els.wireDestState.textContent = kx.secrets_match ? "Key Matched" : "Mismatch";
                  els.wireSourceState.textContent = kx.secrets_match ? "Secret Ready ✓" : "Mismatch ✕";
                  els.wireDestState.textContent = kx.secrets_match ? "Secret Ready ✓" : "Mismatch ✕";
                  els.wireStageNote.textContent = kx.secrets_match
                    ? "Shared secret verified — AES-256 key active"
                    : "Secret mismatch — key exchange compromised";
        ?"DH Shared Secret Agreed!"
        : "Secret Mismatch Detected!";
                els.wireTokenA.style.opacity = "0";
                els.wireTokenB.style.opacity = "0";

                els.sharedSecretBadge.classList.remove("hidden");
                if (kx.secrets_match) {
                  els.sharedSecretTitle.textContent = "SHARED SECRET GENERATED:";
                  els.sharedSecretFormula.textContent = "K = g^(ab) mod p → AES-256-GCM Verified";
                } else {
                  els.sharedSecretBadge.classList.add("tampered");
                  els.sharedSecretTitle.textContent = "HANDSHAKE COMPROMISED:";
                  els.sharedSecretFormula.textContent = "Alice & Bob derived mismatched secrets";
                }

                if (window.GameAudio) {
                  if (kx.secrets_match) window.GameAudio.keyMatch();
                  else window.GameAudio.keyMismatch();
                }
              };

              if (reduced) {
                finishState();
                return Promise.resolve();
              }

              return new Promise((resolve) => {
                const tStart = performance.now();
                const legMs = 420;
                const gapMs = 60;
                let sentA = false;
                let sentB = false;

                els.wireSourceState.textContent = "Sending A";
                els.wireDestState.textContent = "Waiting";
                els.wireStageNote.textContent = "Step 1: Source sends public key A";
                els.wireSourceState.textContent = "Sending A →";
                els.wireDestState.textContent = "Waiting…";
                els.wireStageNote.textContent = "Alice sends public key A";

                function tick(now) {
                  const dt = now - tStart;
                  if (dt < legMs) {
                    if (!sentA) {
                      sentA = true;
                      if (window.GameAudio) window.GameAudio.keySend();
                    }
                    const p = dt / legMs;
                    els.wireTokenA.style.opacity = "1";
                    els.wireTokenA.style.left = `${12 + p * 76}%`;
                    els.wireTokenB.style.opacity = "0";
                    state.activeAnimationIds.push(requestAnimationFrame(tick));
                    return;
                  }
                  if (dt < legMs * 2 + gapMs) {
                    els.wireTokenA.style.opacity = "0";
                    if (dt >= legMs + gapMs) {
                      if (!sentB) {
                        sentB = true;
                        els.wireDestState.textContent = "Sending B";
                        els.wireStageNote.textContent = "Step 2: Destination sends public key B";
                        els.wireDestState.textContent = "← Sending B";
                        els.wireStageNote.textContent = "Bob sends public key B";
                        if (window.GameAudio) window.GameAudio.keySend();
                      }
                      const p = Math.min(1, (dt - legMs - gapMs) / legMs);
                      els.wireTokenB.style.opacity = "1";
                      els.wireTokenB.style.left = `${88 - p * 76}%`;
                    }
                    state.activeAnimationIds.push(requestAnimationFrame(tick));
                    return;
                  }
                  finishState();
                  resolve();
                }

                state.activeAnimationIds.push(requestAnimationFrame(tick));
              });
            }

  function buildPacketTimeline(nodes, pkt) {
              const trace =
                pkt.attempt_trace && pkt.attempt_trace.length
                  ? pkt.attempt_trace
                  : [
                    {
                      attempt: 1,
                      route: pkt.route,
                      delivered: pkt.delivered,
                      dropped_at: pkt.dropped_at,
                      reason: null,
                    },
                  ];

              const phases = [];
              const hopMs = 230;
              const bounceMs = 240;
              const hopMs = 225;
              const bounceMs = 230;

              trace.forEach((att, idx) => {
                const dropEdge = att.dropped_at ? att.dropped_at.split(" -> ") : null;
                const maxHopIndex = att.delivered
                  ? att.route.length - 1
                  : Math.max(
                    1,
                    att.route.findIndex(
                      (n, i) => dropEdge && n === dropEdge[0] && att.route[i + 1] === dropEdge[1]
                    ) + 1
                  );
                const coords = att.route.slice(0, maxHopIndex + 1).map((name) => nodes[name]);
                const coords = att.route.slice(0, maxHopIndex + 1).map((name) => nodes[name]).filter(Boolean);
                if (coords.length < 2) return;

                const forwardDur = Math.max(380, (coords.length - 1) * hopMs);
                const forwardDur = Math.max(360, (coords.length - 1) * hopMs);
                phases.push({
                  kind: "forward",
                  coords,
                  delivered: Boolean(att.delivered),
                  reason: att.reason,
                  droppedAt: att.dropped_at,
                  duration: forwardDur,
                });

                if (!att.delivered && idx < trace.length - 1) {
                  const segIdx = coords.length - 2;
                  const [x1, y1] = coords[segIdx];
                  const [x2, y2] = coords[segIdx + 1];
                  const dropPt = [x1 + (x2 - x1) * 0.55, y1 + (y2 - y1) * 0.55];
                  phases.push({
                    kind: "bounce",
                    from: dropPt,
                    to: coords[0],
                    duration: bounceMs,
                  });
                }
              });

              return phases;
            }

  function createEnvelopeSprite() {
              const g = svgEl("g", { opacity: 0 });
              g.appendChild(
                svgEl("rect", {
                  x: -10,
                  y: -7,
                  width: 20,
                  height: 14,
                  rx: 3,
                  fill: "#38bdf8",
                  stroke: "#0f172a",
                  "stroke-width": 1.6,
                })
              );
              g.appendChild(
                svgEl("polyline", {
                  points: "-9,-6 0,2 9,-6",
                  fill: "none",
                  stroke: "#ffffff",
                  "stroke-width": 1.6,
                  "stroke-linecap": "round",
                })
              );
              return g;
            }

  function animatePackets(nodes, packets, layer) {
              const startBase = performance.now();
              const reduced = prefersReducedMotion();
              let maxEndMs = 0;

              packets.forEach((pkt, index) => {
                const phases = buildPacketTimeline(nodes, pkt);
                if (!phases.length) return;

                const lastPhase = phases[phases.length - 1];
                const finalPt =
                  lastPhase.kind === "forward"
                    ? (() => {
                      const c = lastPhase.coords;
                      if (lastPhase.delivered) return c[c.length - 1];
                      const [x1, y1] = c[c.length - 2];
                      const [x2, y2] = c[c.length - 1];
                      return [x1 + (x2 - x1) * 0.55, y1 + (y2 - y1) * 0.55];
                    })()
                    : lastPhase.to;

                const dot = svgEl("circle", {
                  r: 5.5,
                  cx: phases[0].coords[0][0],
                  cy: phases[0].coords[0][1],
                  fill: pkt.delivered ? "#1f1f1f" : "#b6ab9c",
                  stroke: pkt.delivered ? "#b9c5cf" : "#1f1f1f",
                  "stroke-width": 1.6,
                  opacity: reduced ? (pkt.delivered ? 0.45 : 0.9) : 0,
                });
                layer.appendChild(dot);
                const sprite = createEnvelopeSprite();
                const box = sprite.querySelector("rect");
                const startPt = phases[0].coords[0];
                sprite.setAttribute("transform", `translate(${startPt[0]}, ${startPt[1]})`);
                layer.appendChild(sprite);

                if (reduced) {
                  dot.setAttribute("cx", String(finalPt[0]));
                  dot.setAttribute("cy", String(finalPt[1]));
                  sprite.setAttribute("transform", `translate(${finalPt[0]}, ${finalPt[1]})`);
                  sprite.setAttribute("opacity", pkt.delivered ? "0.45" : "0.9");
                  box.setAttribute("fill", pkt.delivered ? "#4ade80" : "#ef4444");
                  if (!pkt.delivered && pkt.dropped_at) {
                    const [, nodeB] = pkt.dropped_at.split(" -> ");
                    if (pkt.attempt_trace?.some((a) => a.reason === "node_down") && nodeB) {
                      markNodeOfflineSvg(nodeB.trim());
                    }
                  }
                  return;
                }

                const delay = index * 240;
                const delay = index * 220;
                const totalDuration = phases.reduce((acc, p) => acc + p.duration, 0);
                maxEndMs = Math.max(maxEndMs, delay + totalDuration);
                let phaseIdx = 0;
                let phaseStart = startBase + delay;
                let triggeredBounceSfx = false;

                function tick(now) {
                  if (now < startBase + delay) {
                    state.activeAnimationIds.push(requestAnimationFrame(tick));
                    return;
                  }

                  const phase = phases[phaseIdx];
                  if (!phase) return;

                  const elapsed = now - phaseStart;
                  const progress = Math.min(1, elapsed / phase.duration);

                  if (phase.kind === "forward") {
                    dot.setAttribute("fill", phase.delivered ? "#1f1f1f" : "#b6ab9c");
                    dot.setAttribute("stroke", phase.delivered ? "#b9c5cf" : "#1f1f1f");
                    dot.setAttribute("stroke-dasharray", "none");
                    box.setAttribute("fill", phase.delivered ? "#38bdf8" : "#f97316");
                    const totalSegs = phase.coords.length - 1;
                    const scaled = progress * totalSegs;
                    const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
                    const localT = scaled - segIdx;
                    const [x1, y1] = phase.coords[segIdx];
                    const [x2, y2] = phase.coords[segIdx + 1];
                    const effectiveT = !phase.delivered && segIdx === totalSegs - 1 ? localT * 0.55 : localT;
                    const cx = x1 + (x2 - x1) * effectiveT;
                    const cy = y1 + (y2 - y1) * effectiveT;
                    dot.setAttribute("cx", String(cx));
                    dot.setAttribute("cy", String(cy));
                    dot.setAttribute("opacity", "1");
                    sprite.setAttribute("transform", `translate(${cx}, ${cy})`);
                    sprite.setAttribute("opacity", "1");

                    if (progress >= 1) {
                      if (phase.delivered) {
                        spawnBurst(layer, cx, cy, "#b9c5cf");
                        spawnBurst(layer, cx, cy, "#4ade80");
                        if (window.GameAudio) window.GameAudio.packetOk();
                        dot.setAttribute("opacity", "0.28");
                        sprite.setAttribute("opacity", "0.2");
                      } else {
                        spawnBurst(layer, cx, cy, "#1f1f1f");
                        spawnDropStarburst(
                          layer,
                          cx,
                          cy,
                          phaseIdx < phases.length - 1 ? "LOST - ARQ Retry!" : "DROPPED"
                        );
                        if (window.GameAudio) window.GameAudio.packetDrop();
                        if (phase.reason === "node_down" && phase.droppedAt) {
                          const [, failedNode] = phase.droppedAt.split(" -> ");
                          if (failedNode) markNodeOfflineSvg(failedNode.trim());
                        }
                      }
                    }
                  } else {
                    // ARQ bounce-back sprite returns to Source before retry
                    if (!triggeredBounceSfx) {
                      triggeredBounceSfx = true;
                      if (window.GameAudio) window.GameAudio.retransmit();
                    }
                    const cx = phase.from[0] + (phase.to[0] - phase.from[0]) * progress;
                    const cy = phase.from[1] + (phase.to[1] - phase.from[1]) * progress;
                    dot.setAttribute("cx", String(cx));
                    dot.setAttribute("cy", String(cy));
                    dot.setAttribute("fill", "#fdfefe");
                    dot.setAttribute("stroke", "#1f1f1f");
                    dot.setAttribute("stroke-dasharray", "2 2");
                    dot.setAttribute("opacity", "0.95");
                    box.setAttribute("fill", "#fde047");
                    sprite.setAttribute("transform", `translate(${cx}, ${cy})`);
                    sprite.setAttribute("opacity", "0.95");
                  }

                  if (progress < 1) {
                    state.activeAnimationIds.push(requestAnimationFrame(tick));
                  } else if (phaseIdx + 1 < phases.length) {
                    phaseIdx += 1;
                    phaseStart = now;
                    triggeredBounceSfx = false;
                    state.activeAnimationIds.push(requestAnimationFrame(tick));
                  } else if (!pkt.delivered) {
                    dot.setAttribute("opacity", "0.7");
                    sprite.setAttribute("opacity", "0.75");
                  }
                }

                state.activeAnimationIds.push(requestAnimationFrame(tick));
              });

              return reduced ? 0 : maxEndMs;
            }

  async function renderResults(data, chosenGroup) {
              clearAnimations();
              state.lastResult = data;
              const { key_exchange: kx, encryption: enc, metrics, packets, decryption, topology } = data;

              els.kxStageHeading.textContent = `Key Exchange In Progress (DH ${chosenGroup}-bit)`;
              els.dhStatusBadge.textContent = "Exchanging Keys…";
              els.dhStatusBadge.className = "status-pill status-slate";
              els.dhStatusBadge.className = "arena-badge";

              setCopyable(els.srcPriv, kx.source_private_hex);
              setCopyable(els.srcPub, kx.source_public_hex);
              setCopyable(els.srcShared, kx.source_shared_hex);
              setCopyable(els.dhPrime, `${kx.p_hex} (g=${kx.g})`, `p: ${shortHex(kx.p_hex, 12, 8)} | g=${kx.g}`);
              setCopyable(els.aesKey, kx.aes_key_hex);
              setCopyable(
                els.cipherPreview,
                `${enc.nonce_hex}:${enc.ciphertext_hex}`,
                `${shortHex(enc.ciphertext_hex, 14, 10)} (${enc.wire_bytes} B)`
              );
              setCopyable(els.dstPriv, kx.dest_private_hex);
              setCopyable(els.dstPub, kx.dest_public_hex);
              setCopyable(els.dstShared, kx.dest_shared_hex);

              els.metricPdr.textContent = `${metrics.delivery_rate_pct}%`;
              els.metricLossSub.textContent = `Packet loss: ${metrics.loss_rate_pct}%`;
              els.metricPackets.textContent = `${metrics.delivered_packets} / ${metrics.total_packets}`;
              els.metricRetrySub.textContent = `Retransmissions: ${metrics.retransmissions}`;
              els.metricLossSub.textContent = els.retransmitToggle.checked ? "ARQ Active" : `Loss: ${metrics.loss_rate_pct}%`;
              els.metricPackets.textContent = `${metrics.retransmissions} retries`;
              els.metricRetrySub.textContent = `${metrics.delivered_packets}/${metrics.total_packets} delivered`;
              els.metricLatency.textContent = `${metrics.avg_latency_ms} ms`;
              els.metricBytesSub.textContent = `${metrics.plaintext_bytes} B -> ${metrics.encrypted_bytes} B`;
              els.metricDecrypt.textContent = decryption.verified ? "Verified" : "Failed";
              els.metricBytesSub.textContent = `Wire: ${metrics.plaintext_bytes} B → ${metrics.encrypted_bytes} B`;
              els.metricDecrypt.textContent = decryption.verified ? "100% OK" : "FAILED";
              els.decryptBadgeText.textContent = decryption.verified ? "AES-256-GCM Verified" : "Integrity Broken";
              els.hudIntegrityCard.classList.toggle("hud-card-green", decryption.verified);
              els.hudIntegrityCard.classList.toggle("hud-card-red", !decryption.verified);
              els.metricGroupSub.textContent = kx.group_label;

              els.decryptBadge.textContent = decryption.verified ? "Integrity OK" : "Corrupted / Incomplete";
              els.decryptBadge.className = `status-pill ${decryption.verified ? "status-slate" : "status-warn"
                }`;
              els.decryptBadge.className = `status-pill ${decryption.verified ? "status-slate" : "status-warn"}`;
              els.decryptedOutput.textContent = decryption.output;

              const logLines = [
                `0.00s: Alice & Bob generated DH ${chosenGroup}-bit keys.`,
                `0.24s: ${kx.secrets_match ? "Shared secret established. AES-256-GCM key derived." : "Secret mismatch!"}`,
                `0.48s: Routing ${metrics.total_packets} encrypted packets via ${els.routingSelect.value} (${els.packetSizeSelect.value}B)...`,
              ];
              const dropped = packets.filter((p) => !p.delivered);
              const retried = packets.filter((p) => p.attempts > 1);
              if (retried.length) {
                logLines.push(`0.72s: ARQ retransmitted ${metrics.retransmissions} dropped attempt(s) across backup paths.`);
              }
              if (dropped.length) {
                logLines.push(`0.96s: Warning — ${dropped.length} packet(s) dropped at ${dropped[0].dropped_at}.`);
              } else {
                logLines.push(`0.96s: All ${metrics.total_packets} packets delivered! Avg latency ${metrics.avg_latency_ms} ms.`);
              }
              appendEventLog(logLines);

              els.packetTableBody.innerHTML = packets
                .map(
                  (p) => `
      <tr>
        <td>#${p.seq}</td>
        <td>${p.size_bytes} B</td>
        <td>${p.route.join(" → ")}</td>
        <td>${p.attempts}</td>
        <td>${p.latency_ms} ms</td>
        <td><code>${shortHex(p.payload_hex, 12, 8)}</code></td>
        <td><code>${shortHex(p.payload_hex, 10, 6)}</code></td>
        <td>
          <span class="status-pill ${p.delivered ? "status-slate" : "status-warn"}">
            ${p.delivered ? "Delivered" : `Dropped (${p.dropped_at})`}
          </span>
        </td>
      </tr>`
                )
                .join("");

              // Draw idle topology first while handshake animates
              renderTopology(topology, [], state.activeContext);
              await animateHandshake(kx);

              // Guard against user switching modes mid-handshake
              if (state.lastResult !== data) return;

              els.dhStatusBadge.textContent = kx.secrets_match
                ? "Shared Secret Matched"
                : "Secret Mismatch";
              els.dhStatusBadge.className = `status-pill ${kx.secrets_match ? "status-slate" : "status-warn"
                }`;
              els.kxStageHeading.textContent = `Key Exchange Complete (DH ${chosenGroup}-bit)`;
              els.dhStatusBadge.textContent = kx.secrets_match ? "Shared Secret Verified" : "Secret Mismatch";
              els.dhStatusBadge.className = `arena-badge ${kx.secrets_match ? "badge-ok" : "badge-bad"}`;

              const pktDuration = renderTopology(topology, packets, state.activeContext);

              if (state.mode === "mission" && state.activeMission) {
                const missionSnapshot = state.activeMission;
                const outcome = evaluateMission(missionSnapshot, data, chosenGroup);
                els.hudPdr.textContent = `${metrics.delivery_rate_pct}%`;
                els.hudLatency.textContent = `${metrics.avg_latency_ms} ms`;
                els.hudRetries.textContent = String(metrics.retransmissions);
                els.hudStars.textContent = starString(outcome.stars);
                els.hudStarTarget.textContent = `${outcome.stars}/3 ★`;

                const modalDelay = prefersReducedMotion() ? 50 : pktDuration + 320;
                const modalDelay = prefersReducedMotion() ? 60 : pktDuration + 320;
                const timerId = window.setTimeout(() => {
                  if (state.mode === "mission" && state.activeMission === missionSnapshot) {
                    openResultModal(missionSnapshot, outcome);
                  }
                }, modalDelay);
                state.activeTimers.push(timerId);
              }
            }

  async function runSimulation() {
              const message = els.messageInput.value.trim();
              if (!message) {
                showToast("Enter a message first");
                showToast("Enter a payload message first");
                els.messageInput.focus();
                return;
              }

              const chosenGroup = els.groupSelect.value;
              const isMission = state.mode === "mission" && state.activeMission;
              const payload = {
                message,
                dh_group: chosenGroup,
                packet_size: Number(els.packetSizeSelect.value),
                loss_probability: isMission
                  ? state.activeMission.config.loss_probability
                  : Number(els.lossSlider.value) / 100,
                routing_mode: els.routingSelect.value,
                retransmit: els.retransmitToggle.checked,
              };

              if (isMission) {
                payload.link_loss_overrides = state.activeMission.config.link_loss_overrides || {};
                payload.node_down = state.activeMission.config.node_down || null;
                payload.seed = state.activeMission.config.seed;
              }

              els.runBtn.disabled = true;
              els.runBtn.textContent = isMission ? "Transmitting…" : "Simulating…";
              els.runBtn.textContent = "TRANSMITTING…";

              try {
                const response = await fetch("/api/simulate", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                if (!response.ok) {
                  throw new Error(`HTTP ${response.status}`);
                }
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                renderResults(data, chosenGroup);
              } catch (err) {
                showToast(`Simulation error: ${err.message}`);
              } finally {
                els.runBtn.disabled = false;
                els.runBtn.textContent = isMission ? "Launch Mission" : "Run Simulation";
                els.runBtn.textContent = "INITIATE TRANSMISSION";
              }
            }

  // Event bindings
  document.querySelectorAll(".copyable").forEach((node) => {
              node.addEventListener("click", async () => {
                const value = node.dataset.fullValue;
                if (!value) return;
                try {
                  await navigator.clipboard.writeText(value);
                  showToast("Copied full value");
                } catch {
                  showToast("Copy unavailable");
                }
              });
            });

          els.pktMinusBtn.addEventListener("click", () => stepPacketSize(-1));
          els.pktPlusBtn.addEventListener("click", () => stepPacketSize(1));
          els.packetSizeSelect.addEventListener("change", syncStepperButtons);

          els.lossSlider.addEventListener("input", () => {
            els.lossValue.textContent = `${els.lossSlider.value}%`;
          });

          els.retransmitToggle.addEventListener("change", () => {
            els.retransmitLabel.textContent = els.retransmitToggle.checked
              ? "On (Auto-Retry)"
              : "Off (Unreliable)";
            els.retransmitLabel.textContent = els.retransmitToggle.checked ? "ON" : "OFF";
          });

          async function replayFlow() {
            if (!state.lastResult) return;
            clearAnimations();
            renderTopology(state.lastResult.topology, [], state.activeContext);
            await animateHandshake(state.lastResult.key_exchange);
            if (!state.lastResult) return;
            renderTopology(state.lastResult.topology, state.lastResult.packets, state.activeContext);
          }

          els.runBtn.addEventListener("click", runSimulation);
          els.replayBtn.addEventListener("click", replayFlow);

          els.tabMission.addEventListener("click", () => setMode("mission"));
          els.tabAttacker.addEventListener("click", () => setMode("attacker"));
          els.tabSandbox.addEventListener("click", () => setMode("sandbox"));

          els.heroPlayBtn.addEventListener("click", () => {
            setMode("mission");
            showLevelSelect();
          });
          els.heroSandboxBtn.addEventListener("click", () => setMode("sandbox"));

          els.soundToggleBtn.addEventListener("click", () => {
            if (window.GameAudio) window.GameAudio.toggleMute();
            updateSoundBtn();
          });

          els.hudHintBtn.addEventListener("click", () => {
            if (state.activeMission) showToast(state.activeMission.hint);
          });
          els.hudLevelsBtn.addEventListener("click", showLevelSelect);
          els.backToMissionBtn.addEventListener("click", () => setMode("mission"));

          els.resetProgressBtn.addEventListener("click", () => {
            state.progress = { missions: {} };
            saveProgress();
            renderLevelSelect();
            renderQuickLevelStrip();
            showToast("Mission progress cleared");
          });

          els.modalCloseBtn.addEventListener("click", closeModal);
          els.modalRetryBtn.addEventListener("click", () => {
            closeModal();
            runSimulation();
          });
          els.modalReplayBtn.addEventListener("click", () => {
            closeModal();
            replayFlow();
          });
          els.resultModal.addEventListener("click", (e) => {
            if (e.target === els.resultModal) closeModal();
          });
          document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !els.resultModal.classList.contains("hidden")) {
              closeModal();
            }
          });

          // Expose internal state helpers for Attacker Mode extension cleanly.
          window.__dhGame = {
            els,
            state,
            shortHex,
            showToast,
            setCopyable,
            prefersReducedMotion,
          };

          async function init() {
            updateSoundBtn();
            try {
              const resp = await fetch("/api/levels");
              if (resp.ok) {
                state.levels = await resp.json();
              }
            } catch {
              showToast("Failed to load level definitions");
            }
            updateTotalStars();
            updateHeaderScoreboard();
            setMode("mission");
          }

          init();
        })();
