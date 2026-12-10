/**
 * Frontend controller for Secure Channel: The Game & Diffie-Hellman Simulator.
 */
(() => {
  const STORAGE_KEY = "dh_game_progress_v1";
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const els = {
    heroPlayBtn: document.getElementById("heroPlayBtn"),
    heroSandboxBtn: document.getElementById("heroSandboxBtn"),
    tabMission: document.getElementById("tabMission"),
    tabAttacker: document.getElementById("tabAttacker"),
    tabSandbox: document.getElementById("tabSandbox"),
    totalStarsBadge: document.getElementById("totalStarsBadge"),
    topbarProgressMeta: document.getElementById("topbarProgressMeta"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    pktDecBtn: document.getElementById("pktDecBtn"),
    pktIncBtn: document.getElementById("pktIncBtn"),
    boardLog: document.getElementById("boardLog"),
    eveWatcherNote: document.getElementById("eveWatcherNote"),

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

    levelSelectPanel: document.getElementById("levelSelectPanel"),
    missionGrid: document.getElementById("missionGrid"),
    resetProgressBtn: document.getElementById("resetProgressBtn"),

    attackerPanel: document.getElementById("attackerPanel"),
    attackerHeading: document.getElementById("attackerHeading"),
    attackerTabs: document.getElementById("attackerTabs"),
    attackerBody: document.getElementById("attackerBody"),

    controlsPanel: document.getElementById("controlsPanel"),
    controlsHeading: document.getElementById("controlsHeading"),
    missionBriefBar: document.getElementById("missionBriefBar"),
    dhPanel: document.getElementById("dhPanel"),
    networkPanel: document.getElementById("networkPanel"),

    messageInput: document.getElementById("messageInput"),
    groupSelect: document.getElementById("groupSelect"),
    packetSizeSelect: document.getElementById("packetSizeSelect"),
    routingSelect: document.getElementById("routingSelect"),
    lossSlider: document.getElementById("lossSlider"),
    lossValue: document.getElementById("lossValue"),
    retransmitToggle: document.getElementById("retransmitToggle"),
    retransmitLabel: document.getElementById("retransmitLabel"),
    runBtn: document.getElementById("runBtn"),
    replayBtn: document.getElementById("replayBtn"),

    dhStatusBadge: document.getElementById("dhStatusBadge"),
    wireSourceNode: document.getElementById("wireSourceNode"),
    wireDestNode: document.getElementById("wireDestNode"),
    wireSourceState: document.getElementById("wireSourceState"),
    wireDestState: document.getElementById("wireDestState"),
    wireTokenA: document.getElementById("wireTokenA"),
    wireTokenB: document.getElementById("wireTokenB"),
    wireStageNote: document.getElementById("wireStageNote"),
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

  let state = {
    mode: "mission", // "mission" | "attacker" | "sandbox"
    levels: { missions: [], attacker_levels: [] },
    activeMission: null,
    activeContext: null, // overrides/node_down for current replay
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
      // Ignore storage errors in private mode.
    }
    return { missions: {} };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore storage errors.
    }
  }

  function starString(count) {
    const filled = Math.max(0, Math.min(3, count));
    return "★".repeat(filled) + "☆".repeat(3 - filled);
  }

  function updateTotalStars() {
    const total = state.levels.missions.reduce(
      (sum, m) => sum + (state.progress.missions[m.id]?.stars || 0),
      0
    );
    const completedCount = state.levels.missions.filter(
      (m) => (state.progress.missions[m.id]?.stars || 0) > 0
    ).length;
    const maxStars = state.levels.missions.length * 3 || 15;
    els.totalStarsBadge.textContent = `★ ${total} / ${maxStars}`;
    if (els.topbarProgressMeta) {
      const levelTotal = state.levels.missions.length || 5;
      els.topbarProgressMeta.textContent = state.activeMission
        ? `LEVEL ${state.activeMission.number}: ${state.activeMission.title.toUpperCase()} · PROGRESS: ${completedCount}/${levelTotal}`
        : `PROGRESS: ${completedCount}/${levelTotal} LEVELS`;
    }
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
    els.soundToggleBtn.textContent = muted ? "🔇 Off" : "🔊 On";
    els.soundToggleBtn.setAttribute("aria-pressed", String(muted));
  }

  function syncStepperButtons() {
    if (!els.pktDecBtn || !els.pktIncBtn) return;
    const opts = Array.from(els.packetSizeSelect.options);
    const idx = els.packetSizeSelect.selectedIndex;
    const hasPrev = opts.slice(0, idx).some((o) => !o.disabled);
    const hasNext = opts.slice(idx + 1).some((o) => !o.disabled);
    els.pktDecBtn.disabled = !hasPrev;
    els.pktIncBtn.disabled = !hasNext;
  }

  function stepPacketSize(delta) {
    const opts = Array.from(els.packetSizeSelect.options);
    let idx = els.packetSizeSelect.selectedIndex + delta;
    while (idx >= 0 && idx < opts.length && opts[idx].disabled) {
      idx += delta;
    }
    if (idx >= 0 && idx < opts.length && !opts[idx].disabled) {
      els.packetSizeSelect.selectedIndex = idx;
      syncStepperButtons();
    }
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

  function formatHazardLabel(cfg) {
    if (!cfg) return "";
    const parts = [];
    if (cfg.node_down && cfg.node_down.node) {
      parts.push(`${cfg.node_down.node} fails after Pkt #${cfg.node_down.after_packet}`);
    }
    const overrides = cfg.link_loss_overrides || {};
    Object.entries(overrides).forEach(([edge, prob]) => {
      parts.push(`${edge.replace("|", "–")} ${Math.round(prob * 100)}% loss`);
    });
    return parts.join(" · ");
  }

  function renderLevelSelect() {
    updateTotalStars();
    els.missionGrid.innerHTML = state.levels.missions
      .map((m) => {
        const record = state.progress.missions[m.id] || { stars: 0, bestLatency: null };
        const completed = record.stars > 0;
        const bestText =
          record.bestLatency != null ? `Best: ${record.bestLatency} ms` : "Not attempted";
        return `
          <article class="level-card ${completed ? "completed" : ""}">
            <div>
              <div class="level-card-top">
                <span class="status-pill status-slate">${m.subtitle}</span>
                <span class="star-row" aria-label="${record.stars} of 3 stars">${starString(record.stars)}</span>
              </div>
              <h3>${m.title}</h3>
              <p>${m.briefing}</p>
            </div>
            <div class="level-obj">${m.objective}</div>
            <div class="level-card-foot">
              <span class="metric-sub">${bestText}</span>
              <button class="btn-primary btn-compact play-mission-btn" data-id="${m.id}" type="button">
                ${completed ? "Replay" : "Start"}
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
      els.controlsHeading.textContent = "Player Configuration";
      els.runBtn.textContent = "INITIATE TRANSMISSION";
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
    els.retransmitLabel.textContent = !ctrl.allow_retransmit
      ? "LOCKED"
      : els.retransmitToggle.checked
      ? "ON"
      : "OFF";

    const hazard = formatHazardLabel(mission.config);
    els.missionBriefBar.innerHTML = `
      <div class="obj-head"><strong>⚠ OBJECTIVE CARD</strong></div>
      <p>${mission.objective}</p>
      ${hazard ? `<span class="status-pill status-warn">${hazard}</span>` : ""}
    `;
    els.missionBriefBar.classList.remove("hidden");
    els.controlsHeading.textContent = `LEVEL ${mission.number}: ${mission.title}`;
    els.runBtn.textContent = "INITIATE TRANSMISSION";
    syncStepperButtons();
  }

  function resetSimulationView() {
    clearAnimations();
    els.dhStatusBadge.textContent = "Awaiting Run";
    els.dhStatusBadge.className = "status-pill status-slate";
    [els.srcPriv, els.srcPub, els.srcShared, els.dhPrime, els.aesKey, els.cipherPreview, els.dstPriv, els.dstPub, els.dstShared].forEach(
      (el) => {
        el.textContent = "—";
        delete el.dataset.fullValue;
      }
    );
    els.wireSourceNode.classList.remove("lit", "tampered");
    els.wireDestNode.classList.remove("lit", "tampered");
    els.srcDhCard.classList.remove("lit", "tampered");
    els.dstDhCard.classList.remove("lit", "tampered");
    els.wireSourceState.textContent = "Idle";
    els.wireDestState.textContent = "Idle";
    els.wireStageNote.textContent = "Ready for key exchange";
    els.wireTokenA.style.opacity = "0";
    els.wireTokenB.style.opacity = "0";

    els.metricPdr.textContent = "—";
    els.metricLossSub.textContent = "Loss: —";
    els.metricPackets.textContent = "—";
    els.metricRetrySub.textContent = "Retransmissions: —";
    els.metricLatency.textContent = "—";
    els.metricBytesSub.textContent = "Wire overhead: —";
    els.metricDecrypt.textContent = "—";
    els.metricGroupSub.textContent = "Group: —";
    els.decryptBadge.textContent = "—";
    els.decryptBadge.className = "status-pill";
    els.decryptedOutput.textContent = "Launch the mission to inspect decrypted data.";
    els.packetTableBody.innerHTML = `<tr><td colspan="7" class="empty-cell">No packets transmitted yet.</td></tr>`;
    if (els.boardLog) {
      els.boardLog.textContent = "0.00s: Ready. Configure channel and click INITIATE TRANSMISSION.";
    }
    if (els.eveWatcherNote) {
      els.eveWatcherNote.textContent = "Locked out — observing encrypted payloads";
    }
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

    els.hudLevelBadge.textContent = mission.subtitle;
    els.hudTitle.textContent = mission.title;
    els.hudObjective.textContent = `Objective: ${mission.objective}`;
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
    updateTotalStars();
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
  }

  function showLevelSelect() {
    state.activeMission = null;
    state.activeContext = null;
    closeModal();
    els.missionHud.classList.add("hidden");
    els.controlsPanel.classList.add("hidden");
    els.dhPanel.classList.add("hidden");
    els.networkPanel.classList.add("hidden");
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
      applyControlLocks(null);
      els.lossValue.textContent = `${els.lossSlider.value}%`;
      els.retransmitLabel.textContent = els.retransmitToggle.checked
        ? "ON"
        : "OFF";
      updateTotalStars();
      if (!state.sandboxInitialized) {
        state.sandboxInitialized = true;
        runSimulation();
      }
      return;
    }

    if (nextMode === "attacker") {
      els.levelSelectPanel.classList.add("hidden");
      els.missionHud.classList.add("hidden");
      els.controlsPanel.classList.add("hidden");
      els.dhPanel.classList.add("hidden");
      els.networkPanel.classList.add("hidden");
      els.attackerPanel.classList.remove("hidden");
      if (typeof window.renderAttackerMode === "function") {
        window.renderAttackerMode(state.levels.attacker_levels);
      }
      return;
    }

    // Mission Mode
    els.attackerPanel.classList.add("hidden");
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
    }

    return { passed, stars, checks };
  }

  function openResultModal(mission, outcome) {
    const idx = state.levels.missions.findIndex((m) => m.id === mission.id);
    const nextMission = idx >= 0 && idx + 1 < state.levels.missions.length
      ? state.levels.missions[idx + 1]
      : null;

    els.modalEyebrow.textContent = `Mission ${mission.number} · ${mission.title}`;
    els.modalTitle.textContent = outcome.passed ? "Channel Secured" : "Objective Missed";
    els.modalStars.textContent = starString(outcome.stars);
    els.modalSummary.textContent = outcome.passed
      ? outcome.stars === 3
        ? "Flawless execution — optimal cryptography, routing, and latency budget."
        : "Mission complete! Tweak packet size, routing, or DH group to earn all 3 stars."
      : "The channel did not meet all mission constraints. Inspect the breakdown and retry.";

    els.modalBreakdown.innerHTML = outcome.checks
      .map(
        (c) => `
      <li>
        <span>${c.label}</span>
        <span class="status-pill ${c.ok ? "status-slate" : "status-warn"}">
          ${c.ok ? "Pass" : "Miss"} · ${c.value}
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
    const svg = els.topologySvg;
    svg.innerHTML = "";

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

    // Draw links
    topology.edges.forEach((edge) => {
      const a = topology.nodes[edge.from];
      const b = topology.nodes[edge.to];
      const key = [edge.from, edge.to].sort().join("|");
      const active = usedEdges.has(key);
      const overrideLoss = normalizedOverrides[key];

      svg.appendChild(
        svgEl("line", {
          x1: a[0],
          y1: a[1],
          x2: b[0],
          y2: b[1],
          stroke: overrideLoss ? "#ffb800" : active ? "#00f0ff" : "#2a3b5c",
          "stroke-width": overrideLoss ? 3 : active ? 2.4 : 1.3,
          "stroke-dasharray": overrideLoss ? "6 4" : active ? "none" : "4 4",
          "stroke-opacity": overrideLoss ? 0.95 : active ? 0.78 : 0.55,
        })
      );

      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2 - 6;
      const label = svgEl("text", {
        x: mx,
        y: my,
        "text-anchor": "middle",
        fill: overrideLoss ? "#ffb800" : "#8da2c0",
        "font-size": 10,
        "font-weight": overrideLoss ? 600 : 400,
        "font-family": "JetBrains Mono, monospace",
      });
      label.textContent = overrideLoss
        ? `${edge.latency_ms}ms (${Math.round(overrideLoss * 100)}% loss)`
        : `${edge.latency_ms}ms`;
      svg.appendChild(label);
    });

    const packetLayer = svgEl("g", { id: "packetLayer" });
    svg.appendChild(packetLayer);

    // Draw 2D tactical game nodes above packet layer
    Object.entries(topology.nodes).forEach(([name, [x, y]]) => {
      const isEndpoint = name === "Source" || name === "Destination";
      const isDownTarget = downNode === name;
      const g = svgEl("g", { id: `topoNode_${name}`, class: "topo-node" });

      if (isEndpoint) {
        const isAlice = name === "Source";
        const accent = isAlice ? "#00f0ff" : "#39ff14";
        g.appendChild(
          svgEl("circle", {
            cx: x,
            cy: y,
            r: 23,
            fill: "#0d1726",
            stroke: accent,
            "stroke-width": 2.8,
          })
        );
        // 2D character silhouette / face
        g.appendChild(
          svgEl("path", {
            d: isAlice
              ? `M${x - 10} ${y - 2}c0-6 4.5-10 10-10s10 4 10 10`
              : `M${x - 9} ${y - 3}c0-5 4-8 9-8s9 3 9 8z`,
            fill: isAlice ? "#c25e3e" : "#00a8ff",
          })
        );
        g.appendChild(
          svgEl("circle", {
            cx: x,
            cy: y + 1,
            r: 7.5,
            fill: "#ffd2b3",
          })
        );
        g.appendChild(svgEl("circle", { cx: x - 2.6, cy: y, r: 1.3, fill: "#0b0f1a" }));
        g.appendChild(svgEl("circle", { cx: x + 2.6, cy: y, r: 1.3, fill: "#0b0f1a" }));
        g.appendChild(
          svgEl("path", {
            d: `M${x - 2.5} ${y + 3.8}q2.5 2 5 0`,
            fill: "none",
            stroke: "#0b0f1a",
            "stroke-width": 1.3,
            "stroke-linecap": "round",
          })
        );
        const lbl = svgEl("text", {
          x,
          y: y + 36,
          "text-anchor": "middle",
          fill: accent,
          "font-size": 10.5,
          "font-weight": 700,
          "font-family": "Space Grotesk, sans-serif",
        });
        lbl.textContent = isAlice ? "ALICE (Origin)" : "BOB (Dest)";
        g.appendChild(lbl);
      } else {
        // 2D Router puck with antennas + LED ports
        const fill = isDownTarget ? "#3a1424" : "#16263d";
        const stroke = isDownTarget ? "#ff2a6d" : "#00f0ff";
        g.appendChild(
          svgEl("line", { x1: x - 9, y1: y - 10, x2: x - 12, y2: y - 22, stroke, "stroke-width": 2.2, "stroke-linecap": "round" })
        );
        g.appendChild(
          svgEl("line", { x1: x + 9, y1: y - 10, x2: x + 12, y2: y - 22, stroke, "stroke-width": 2.2, "stroke-linecap": "round" })
        );
        g.appendChild(svgEl("circle", { cx: x - 12, cy: y - 22, r: 2.2, fill: stroke }));
        g.appendChild(svgEl("circle", { cx: x + 12, cy: y - 22, r: 2.2, fill: stroke }));
        g.appendChild(
          svgEl("ellipse", {
            cx: x,
            cy: y + 5,
            rx: 19,
            ry: 10,
            fill: "#0b0f1a",
            stroke,
            "stroke-width": 2,
          })
        );
        g.appendChild(
          svgEl("ellipse", {
            class: "router-top",
            cx: x,
            cy: y - 1,
            rx: 19,
            ry: 10,
            fill,
            stroke,
            "stroke-width": 2.2,
            "stroke-dasharray": isDownTarget ? "3 2" : "none",
          })
        );
        g.appendChild(
          svgEl("circle", { cx: x - 7, cy: y + 6, r: 1.8, fill: isDownTarget ? "#ff2a6d" : "#39ff14" })
        );
        g.appendChild(
          svgEl("circle", { cx: x, cy: y + 7, r: 1.8, fill: isDownTarget ? "#ff2a6d" : "#00f0ff" })
        );
        const lbl = svgEl("text", {
          x,
          y: y + 2,
          "text-anchor": "middle",
          fill: "#e8f1ff",
          "font-size": 10,
          "font-weight": 700,
          "font-family": "JetBrains Mono, monospace",
        });
        lbl.textContent = name;
        g.appendChild(lbl);
      }

      svg.appendChild(g);
    });

    if (packets.length) {
      return animatePackets(topology.nodes, packets, packetLayer, simConfig);
    }
    return 0;
  }

  function spawnBurst(layer, x, y, color = "#ff2a6d", isDrop = false) {
    const ring = svgEl("circle", {
      cx: x,
      cy: y,
      r: 5,
      fill: isDrop ? "rgba(255, 42, 109, 0.25)" : "none",
      stroke: color,
      "stroke-width": 2.4,
      opacity: 0.95,
    });
    layer.appendChild(ring);
    let tag = null;
    if (isDrop) {
      tag = svgEl("text", {
        x,
        y: y - 14,
        "text-anchor": "middle",
        fill: "#ff2a6d",
        "font-size": 9,
        "font-weight": 700,
        "font-family": "JetBrains Mono, monospace",
      });
      tag.textContent = "💥 DROP";
      layer.appendChild(tag);
    }
    const t0 = performance.now();
    const dur = 500;
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      ring.setAttribute("r", String(5 + p * 16));
      ring.setAttribute("opacity", String(0.95 * (1 - p)));
      if (tag) tag.setAttribute("opacity", String(1 - p));
      if (p < 1) {
        state.activeAnimationIds.push(requestAnimationFrame(step));
      } else {
        ring.remove();
        if (tag) tag.remove();
      }
    }
    state.activeAnimationIds.push(requestAnimationFrame(step));
  }

  function markNodeOfflineSvg(nodeName) {
    const node = document.getElementById(`topoNode_${nodeName}`);
    if (!node) return;
    node.setAttribute("opacity", "0.52");
    const top = node.querySelector(".router-top");
    if (top) {
      top.setAttribute("fill", "#3a1424");
      top.setAttribute("stroke", "#ff2a6d");
      top.setAttribute("stroke-dasharray", "3 3");
    }
  }

  function animateHandshake(kx) {
    const reduced = prefersReducedMotion();
    els.wireSourceNode.classList.remove("lit", "tampered");
    els.wireDestNode.classList.remove("lit", "tampered");
    els.srcDhCard.classList.remove("lit", "tampered");
    els.dstDhCard.classList.remove("lit", "tampered");

    const finishState = () => {
      const cls = kx.secrets_match ? "lit" : "tampered";
      els.wireSourceNode.classList.add(cls);
      els.wireDestNode.classList.add(cls);
      els.srcDhCard.classList.add(cls);
      els.dstDhCard.classList.add(cls);
      els.wireSourceState.textContent = kx.secrets_match ? "Key Matched" : "Mismatch";
      els.wireDestState.textContent = kx.secrets_match ? "Key Matched" : "Mismatch";
      els.wireStageNote.textContent = kx.secrets_match
        ? "Shared secret verified — AES-256 key active"
        : "Secret mismatch — key exchange compromised";
      els.wireTokenA.style.opacity = "0";
      els.wireTokenB.style.opacity = "0";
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
      if (coords.length < 2) return;

      const forwardDur = Math.max(380, (coords.length - 1) * hopMs);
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

      // 2D glowing packet envelope sprite
      const dot = svgEl("g", {
        transform: `translate(${phases[0].coords[0][0]}, ${phases[0].coords[0][1]})`,
        opacity: reduced ? (pkt.delivered ? 0.45 : 0.9) : 0,
      });
      const envRect = svgEl("rect", {
        x: -7.5,
        y: -5,
        width: 15,
        height: 10,
        rx: 2,
        fill: pkt.delivered ? "#39ff14" : "#ff2a6d",
        stroke: "#0b0f1a",
        "stroke-width": 1.4,
      });
      const envFlap = svgEl("path", {
        d: "M-7 -4 L0 1.5 L7 -4",
        fill: "none",
        stroke: "#0b0f1a",
        "stroke-width": 1.3,
        "stroke-linejoin": "round",
      });
      dot.appendChild(envRect);
      dot.appendChild(envFlap);
      layer.appendChild(dot);

      if (reduced) {
        dot.setAttribute("transform", `translate(${finalPt[0]}, ${finalPt[1]})`);
        if (!pkt.delivered && pkt.dropped_at) {
          const [, nodeB] = pkt.dropped_at.split(" -> ");
          if (pkt.attempt_trace?.some((a) => a.reason === "node_down") && nodeB) {
            markNodeOfflineSvg(nodeB.trim());
          }
        }
        return;
      }

      const delay = index * 240;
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
          envRect.setAttribute("fill", phase.delivered ? "#39ff14" : "#ff2a6d");
          envRect.setAttribute("stroke", phase.delivered ? "#0b0f1a" : "#ffffff");
          envRect.setAttribute("stroke-dasharray", "none");
          const totalSegs = phase.coords.length - 1;
          const scaled = progress * totalSegs;
          const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
          const localT = scaled - segIdx;
          const [x1, y1] = phase.coords[segIdx];
          const [x2, y2] = phase.coords[segIdx + 1];
          const effectiveT = !phase.delivered && segIdx === totalSegs - 1 ? localT * 0.55 : localT;
          const cx = x1 + (x2 - x1) * effectiveT;
          const cy = y1 + (y2 - y1) * effectiveT;
          dot.setAttribute("transform", `translate(${cx}, ${cy})`);
          dot.setAttribute("opacity", "1");

          if (progress >= 1) {
            if (phase.delivered) {
              spawnBurst(layer, cx, cy, "#39ff14", false);
              if (window.GameAudio) window.GameAudio.packetOk();
              dot.setAttribute("opacity", "0.28");
            } else {
              spawnBurst(layer, cx, cy, "#ff2a6d", true);
              if (window.GameAudio) window.GameAudio.packetDrop();
              if (phase.reason === "node_down" && phase.droppedAt) {
                const [, failedNode] = phase.droppedAt.split(" -> ");
                if (failedNode) markNodeOfflineSvg(failedNode.trim());
              }
            }
          }
        } else {
          // ARQ bounce-back envelope returns to Alice before retry
          if (!triggeredBounceSfx) {
            triggeredBounceSfx = true;
            if (window.GameAudio) window.GameAudio.retransmit();
          }
          const cx = phase.from[0] + (phase.to[0] - phase.from[0]) * progress;
          const cy = phase.from[1] + (phase.to[1] - phase.from[1]) * progress;
          dot.setAttribute("transform", `translate(${cx}, ${cy})`);
          envRect.setAttribute("fill", "#ffb800");
          envRect.setAttribute("stroke", "#0b0f1a");
          envRect.setAttribute("stroke-dasharray", "2 2");
          dot.setAttribute("opacity", "0.95");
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

    els.dhStatusBadge.textContent = "Exchanging Keys…";
    els.dhStatusBadge.className = "status-pill status-slate";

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
    els.metricLatency.textContent = `${metrics.avg_latency_ms} ms`;
    els.metricBytesSub.textContent = `${metrics.plaintext_bytes} B -> ${metrics.encrypted_bytes} B`;
    els.metricDecrypt.textContent = decryption.verified ? "Verified" : "Failed";
    els.metricGroupSub.textContent = kx.group_label;

    els.decryptBadge.textContent = decryption.verified ? "Integrity OK" : "Corrupted / Incomplete";
    els.decryptBadge.className = `status-pill ${
      decryption.verified ? "status-slate" : "status-warn"
    }`;
    els.decryptedOutput.textContent = decryption.output;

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
        <td>
          <span class="status-pill ${p.delivered ? "status-slate" : "status-warn"}">
            ${p.delivered ? "Delivered" : `Dropped (${p.dropped_at})`}
          </span>
        </td>
      </tr>`
      )
      .join("");

    if (els.boardLog) {
      els.boardLog.textContent = [
        `0.00s: Alice & Bob generated ${kx.group_label} keys`,
        `0.42s: Exchanging public keys A & B over untrusted channel...`,
      ].join("\n");
    }

    // Draw idle topology first while handshake animates
    renderTopology(topology, [], state.activeContext);
    await animateHandshake(kx);

    // Guard against user switching modes mid-handshake
    if (state.lastResult !== data) return;

    els.dhStatusBadge.textContent = kx.secrets_match
      ? "SHARED SECRET GENERATED"
      : "SECRET MISMATCH";
    els.dhStatusBadge.className = `status-pill ${
      kx.secrets_match ? "status-ok" : "status-warn"
    }`;

    if (els.boardLog) {
      const dropLines = packets
        .filter((p) => !p.delivered || p.attempts > 1)
        .slice(0, 2)
        .map((p) =>
          p.delivered
            ? `0.72s: Packet #${p.seq} recovered via ARQ (${p.attempts} attempts)`
            : `0.72s: Packet #${p.seq} dropped at ${p.dropped_at}`
        );
      els.boardLog.textContent = [
        `0.00s: Alice & Bob generated ${kx.group_label} keys`,
        `0.42s: ${kx.secrets_match ? "Shared secret established. AES-256-GCM key derived." : "Key mismatch detected!"}`,
        `0.55s: Routing ${packets.length} packet(s) (${metrics.delivery_rate_pct}% PDR, ${metrics.avg_latency_ms}ms avg)`,
        ...dropLines,
      ].join("\n");
    }
    if (els.eveWatcherNote) {
      els.eveWatcherNote.textContent = kx.mitm_intercepted
        ? "ACTIVE MITM! Mallory swapped public keys!"
        : "Locked out — observing encrypted payloads";
    }

    const pktDuration = renderTopology(topology, packets, state.activeContext);

    if (state.mode === "mission" && state.activeMission) {
      const missionSnapshot = state.activeMission;
      const outcome = evaluateMission(missionSnapshot, data, chosenGroup);
      els.hudPdr.textContent = `${metrics.delivery_rate_pct}%`;
      els.hudLatency.textContent = `${metrics.avg_latency_ms} ms`;
      els.hudRetries.textContent = String(metrics.retransmissions);
      els.hudStars.textContent = starString(outcome.stars);

      const modalDelay = prefersReducedMotion() ? 50 : pktDuration + 320;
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

    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      renderResults(data, chosenGroup);
    } catch (err) {
      showToast(`Simulation error: ${err.message}`);
    } finally {
      els.runBtn.disabled = false;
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

  els.lossSlider.addEventListener("input", () => {
    els.lossValue.textContent = `${els.lossSlider.value}%`;
  });

  els.retransmitToggle.addEventListener("change", () => {
    els.retransmitLabel.textContent = els.retransmitToggle.checked
      ? "ON"
      : "OFF";
  });

  if (els.pktDecBtn) {
    els.pktDecBtn.addEventListener("click", () => stepPacketSize(-1));
  }
  if (els.pktIncBtn) {
    els.pktIncBtn.addEventListener("click", () => stepPacketSize(1));
  }
  els.packetSizeSelect.addEventListener("change", syncStepperButtons);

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

  els.resetProgressBtn.addEventListener("click", () => {
    state.progress = { missions: {} };
    saveProgress();
    renderLevelSelect();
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
    setMode("mission");
  }

  init();
})();
