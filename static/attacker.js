/**
 * Attacker Mode scenarios (Eve passive brute-force & Mallory active MITM).
 * Educational simulation only — demonstrates why prime size and authentication matter.
 */
(() => {
  const game = window.__dhGame;
  if (!game) return;
  const { els, shortHex, showToast, prefersReducedMotion } = game;

  let activeRole = "eve";
  let eveTimerId = null;

  function stopEveAnimation() {
    if (eveTimerId !== null) {
      window.clearInterval(eveTimerId);
      eveTimerId = null;
    }
  }

  function renderAttackerMode(attackerLevels) {
    stopEveAnimation();
    const levels = attackerLevels && attackerLevels.length ? attackerLevels : [];
    if (!levels.length) {
      els.attackerBody.innerHTML = "<p>No attacker scenarios available.</p>";
      return;
    }

    const current = levels.find((l) => l.role === activeRole) || levels[0];
    activeRole = current.role;
    els.attackerHeading.textContent = current.title;

    els.attackerTabs.innerHTML = levels
      .map(
        (l) => `
      <button
        type="button"
        class="mode-pill ${l.role === "eve" ? "mode-navy" : "mode-orange"} ${l.role === activeRole ? "active" : ""}"
        data-role="${l.role}"
      >${l.subtitle}</button>`
      )
      .join("");

    els.attackerTabs.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRole = btn.dataset.role;
        renderAttackerMode(levels);
      });
    });

    if (current.role === "eve") {
      renderEveScenario(current);
    } else {
      renderMalloryScenario(current);
    }
  }

  function renderEveScenario(level) {
    els.attackerBody.innerHTML = `
      <div class="mission-brief">
        <span><strong>${level.subtitle}:</strong> ${level.briefing}</span>
        <span class="status-pill status-slate">Passive Eavesdropper</span>
      </div>

      <div class="attacker-layout">
        <div class="attacker-box">
          <h3>1. Target Channel &amp; Capture</h3>
          <div class="field">
            <label for="eveGroupSelect">Target DH Prime Group</label>
            <select id="eveGroupSelect">
              <option value="64">64-bit Educational (Weak)</option>
              <option value="256" selected>256-bit Standard</option>
              <option value="2048">2048-bit RFC 3526</option>
            </select>
          </div>
          <div class="kv-list">
            <div class="kv">
              <span>Captured Public Modulus (p) &amp; Generator (g)</span>
              <code id="evePrime">—</code>
            </div>
            <div class="kv">
              <span>Captured Source Public Key (A = gᵃ mod p)</span>
              <code id="evePubA">—</code>
            </div>
            <div class="kv">
              <span>Captured Destination Public Key (B = gᵇ mod p)</span>
              <code id="evePubB">—</code>
            </div>
          </div>
          <div>
            <button id="eveAttackBtn" class="toy-btn toy-btn-coral btn-sm" type="button">
              Capture Wire &amp; Brute-Force
            </button>
          </div>
        </div>

        <div class="attacker-box">
          <div class="box-title">
            <h3>2. Simulated Discrete-Log Search</h3>
            <span id="eveStatusPill" class="status-pill">Idle</span>
          </div>
          <div class="progress-track" aria-label="Brute-force progress">
            <div id="eveProgressBar" class="progress-fill"></div>
          </div>
          <pre id="eveLog" class="console-log">Select a DH prime group and launch Eve's simulated search.</pre>
          <div class="lesson-callout">
            <strong>Takeaway:</strong> ${level.lesson}
          </div>
        </div>
      </div>
    `;

    const groupSel = document.getElementById("eveGroupSelect");
    const attackBtn = document.getElementById("eveAttackBtn");
    const primeEl = document.getElementById("evePrime");
    const pubAEl = document.getElementById("evePubA");
    const pubBEl = document.getElementById("evePubB");
    const statusPill = document.getElementById("eveStatusPill");
    const progressBar = document.getElementById("eveProgressBar");
    const logEl = document.getElementById("eveLog");

    attackBtn.addEventListener("click", async () => {
      stopEveAnimation();
      const group = groupSel.value;
      attackBtn.disabled = true;
      statusPill.textContent = "Capturing…";
      statusPill.className = "status-pill status-slate";
      progressBar.style.width = "0%";

      try {
        const resp = await fetch("/api/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: level.message,
            dh_group: group,
            packet_size: 32,
            loss_probability: 0.0,
            routing_mode: "shortest",
            retransmit: false,
          }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const kx = data.key_exchange;

        primeEl.textContent = `p: ${shortHex(kx.p_hex, 12, 8)} | g=${kx.g}`;
        pubAEl.textContent = shortHex(kx.source_public_hex, 16, 10);
        pubBEl.textContent = shortHex(kx.dest_public_hex, 16, 10);

        const crackable = group === "64";
        const complexityNote =
          group === "64"
            ? "O(2^32) BSGS steps — feasible in educational attack range"
            : group === "256"
              ? "O(2^128) steps — astronomically infeasible"
              : "O(2^1024) / GNFS — computationally infeasible";

        const lines = [
          `[+] Tapped public wire (${kx.group_label})`,
          `[+] Known: p, g=${kx.g}, A=${shortHex(kx.source_public_hex, 8, 6)}, B=${shortHex(kx.dest_public_hex, 8, 6)}`,
          `[*] Complexity estimate: ${complexityNote}`,
        ];
        logEl.textContent = lines.join("\n");
        statusPill.textContent = "Searching…";
        if (window.GameAudio) window.GameAudio.keySend();

        const steps = prefersReducedMotion() ? 1 : 14;
        let tick = 0;

        const finishEve = () => {
          stopEveAnimation();
          attackBtn.disabled = false;
          if (crackable) {
            progressBar.style.width = "100%";
            statusPill.textContent = "Secret Cracked!";
            statusPill.className = "status-pill status-warn";
            lines.push(
              `[!] Match found! Recovered private exponent a = ${shortHex(kx.source_private_hex, 10, 6)}`,
              `[!] Computed S = B^a mod p = ${shortHex(kx.source_shared_hex, 12, 8)}`,
              `[!] Derived AES-256 key = ${shortHex(kx.aes_key_hex, 12, 8)}`,
              `[!] Plaintext exposed: "${data.decryption.output}"`
            );
            if (window.GameAudio) window.GameAudio.keyMismatch();
          } else {
            progressBar.style.width = "6%";
            statusPill.textContent = "Attack Failed";
            statusPill.className = "status-pill status-slate";
            lines.push(
              `[-] Tested 10^7 candidate exponents — 0.000000% of search space covered.`,
              `[x] Aborted: ${group}-bit Diffie-Hellman resists exhaustive discrete-log search.`,
              `[✓] Plaintext remains confidential (${data.encryption.wire_bytes} B ciphertext).`
            );
            if (window.GameAudio) window.GameAudio.keyMatch();
          }
          logEl.textContent = lines.join("\n");
          logEl.scrollTop = logEl.scrollHeight;
        };

        if (steps === 1) {
          finishEve();
          return;
        }

        eveTimerId = window.setInterval(() => {
          tick += 1;
          const pct = crackable ? Math.round((tick / steps) * 100) : Math.min(6, tick);
          progressBar.style.width = `${pct}%`;
          const sampleExp = (tick * 2654435761).toString(16).toUpperCase().padStart(8, "0");
          lines.push(`    trying g^0x${sampleExp}... mod p != A`);
          logEl.textContent = lines.join("\n");
          logEl.scrollTop = logEl.scrollHeight;
          if (tick >= steps) {
            finishEve();
          }
        }, 120);
      } catch (err) {
        attackBtn.disabled = false;
        showToast(`Attacker error: ${err.message}`);
      }
    });
  }

  function renderMalloryScenario(level) {
    els.attackerBody.innerHTML = `
      <div class="mission-brief">
        <span><strong>${level.subtitle}:</strong> ${level.briefing}</span>
        <span class="status-pill status-warn">Active MITM</span>
      </div>

      <div class="attacker-layout">
        <div class="attacker-box">
          <h3>1. Wire Interception Controls</h3>
          <p class="metric-sub">
            Compare an unattacked handshake against Mallory substituting her own public key
            <strong>M</strong> for both <strong>A</strong> and <strong>B</strong>.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:0.55rem;">
            <button id="mitmNormalBtn" class="toy-btn toy-btn-blue btn-sm" type="button">
              Run Normal Handshake
            </button>
            <button id="mitmSwapBtn" class="toy-btn toy-btn-coral btn-sm" type="button">
              Intercept &amp; Swap Keys (MITM)
            </button>
          </div>

          <div class="mitm-diagram">
            <div class="mitm-actor">
              <strong>Source</strong>
              <span class="metric-sub">Sends A, expects B</span>
              <code id="mitmSrcKey">S_src: —</code>
            </div>
            <div class="mitm-actor">
              <strong>Mallory</strong>
              <span id="mitmActionLabel" class="metric-sub">Idle</span>
              <code id="mitmMalKey">M: —</code>
            </div>
            <div class="mitm-actor">
              <strong>Destination</strong>
              <span class="metric-sub">Sends B, expects A</span>
              <code id="mitmDstKey">S_dst: —</code>
            </div>
          </div>
        </div>

        <div class="attacker-box">
          <div class="box-title">
            <h3>2. Secret Agreement &amp; AES-GCM Result</h3>
            <span id="mitmStatusPill" class="status-pill">Awaiting Action</span>
          </div>
          <div class="kv-list">
            <div class="kv">
              <span>Source Derived AES Key</span>
              <code id="mitmAesSrc">—</code>
            </div>
            <div class="kv">
              <span>Destination Derived AES Key</span>
              <code id="mitmAesDst">—</code>
            </div>
            <div class="kv">
              <span>Destination AES-256-GCM Verification</span>
              <code id="mitmDecryptOut">—</code>
            </div>
          </div>
          <div class="lesson-callout">
            <strong>Why Authenticated Key Exchange Matters:</strong> ${level.lesson}
          </div>
        </div>
      </div>
    `;

    const normalBtn = document.getElementById("mitmNormalBtn");
    const swapBtn = document.getElementById("mitmSwapBtn");
    const srcKeyEl = document.getElementById("mitmSrcKey");
    const malKeyEl = document.getElementById("mitmMalKey");
    const dstKeyEl = document.getElementById("mitmDstKey");
    const actionLabel = document.getElementById("mitmActionLabel");
    const statusPill = document.getElementById("mitmStatusPill");
    const aesSrcEl = document.getElementById("mitmAesSrc");
    const aesDstEl = document.getElementById("mitmAesDst");
    const decOutEl = document.getElementById("mitmDecryptOut");

    async function runMitm(intercept) {
      normalBtn.disabled = true;
      swapBtn.disabled = true;
      try {
        const resp = await fetch("/api/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: level.message,
            dh_group: "256",
            packet_size: 32,
            loss_probability: 0.0,
            routing_mode: "shortest",
            retransmit: false,
            mitm_intercept: intercept,
          }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const kx = data.key_exchange;

        srcKeyEl.textContent = `S_src: ${shortHex(kx.source_shared_hex, 8, 6)}`;
        dstKeyEl.textContent = `S_dst: ${shortHex(kx.dest_shared_hex, 8, 6)}`;
        malKeyEl.textContent = intercept
          ? `M: ${shortHex(kx.mallory_public_hex, 8, 6)}`
          : "Passive (No Swap)";
        actionLabel.textContent = intercept
          ? "Swapped A↔M & B↔M!"
          : "Channel untouched";

        aesSrcEl.textContent = shortHex(kx.aes_key_hex, 14, 10);
        aesDstEl.textContent = shortHex(kx.dest_aes_key_hex || kx.aes_key_hex, 14, 10);
        decOutEl.textContent = data.decryption.output;

        if (intercept) {
          statusPill.textContent = "Secrets Diverged · GCM Failed";
          statusPill.className = "status-pill status-warn";
          if (window.GameAudio) window.GameAudio.keyMismatch();
        } else {
          statusPill.textContent = "Secrets Matched · GCM OK";
          statusPill.className = "status-pill status-slate";
          if (window.GameAudio) window.GameAudio.keyMatch();
        }
      } catch (err) {
        showToast(`MITM error: ${err.message}`);
      } finally {
        normalBtn.disabled = false;
        swapBtn.disabled = false;
      }
    }

    normalBtn.addEventListener("click", () => runMitm(false));
    swapBtn.addEventListener("click", () => runMitm(true));
  }

  window.renderAttackerMode = renderAttackerMode;
  window.stopAttackerAnimations = stopEveAnimation;
})();
