// Local review comments. Active only when the book is served from this machine
// (python3 review_server.py); does nothing on the published site.
// Select text -> click "Comment" -> type -> saved to review-comments.md by the server.
(() => {
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) return;
  const main = document.querySelector("main");
  if (!main) return;

  const css = `
    #rv-btn{position:absolute;z-index:1000;display:none;padding:4px 10px;border:0;border-radius:6px;
      background:#2563eb;color:#fff;font:600 13px system-ui;cursor:pointer;box-shadow:0 2px 6px #0004}
    #rv-box{position:fixed;z-index:1001;right:20px;bottom:20px;width:min(420px,calc(100vw - 40px));
      display:none;padding:12px;border-radius:10px;background:var(--bg);color:var(--fg);
      border:1px solid var(--sidebar-bg);box-shadow:0 6px 24px #0005;font:14px system-ui}
    #rv-box blockquote{margin:0 0 8px;padding:4px 8px;max-height:90px;overflow:auto;font-size:12px;
      border-left:3px solid #2563eb;opacity:.85}
    #rv-box textarea{width:100%;box-sizing:border-box;min-height:90px;font:14px system-ui;padding:6px;
      background:var(--bg);color:var(--fg);border:1px solid var(--sidebar-bg);border-radius:6px}
    #rv-box .row{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
    #rv-box button{padding:5px 12px;border-radius:6px;border:1px solid var(--sidebar-bg);
      background:var(--bg);color:var(--fg);cursor:pointer}
    #rv-box button.primary{background:#2563eb;color:#fff;border-color:#2563eb}
    #rv-count{position:fixed;z-index:999;right:20px;top:60px;padding:4px 10px;border-radius:12px;
      background:#2563eb;color:#fff;font:600 12px system-ui;cursor:pointer}
    #rv-list{position:fixed;z-index:1001;right:20px;top:90px;width:min(420px,calc(100vw - 40px));
      max-height:60vh;overflow:auto;display:none;padding:10px;border-radius:10px;background:var(--bg);
      color:var(--fg);border:1px solid var(--sidebar-bg);box-shadow:0 6px 24px #0005;font:13px system-ui}
    #rv-list .item{border-bottom:1px solid var(--sidebar-bg);padding:6px 0}
    #rv-list .q{opacity:.7;font-style:italic}
    #rv-toast{position:fixed;z-index:1002;left:50%;bottom:24px;transform:translateX(-50%);display:none;
      padding:8px 14px;border-radius:8px;background:#16a34a;color:#fff;font:600 13px system-ui}`;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: css }));

  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; };
  const btn = el('<button id="rv-btn" type="button">💬 Comment</button>');
  const box = el(`<div id="rv-box"><div style="font-weight:600;margin-bottom:6px">Suggest a change</div>
    <blockquote id="rv-quote"></blockquote>
    <textarea id="rv-text" placeholder="What should change? (Ctrl/Cmd+Enter to save)"></textarea>
    <div class="row"><button id="rv-cancel" type="button">Cancel</button>
    <button id="rv-save" class="primary" type="button">Save</button></div></div>`);
  const count = el('<div id="rv-count" title="Comments on this page">💬 0</div>');
  const list = el('<div id="rv-list"></div>');
  const toast = el('<div id="rv-toast"></div>');
  [btn, box, count, list, toast].forEach((n) => document.body.appendChild(n));

  const page = location.pathname.replace(/^\//, "") || "index.html";
  let current = null;

  const headingFor = (node) => {
    let n = node.nodeType === 1 ? node : node.parentElement;
    while (n && n !== main) {
      for (let s = n; s; s = s.previousElementSibling) {
        if (/^H[1-3]$/.test(s.tagName)) return s.textContent.replace(/[▾▸]/g, "").trim();
      }
      n = n.parentElement;
    }
    return document.querySelector("main h1")?.textContent.trim() || "";
  };

  const say = (msg, ok = true) => {
    toast.textContent = msg; toast.style.background = ok ? "#16a34a" : "#dc2626";
    toast.style.display = "block"; setTimeout(() => (toast.style.display = "none"), 2500);
  };

  const refresh = async () => {
    try {
      const r = await fetch(`/__comments?page=${encodeURIComponent(page)}`);
      const items = r.ok ? await r.json() : [];
      count.textContent = `💬 ${items.length}`;
      list.innerHTML = items.length ? items.map((c) => `<div class="item"><div><b>${c.section || ""}</b></div>
        ${c.quote ? `<div class="q">“${c.quote.slice(0, 160).replace(/</g, "&lt;")}”</div>` : ""}
        <div>${c.comment.replace(/</g, "&lt;")}</div></div>`).join("")
        : "<i>No comments on this page yet. Select text, or click here and press C to comment on the whole page.</i>";
    } catch { count.textContent = "💬 server off"; }
  };

  const open = (quote, section) => {
    current = { quote, section };
    box.querySelector("#rv-quote").textContent = quote || "(whole page)";
    box.querySelector("#rv-quote").style.display = "block";
    box.style.display = "block"; btn.style.display = "none";
    box.querySelector("#rv-text").value = ""; box.querySelector("#rv-text").focus();
  };
  const close = () => { box.style.display = "none"; current = null; };

  const save = async () => {
    const comment = box.querySelector("#rv-text").value.trim();
    if (!comment || !current) return close();
    const body = { page, title: document.title, section: current.section, quote: current.quote, comment };
    try {
      const r = await fetch("/__comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(r.status);
      say("Comment saved"); close(); refresh();
    } catch { say("Not saved: start the book with  python3 review_server.py", false); }
  };

  document.addEventListener("mouseup", (e) => {
    if (box.contains(e.target) || e.target === btn) return;
    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";
      if (!text || !main.contains(sel.anchorNode)) { btn.style.display = "none"; return; }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      btn.style.left = `${rect.right + window.scrollX - 90}px`;
      btn.style.top = `${rect.bottom + window.scrollY + 6}px`;
      btn.style.display = "block";
      btn.onclick = () => open(text, headingFor(sel.anchorNode));
    }, 10);
  });
  box.querySelector("#rv-cancel").onclick = close;
  box.querySelector("#rv-save").onclick = save;
  box.querySelector("#rv-text").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
    if (e.key === "Escape") close();
  });
  count.onclick = () => { list.style.display = list.style.display === "block" ? "none" : "block"; };
  document.addEventListener("keydown", (e) => {
    if (list.style.display === "block" && e.key.toLowerCase() === "c" && box.style.display !== "block") {
      e.preventDefault(); list.style.display = "none"; open("", document.querySelector("main h1")?.textContent.trim() || "");
    }
  });
  refresh();
})();
