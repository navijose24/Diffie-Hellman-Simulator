/**
 * Frontend controller for the Diffie-Hellman Secure Communication & Network Simulator.
 */
(() => {
  const els = {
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
  };

  let lastResult = null;
  let activeAnimationIds = [];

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
    }, 1600);
  }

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
      ? "On (Auto-Retry)"
      : "Off (Unreliable)";
  });

  function clearAnimations() {
    activeAnimationIds.forEach((id) => cancelAnimationFrame(id));
    activeAnimationIds = [];
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function renderTopology(topology, packets) {
    clearAnimations();
    const svg = els.topologySvg;
    svg.innerHTML = "";

    const usedEdges = new Set();
    packets.forEach((pkt) => {
      for (let i = 0; i < pkt.route.length - 1; i++) {
        usedEdges.add([pkt.route[i], pkt.route[i + 1]].sort().join("|"));
      }
    });

    // Draw links
    topology.edges.forEach((edge) => {
      const a = topology.nodes[edge.from];
      const b = topology.nodes[edge.to];
      const key = [edge.from, edge.to].sort().join("|");
      const active = usedEdges.has(key);

      svg.appendChild(
        svgEl("line", {
          x1: a[0],
          y1: a[1],
          x2: b[0],
          y2: b[1],
          stroke: active ? "#1f1f1f" : "#b6ab9c",
          "stroke-width": active ? 2.4 : 1.3,
          "stroke-dasharray": active ? "none" : "4 4",
          "stroke-opacity": active ? 0.78 : 0.55,
        })
      );

      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2 - 6;
      const label = svgEl("text", {
        x: mx,
        y: my,
        "text-anchor": "middle",
        fill: "#7c7265",
        "font-size": 10,
        "font-family": "JetBrains Mono, monospace",
      });
      label.textContent = `${edge.latency_ms}ms`;
      svg.appendChild(label);
    });

    // Layer for animated packets
    const packetLayer = svgEl("g", { id: "packetLayer" });
    svg.appendChild(packetLayer);

    // Draw nodes above packet layer
    Object.entries(topology.nodes).forEach(([name, [x, y]]) => {
      const isEndpoint = name === "Source" || name === "Destination";
      svg.appendChild(
        svgEl("circle", {
          cx: x,
          cy: y,
          r: isEndpoint ? 21 : 17,
          fill: isEndpoint ? "#1f1f1f" : "#fdfefe",
          stroke: isEndpoint ? "#1f1f1f" : "#b9c5cf",
          "stroke-width": isEndpoint ? 2 : 2.5,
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
    });

    animatePackets(topology.nodes, packets, packetLayer);
  }

  function animatePackets(nodes, packets, layer) {
    const startBase = performance.now();
    packets.forEach((pkt, index) => {
      const dropEdge = pkt.dropped_at ? pkt.dropped_at.split(" -> ") : null;
      const maxHopIndex = pkt.delivered
        ? pkt.route.length - 1
        : Math.max(
            1,
            pkt.route.findIndex(
              (n, i) => dropEdge && n === dropEdge[0] && pkt.route[i + 1] === dropEdge[1]
            ) + 1
          );

      const coords = pkt.route.slice(0, maxHopIndex + 1).map((name) => nodes[name]);
      if (coords.length < 2) return;

      const dot = svgEl("circle", {
        r: 5.5,
        cx: coords[0][0],
        cy: coords[0][1],
        fill: pkt.delivered ? "#1f1f1f" : "#b6ab9c",
        stroke: pkt.delivered ? "#b9c5cf" : "#1f1f1f",
        "stroke-width": 1.6,
        opacity: 0,
      });
      layer.appendChild(dot);

      const delay = index * 180;
      const duration = Math.max(850, coords.length * 360);

      function tick(now) {
        const elapsed = now - startBase - delay;
        if (elapsed < 0) {
          activeAnimationIds.push(requestAnimationFrame(tick));
          return;
        }
        const progress = Math.min(1, elapsed / duration);
        const totalSegs = coords.length - 1;
        const scaled = progress * totalSegs;
        const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
        const localT = scaled - segIdx;

        const [x1, y1] = coords[segIdx];
        const [x2, y2] = coords[segIdx + 1];
        // Stop dropped packets mid-link on their final failing hop
        const effectiveT = !pkt.delivered && segIdx === totalSegs - 1 ? localT * 0.55 : localT;
        dot.setAttribute("cx", String(x1 + (x2 - x1) * effectiveT));
        dot.setAttribute("cy", String(y1 + (y2 - y1) * effectiveT));
        dot.setAttribute("opacity", progress < 1 ? "1" : pkt.delivered ? "0.25" : "0.85");

        if (progress < 1) {
          activeAnimationIds.push(requestAnimationFrame(tick));
        }
      }

      activeAnimationIds.push(requestAnimationFrame(tick));
    });
  }

  function renderResults(data) {
    lastResult = data;
    const { key_exchange: kx, encryption: enc, metrics, packets, decryption, topology } = data;

    els.dhStatusBadge.textContent = kx.secrets_match
      ? "Shared Secret Matched"
      : "Secret Mismatch";
    els.dhStatusBadge.className = `status-pill ${
      kx.secrets_match ? "status-slate" : "status-warn"
    }`;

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

    renderTopology(topology, packets);
  }

  async function runSimulation() {
    const message = els.messageInput.value.trim();
    if (!message) {
      showToast("Enter a message first");
      els.messageInput.focus();
      return;
    }

    els.runBtn.disabled = true;
    els.runBtn.textContent = "Simulating…";

    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          dh_group: els.groupSelect.value,
          packet_size: Number(els.packetSizeSelect.value),
          loss_probability: Number(els.lossSlider.value) / 100,
          routing_mode: els.routingSelect.value,
          retransmit: els.retransmitToggle.checked,
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      renderResults(data);
    } catch (err) {
      showToast(`Simulation error: ${err.message}`);
    } finally {
      els.runBtn.disabled = false;
      els.runBtn.textContent = "Run Simulation";
    }
  }

  els.runBtn.addEventListener("click", runSimulation);
  els.replayBtn.addEventListener("click", () => {
    if (lastResult) renderTopology(lastResult.topology, lastResult.packets);
  });

  // Run an initial simulation on load so the page feels immediately alive.
  runSimulation();
})();
