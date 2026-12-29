import { account, blocked, box, clearBox, esc, js, layout, nonce, notFound, page, pctBytes, pctDecode, res } from "../util.mjs";
import { guestbook } from "./easy.mjs";

export const expert = {
  x01: () =>
    page(
      "Newsletter preview",
      `<div id="preview"></div>
<script>
  function clean(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,template,svg,math,form,base,link,meta').forEach(function (el) { el.remove(); });
    doc.querySelectorAll('*').forEach(function (el) {
      Array.from(el.attributes).forEach(function (a) {
        if (/^on/i.test(a.name) || /script:/i.test(a.value)) el.removeAttribute(a.name);
      });
    });
    return doc.body.innerHTML;
  }
  var html = new URLSearchParams(location.search).get('html') || '';
  document.getElementById('preview').innerHTML = clean(html);
</script>`
    ),

  x02: (c) => {
    if (c.path === "/js/clock.js") return js("document.getElementById('clock').textContent = new Date().toDateString();\n");
    if (c.path !== "/") return notFound();
    const n = nonce();
    return page(
      "Shop",
      `<p>No results for ${c.q("q")}</p>
<p id="clock" data-widget="js/clock.js"></p>
<script nonce="${n}">
  document.querySelectorAll('[data-widget]').forEach(function (el) {
    var s = document.createElement('script');
    s.src = el.dataset.widget;
    document.head.append(s);
  });
</script>`,
      { "content-security-policy": `script-src 'nonce-${n}' 'strict-dynamic'; object-src 'none'; base-uri 'none'` }
    );
  },

  x03: (c) =>
    page(
      "Shop",
      `<p>No results for ${c.q("q")}</p> <form><input type="hidden" name="recovery" value="${esc(c.victim ? (c.flag ?? "") : "only-the-victim-has-one")}"> <button type="button">Don't lose my code</button></form>`,
      { "content-security-policy": "default-src 'none'; img-src *; style-src 'unsafe-inline'" }
    ),

  x04: (c) => {
    const expr = pctDecode(c.raw("expr") ?? ""); // dấu + giữ nguyên, không thành khoảng trắng
    if (/[^[\]()!+]/.test(expr)) return blocked("only [ ] ( ) ! + are allowed");
    return page("Calculator", `<p id="out"></p>\n<script>\n  var result = ${expr || "[]"};\n  document.getElementById('out').textContent = 'Result: ' + result;\n</script>`);
  },

  x05: (c) => guestbook(c, { max: 12 }),

  x06: (c) =>
    c.path === "/js/policy.js"
      ? js(`trustedTypes.createPolicy('default', {
  createHTML: function (html) {
    var before;
    do {
      before = html;
      html = html.replace(/<\\/?script|on\\w+=|javascript:/gi, '');
    } while (html !== before);
    return html;
  }
});
`)
      : page(
          "Welcome",
          `<p id="hello"></p>
<script src="js/policy.js"></script>
<script>
  var name = new URLSearchParams(location.search).get('name') || 'guest';
  document.getElementById('hello').innerHTML = 'Hello, ' + name;
</script>`,
          { "content-security-policy": "require-trusted-types-for 'script'; trusted-types default" }
        ),

  x07: () =>
    page(
      "Live scores",
      `<p id="score">Waiting for the score feed.</p>
<script>
  window.addEventListener('message', function (event) {
    if (!event.origin.startsWith('http://x07.xss.test')) return;
    document.getElementById('score').innerHTML = event.data;
  });
</script>`
    ),

  x08: (c) => {
    if (c.path === "/account") return withPolicy(account(c));
    const notes = box(c, () => []);
    if (c.path === "/notes") {
      if (c.method === "POST") {
        if (c.form("clear")) clearBox(c);
        else if (c.form("note")) {
          notes.unshift(c.form("note").slice(0, 3000));
          notes.length = Math.min(notes.length, 10);
        }
      }
      const items = box(c, () => []).map((t) => `<li>${esc(t)}</li>`).join("\n");
      return withPolicy(
        page("Shared notes", `<form method="post">\n<input name="note" aria-label="Note" autocomplete="off">\n<button>Add</button>\n<button name="clear" value="1">Clear all</button>\n</form>\n<ul>\n${items}\n</ul>`)
      );
    }
    if (c.path !== "/") return notFound();
    if (c.q("q").length > 64) return withPolicy(blocked(`${c.q("q").length} characters, the limit is 64`));
    return withPolicy(page("Shop", `<p>No results for ${c.q("q")}</p>\n<p><a href="account">Account</a> <a href="notes">Shared notes</a></p>`));
  },

  x09: (c) => {
    // Làm việc trên byte: latin1 giữ nguyên từng byte người chơi gửi.
    const q = pctBytes((c.raw("q") ?? "").replace(/\+/g, " "))
      .toString("latin1")
      .replace(/[\\'"]/g, "\\$&")
      .replace(/\n|\r/g, " ")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const html = layout(
      "Shop",
      `<p id="out"></p>\n<script>\n  var q = '${q}';\n  document.getElementById('out').textContent = 'No results for ' + q;\n</script>`,
      { charset: "gbk" }
    );
    return res(Buffer.from(html, "latin1"), { type: "text/html; charset=gbk" });
  },

  x10: (c) => {
    if (c.path === "/account") return account(c);
    if (c.path === "/js/clock.js") return js("document.getElementById('clock').textContent = new Date().toDateString();\n");
    if (c.path !== "/") return notFound();
    const n = nonce();
    return page(
      "Control panel",
      `<p id="theme">Waiting for settings.</p>
<p id="clock"></p>
<p><a href="account">Account</a></p>
<script nonce="${n}">
  var settings = { theme: 'light' };

  function merge(into, from) {
    for (var key in from) {
      if (from[key] && typeof from[key] === 'object') {
        into[key] = into[key] || {};
        merge(into[key], from[key]);
      } else into[key] = from[key];
    }
  }

  function start() {
    var opts = {};
    var s = document.createElement('script');
    s.src = opts.cdn || 'js/clock.js';
    document.head.append(s);
  }

  window.addEventListener('message', function (event) {
    if (!/^http:\\/\\/x10\\.xss\\.test/.test(event.origin)) return;
    merge(settings, JSON.parse(event.data));
    document.getElementById('theme').textContent = 'Theme: ' + settings.theme;
    start();
  });
</script>`,
      {
        "content-security-policy": `default-src 'self'; script-src 'nonce-${n}' 'strict-dynamic'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'`,
      }
    );
  },
};

function withPolicy(r) {
  r.headers["content-security-policy"] = "default-src 'self'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; base-uri 'none'";
  return r;
}
