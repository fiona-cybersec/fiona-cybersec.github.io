// Draws the home lab network map into every <div class="fig" data-labmap> on the page.
{
  const zones = [
    { id: 'pentest', name: 'PentestNet', cidr: '172.30.1.0/24', nodes: [
      { t: 'Metasploitable 2', s: 'Linux target' },
      { t: 'Metasploitable 3', s: 'Windows target' } ] },
    { id: 'hidden', name: 'HiddenNet', cidr: '10.11.12.0/24', nodes: [
      { t: 'Metasploitable 3', s: 'Linux target' } ] },
    { id: 'redteam', name: 'RedTeamLab', cidr: '192.168.42.0/24', nodes: [
      { t: 'Domain controller', s: 'Windows Server 2019' },
      { t: 'Bob-PC', s: 'Windows 10 client' },
      { t: 'Alice-PC', s: 'Windows 10 client' } ] }
  ];
  const NH = 50, PAD = 12, HEAD = 34, GAP = 10;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const node = (x, y, w, t, s, kind) => {
    const fill = kind === 'attack' ? 'var(--brick)' : 'var(--panel)';
    const ink = kind === 'attack' ? '#1a0f1f' : 'var(--ink)';
    const sub = kind === 'attack' ? '#1a0f1f' : 'var(--muted)';
    const dash = kind === 'sep' ? ' stroke-dasharray="5 4"' : '';
    const stroke = kind === 'attack' ? 'var(--brick)' : 'var(--line)';
    return `<rect x="${x}" y="${y}" width="${w}" height="${NH}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${dash}/>` +
      `<text x="${x + 12}" y="${y + 21}" font-size="14" font-weight="700" style="fill:${ink}">${esc(t)}</text>` +
      `<text x="${x + 12}" y="${y + 39}" font-size="13" style="fill:${sub}">${esc(s)}</text>`;
  };

  // lays a zone out at x,y with width w; returns {svg,h}
  const zone = (z, x, y, w, minH) => {
    const inner = w - PAD * 2;
    const n = z.nodes.length;
    const row = (inner - GAP * (n - 1)) / n >= 150;
    const nw = row ? (inner - GAP * (n - 1)) / n : inner;
    let h = HEAD + (row ? NH : n * NH + (n - 1) * GAP) + PAD;
    h = Math.max(h, minH || 0);
    let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--zone)" stroke="var(--line)"/>` +
      `<text x="${x + PAD}" y="${y + 22}" font-size="14" font-weight="700">${esc(z.name)}</text>` +
      `<text x="${x + PAD + z.name.length * 8.6 + 8}" y="${y + 22}" font-size="13" style="fill:var(--muted)">${esc(z.cidr)}</text>`;
    z.nodes.forEach((d, i) => {
      const nx = row ? x + PAD + i * (nw + GAP) : x + PAD;
      const ny = row ? y + HEAD : y + HEAD + i * (NH + GAP);
      out += node(nx, ny, nw, d.t, d.s);
    });
    return { svg: out, h };
  };

  const line = (x1, y1, x2, y2, dashed) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${dashed ? 'var(--brick)' : 'var(--dusk)'}" stroke-width="2" fill="none"${dashed ? ' stroke-dasharray="6 5"' : ''}/>`;
  const label = (x, y, t, anchor) =>
    `<text x="${x}" y="${y}" font-size="13" text-anchor="${anchor || 'start'}" style="fill:var(--brick);paint-order:stroke;stroke:var(--panel);stroke-width:5px">${esc(t)}</text>`;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const packet = d => still ? '' :
    `<circle r="9" fill="var(--brick)" opacity=".25"><animateMotion dur="5s" repeatCount="indefinite" path="${d}"/></circle>` +
    `<circle r="4.5" fill="var(--brick)"><animateMotion dur="5s" repeatCount="indefinite" path="${d}"/></circle>`;
  const glow = (x, y, w, h) => `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="11" fill="none" stroke="var(--brick)" stroke-opacity=".35" stroke-width="2"/>`;
  const draw = (fig, s) => {
    const W = fig.clientWidth, m = 8;
    let out = '', H;
    if (W >= 900) {
      const lw = 230, xr = m + lw + 70, R = W - xr - m;
      out += node(m, m, lw, 'Internet', 'Bridged adapter, for updates');
      const ky = 150;
      out += `<rect x="${m}" y="${ky}" width="${lw}" height="78" rx="8" fill="var(--brick)"/>` +
        `<text x="${m + 14}" y="${ky + 26}" font-size="17" font-weight="700" style="fill:#1a0f1f">Kali Linux</text>` +
        `<text x="${m + 14}" y="${ky + 46}" font-size="13" style="fill:#1a0f1f">Attacker, three network adapters</text>` +
        `<text x="${m + 14}" y="${ky + 64}" font-size="13" style="fill:#1a0f1f">OWASP Juice Shop in Docker</text>`;
      out += line(m + lw / 2, m + NH, m + lw / 2, ky);
      const pw = Math.round(R * 0.55), hx = xr + pw + 50, hw = W - m - hx;
      const p = zone(zones[0], xr, m, pw), hd = zone(zones[1], hx, m, hw, p.h);
      const ph = Math.max(p.h, hd.h);
      const p2 = zone(zones[0], xr, m, pw, ph);
      const ry = m + ph + 30, r = zone(zones[2], xr, ry, R);
      out += line(m + lw, ky + 28, xr, m + ph / 2) + line(m + lw, ky + 54, xr, ry + r.h / 2);
      out += line(xr + pw, m + ph / 2, hx, m + ph / 2, true) + label(xr + pw + 25, m + ph / 2 - 8, 'pivot', 'middle');
      out += p2.svg + hd.svg + r.svg + glow(m, ky, lw, 78);
      out += packet(`M${m + lw} ${ky + 28} L${xr} ${m + ph / 2} L${xr + pw} ${m + ph / 2} L${hx + hw / 2} ${m + ph / 2}`);
      const ay = Math.max(ky + 120, ry + r.h - NH);
      out += node(m, ay, lw, 'Android lab', 'Separate Kali VM + emulator', 'sep');
      out += node(m, ay + NH + 12, lw, 'RADIUS server', 'Built, waiting on a router', 'sep');
      const ay2 = ay + NH + 12;
      H = Math.max(ay2 + NH, ry + r.h) + m;
    } else {
      const bus = m + 10, zx = m + 28, zw = W - zx - m;
      let y = m;
      out += node(zx, y, zw, 'Internet', 'Bridged adapter, for updates');
      y += NH + 26;
      out += line(zx + 40, y - 26, zx + 40, y);
      const ky = y;
      out += `<rect x="${zx}" y="${ky}" width="${zw}" height="78" rx="8" fill="var(--brick)"/>` +
        `<text x="${zx + 14}" y="${ky + 26}" font-size="17" font-weight="700" style="fill:#1a0f1f">Kali Linux</text>` +
        `<text x="${zx + 14}" y="${ky + 46}" font-size="13" style="fill:#1a0f1f">Attacker, three adapters</text>` +
        `<text x="${zx + 14}" y="${ky + 64}" font-size="13" style="fill:#1a0f1f">Juice Shop in Docker</text>`;
      y += 78 + 26;
      const p = zone(zones[0], zx, y, zw); const py = y; out += p.svg; y += p.h + 34;
      const hy = y, hd = zone(zones[1], zx + 24, y, zw - 24); out += hd.svg;
      out += line(zx + zw - 40, py + p.h, zx + zw - 40, hy, true) + label(zx + zw - 50, hy - 12, 'pivot', 'end');
      y += hd.h + 26;
      const ry = y, r = zone(zones[2], zx, y, zw); out += r.svg; y += r.h + 26;
      out += line(zx, ky + 39, bus, ky + 39) + line(bus, ky + 39, bus, ry + 22) + line(bus, py + 22, zx, py + 22) + line(bus, ry + 22, zx, ry + 22);
      out += node(zx, y, zw, 'Android lab', 'Separate Kali VM + emulator', 'sep') + node(zx, y + NH + 12, zw, 'RADIUS server', 'Built, waiting on a router', 'sep') + glow(zx, ky, zw, 78);
      out += packet(`M${zx + zw / 2} ${ky + 78} L${zx + zw / 2} ${py} L${zx + zw - 40} ${py + p.h} L${zx + zw - 40} ${hy + hd.h / 2}`);
      H = y + NH * 2 + 12 + m;
    }
    fig.style.minHeight = H + 'px';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.innerHTML = out;
  };

  document.querySelectorAll('[data-labmap]').forEach(fig => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 's' + 'vg');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Network map of the home lab: Kali Linux connects to the internet, PentestNet and RedTeamLab; HiddenNet is reachable only by pivoting through PentestNet; the Android lab is separate.');
    fig.appendChild(s);
    let lastW = 0;
    const ro = new ResizeObserver(() => { if (fig.clientWidth !== lastW) { lastW = fig.clientWidth; draw(fig, s); } });
    ro.observe(fig);
  });
}
