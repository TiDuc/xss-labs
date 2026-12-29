import { account, blocked, esc, js, nonce, notFound, page, pctDecode } from "../util.mjs";

const TAGS =
  "a|abbr|acronym|address|animate|animatemotion|animatetransform|applet|area|article|aside|audio|b|base|basefont|bdi|bdo|bgsound|big|blink|blockquote|body|br|button|canvas|caption|center|cite|code|col|colgroup|content|data|datalist|dd|del|details|dfn|dialog|dir|div|dl|dt|element|em|embed|fencedframe|fieldset|figcaption|figure|font|footer|form|frame|frameset|geolocation|h1|h2|h3|h4|h5|h6|head|header|hgroup|hr|html|i|iframe|image|img|input|ins|kbd|keygen|label|legend|li|link|listing|main|map|mark|marquee|math|menu|menuitem|meta|meter|nav|nobr|noembed|noframes|noscript|object|ol|optgroup|option|output|p|param|picture|plaintext|portal|pre|progress|q|rb|rp|rt|rtc|ruby|s|samp|script|search|section|select|selectedcontent|set|shadow|slot|small|source|spacer|span|strike|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|time|title|tr|track|tt|u|ul|var|video|wbr|xmp";
const KNOWN_TAG = new RegExp(`<\\/?(${TAGS})(?![\\w-])`, "i");

// Chỉ giữ thẻ định dạng với id/name/href/class; mọi dấu < khác bị escape.
const SAFE_TAG = /<\/?(?:a|b|i|em|strong|p)(?:\s+(?:id|name|href|class)="[^"<>]*")*\s*>/gi;
function allowlist(html) {
  let out = "";
  let last = 0;
  for (const m of html.matchAll(SAFE_TAG)) {
    out += esc(html.slice(last, m.index));
    out += /href="\s*(?:javascript|vbscript)/i.test(m[0].replace(/[\t\n\r]/g, "")) ? "" : m[0];
    last = m.index + m[0].length;
  }
  return out + esc(html.slice(last));
}

export const hard = {
  h01: (c) => {
    const hit = KNOWN_TAG.exec(c.q("q"));
    return hit ? blocked(`the <${hit[1].toLowerCase()}> tag is not allowed`) : page("Shop", `<p>No results for ${c.q("q")}</p>`);
  },

  h02: (c) =>
    c.path === "/js/template.js"
      ? js(`// Tiny template engine: replaces {{ expression }} in text.
function render(root, data) {
  var scope = new Proxy(data, {
    has: function () { return true; }, // hides window: unknown names are undefined
    get: function (t, k) { return k === Symbol.unscopables ? undefined : t[k]; }
  });
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    var node = walker.currentNode;
    node.data = node.data.replace(/\\{\\{(.+?)\\}\\}/g, function (_, code) {
      try { return new Function('scope', 'with (scope) { return (' + code + ') }')(scope); }
      catch (e) { return ''; }
    });
  }
}
`)
      : page(
          "Welcome",
          `<div id="app">
<p>Hello, ${esc(c.q("name"))}</p>
<p>{{ year }} is going well.</p>
</div>
<script src="js/template.js"></script>
<script>render(document.getElementById('app'), { name: 'guest', year: 2026 });</script>`
        ),

  h03: () =>
    page(
      "Live scores",
      `<p id="score">Waiting for the score feed.</p>
<script>
  window.addEventListener('message', function (event) {
    document.getElementById('score').innerHTML = event.data;
  });
</script>`
    ),

  h04: (c) => {
    if (c.path === "/js/app.js") return js("document.getElementById('status').textContent = 'Catalogue loaded.';\n");
    if (c.path !== "/") return notFound();
    const n = nonce();
    return page(
      "Shop",
      `<p>No results for ${c.q("q")}</p>
<p id="status"></p>
<script nonce="${n}" src="js/app.js"></script>`,
      { "content-security-policy": `script-src 'nonce-${n}'; object-src 'none'` }
    );
  },

  h05: (c) => {
    if (c.path === "/js/app.js") return js("function show(d) { document.getElementById('hi').textContent = d.message; }\n");
    if (c.path === "/api/greet") return js(`${c.q("callback", "show")}({"message": "Free shipping today"})`);
    if (c.path !== "/") return notFound();
    return page(
      "Shop",
      `<p>No results for ${c.q("q")}</p>
<p id="hi"></p>
<script src="js/app.js"></script>
<script src="api/greet?callback=show"></script>`,
      { "content-security-policy": "script-src 'self'; object-src 'none'; base-uri 'none'" }
    );
  },

  h06: (c) => {
    if (c.path === "/js/badge.js") return js("document.getElementById('badge').textContent = 'Member since 2024';\n");
    if (c.path !== "/") return notFound();
    return page(
      "Profile",
      `<div>${allowlist(c.q("bio"))}</div>
<p id="badge"></p>
<script>
  var badge = window.config || { src: 'js/badge.js' };
  var s = document.createElement('script');
  s.src = badge.src;
  document.body.append(s);
</script>`
    );
  },

  h07: () =>
    page(
      "Dashboard",
      `<div id="banner"></div>
<p id="hello"></p>
<script>
  // user[name]=Linh  becomes  { user: { name: 'Linh' } }
  function parse(query) {
    var out = {};
    new URLSearchParams(query).forEach(function (value, key) {
      var keys = key.split(/[\\[\\]]+/).filter(Boolean);
      var last = keys.pop();
      var at = out;
      keys.forEach(function (k) { at = at[k] = at[k] || {}; });
      at[last] = value;
    });
    return out;
  }

  var params = parse(location.search);
  var opts = {};
  document.getElementById('hello').textContent = 'Hello, ' + ((params.user || {}).name || 'guest');
  if (opts.banner) document.getElementById('banner').innerHTML = opts.banner;
</script>`
    ),

  h08: (c) => {
    if (c.path === "/account") return account(c);
    if (c.path !== "/") return notFound();
    return page("Shop", `<p>No results for ${c.q("q")}</p>\n<p><a href="account">Account</a></p>`);
  },

  h09: (c) => {
    if (/[<>"']/.test(c.q("q"))) return blocked("< > \" and ' are not allowed");
    return page("Shop", `<p>No results for ${pctDecode(c.q("q"))}</p>`);
  },

  h10: (c) => {
    const html = c
      .q("md")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/!\[([^\]"]*)\]\(([^)\s]*)\)/g, '<img alt="$1" src="$2">')
      .replace(/\[([^\]]*)\]\((https?:\/\/[^)\s"]*)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    return page("Note preview", `<div>${html}</div>`);
  },
};
