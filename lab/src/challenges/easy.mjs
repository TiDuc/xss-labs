import { box, clearBox, esc, page } from "../util.mjs";

const noResults = (q) => page("Shop", `<p>No results for ${q}</p>`);

export const easy = {
  e01: (c) => noResults(c.q("q")),

  e02: () =>
    page(
      "Welcome",
      `<p id="hello"></p>
<script>
  var name = new URLSearchParams(location.search).get('name') || 'guest';
  document.getElementById('hello').innerHTML = 'Hello, ' + name;
</script>`
    ),

  e03: (c) => page("Shop", `<input type="text" value="${c.q("q").replace(/</g, "&lt;").replace(/>/g, "&gt;")}">\n<p>No results.</p>`),

  e04: (c) =>
    page(
      "Weather",
      `<p id="out"></p>
<script>
  var city = '${c.q("city")}';
  document.getElementById('out').textContent = 'Sunny in ' + city;
</script>`
    ),

  e05: (c) => page("Linh's profile", `<p>Photographer, Hanoi.</p>\n<a id="go" href="${esc(c.q("site"))}">My website</a>`),

  e06: (c) => guestbook(c),

  e07: () =>
    page(
      "Docs",
      `<p>Section: <span id="section"></span></p>
<script>
  function show() {
    document.getElementById('section').innerHTML = decodeURIComponent(location.hash.slice(1)) || 'none';
  }
  window.onhashchange = show;
  show();
</script>`
    ),

  e08: (c) => page("New message", `<textarea rows="4">${c.q("draft")}</textarea>\n<button type="button">Send</button>`),

  e09: (c) => page("Thanks for visiting", `<!-- debug: ref=${c.q("ref")} -->\n<p>Our spring catalogue is out.</p>`),

  e10: (c) => noResults(c.q("q")),
};

/** Sổ lưu bút dùng cho e06 và x05. */
export function guestbook(c, { max = 2000 } = {}) {
  let note = "";
  if (c.method === "POST") {
    if (c.form("clear")) clearBox(c);
    else {
      const m = c.form("message");
      if (m.length > max) note = `<p>Too long: ${m.length} characters, the limit is ${max}.</p>\n`;
      else if (m) {
        const list = box(c, () => []);
        list.unshift(m);
        list.length = Math.min(list.length, 20);
      }
    }
  }
  const items = box(c, () => ["Lovely place!"]).map((m) => `<li>${m}</li>`).join("\n");
  return page(
    "Guestbook",
    `${note}<form method="post">
<input name="message" aria-label="Message" autocomplete="off">
<button>Post</button>
<button name="clear" value="1">Clear all</button>
</form>
<ul>
${items}
</ul>`
  );
}
