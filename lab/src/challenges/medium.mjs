import { blocked, box, esc, notFound, page, res } from "../util.mjs";

const noResults = (q) => page("Shop", `<p>No results for ${q}</p>`);

export const medium = {
  m01: (c) => noResults(c.q("q").replace(/<\/?script[^>]*>|on\w+\s*=|javascript:/gi, "")),

  m02: (c) => {
    const hit = /script|on[a-z]+=|javascript:/.exec(c.q("q"));
    return hit ? blocked(`"${hit[0]}" is not allowed`) : noResults(c.q("q"));
  },

  m03: (c) => (/[()]/.test(c.q("q")) ? blocked("parentheses are not allowed") : noResults(c.q("q"))),

  m04: (c) => {
    if (/\s/.test(c.q("q"))) return blocked("whitespace is not allowed");
    if (/<script/i.test(c.q("q"))) return blocked("script tags are not allowed");
    return noResults(c.q("q"));
  },

  m05: (c) => {
    const log = box(c, () => []);
    if (c.path === "/logs") {
      if (!c.victim) return { ...page("Staff only", "<p>You need a staff account to read the logs.</p>"), status: 403 };
      return page("Visitor log", `<ol>\n${log.map((ua) => `<li>${ua}</li>`).join("\n")}\n</ol>`);
    }
    if (c.path !== "/") return notFound();
    if (!c.victim) {
      log.unshift(c.headers["user-agent"] ?? "");
      log.length = Math.min(log.length, 20);
    }
    return page("Opening soon", "<p>We record the browser of every visitor. Staff review the list at /logs.</p>");
  },

  m06: (c) =>
    page(
      "Dashboard",
      `<p id="out"></p>
<script>
  var user = {"name": ${JSON.stringify(c.q("name"))}};
  document.getElementById('out').textContent = 'Signed in as ' + user.name;
</script>`
    ),

  m07: (c) => {
    const q = c
      .q("q")
      .replace(/[<>&"]/g, (ch) => esc(ch))
      .replace(/'/g, "\\'");
    return page(
      "Shop",
      `<p id="out"></p>
<script>
  var q = '${q}';
  document.getElementById('out').textContent = 'No results for ' + q;
</script>`
    );
  },

  m08: (c) => {
    const b = box(c, () => ({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="36" fill="#2f6fde"/></svg>',
    }));
    if (c.path === "/avatar.svg") return res(b.svg, { type: "image/svg+xml; charset=utf-8" });
    if (c.path !== "/") return notFound();
    let note = "";
    if (c.method === "POST") {
      const svg = c.form("svg").trim();
      if (/^<svg[\s>]/i.test(svg) && svg.length <= 4000) b.svg = svg;
      else note = "<p>That is not an SVG file.</p>\n";
    }
    return page(
      "Your avatar",
      `${note}<img src="avatar.svg" width="80" height="80" alt="Avatar">
<form method="post">
<textarea name="svg" rows="5" aria-label="SVG source" spellcheck="false">${esc(b.svg)}</textarea>
<button>Save avatar</button>
</form>`
    );
  },

  m09: (c) =>
    page(
      "Greeting card",
      `<button id="go" type="button" onclick="greet('${esc(c.q("name"))}')">Open the card</button>
<p id="out"></p>
<script>
  function greet(name) {
    document.getElementById('out').textContent = 'Happy new year, ' + name + '!';
  }
</script>`
    ),

  m10: (c) => {
    const site = c.q("site").trim();
    if (site.toLowerCase().includes("javascript:")) return blocked("javascript: links are not allowed");
    return page("Linh's profile", `<p>Photographer, Hanoi.</p>\n<a id="go" href="${esc(site)}">My website</a>`);
  },
};
