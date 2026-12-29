// AUTO-GENERATED từ tools/lab-data.mjs. Không chứa flag, an toàn phía client.
export interface Challenge {
  id: string;
  level: string;
  title: string;
  points: number;
  goal: string;
  proof: "alert" | "cookie" | "page";
  /** entry: nạn nhân mở trang exploit; host: evil.test chỉ phục vụ file */
  evil: "entry" | "host" | null;
  /** phần sau http://<id>.xss.test khi mở bài */
  start: string;
}

export const LEVELS: Record<string, { label: string; points: number }> = {
  "easy": {
    "label": "Easy",
    "points": 50
  },
  "medium": {
    "label": "Medium",
    "points": 100
  },
  "hard": {
    "label": "Hard",
    "points": 200
  },
  "expert": {
    "label": "Expert",
    "points": 400
  }
};

export const CHALLENGES: Challenge[] = [
  {
    "id": "e01",
    "level": "easy",
    "title": "Reflected, no filter",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "e02",
    "level": "easy",
    "title": "Scripts that stay silent",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?name=Linh"
  },
  {
    "id": "e03",
    "level": "easy",
    "title": "Inside an attribute",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "e04",
    "level": "easy",
    "title": "Inside a JavaScript string",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?city=Hanoi"
  },
  {
    "id": "e05",
    "level": "easy",
    "title": "A link you control",
    "points": 50,
    "goal": "Make alert() run in the victim's browser. The victim clicks the button.",
    "proof": "alert",
    "evil": null,
    "start": "/?site=https://example.com"
  },
  {
    "id": "e06",
    "level": "easy",
    "title": "Stored in the guestbook",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/"
  },
  {
    "id": "e07",
    "level": "easy",
    "title": "Everything after the hash",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/#overview"
  },
  {
    "id": "e08",
    "level": "easy",
    "title": "Stuck in a textarea",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?draft=Dear team"
  },
  {
    "id": "e09",
    "level": "easy",
    "title": "Hidden in a comment",
    "points": 50,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?ref=newsletter"
  },
  {
    "id": "e10",
    "level": "easy",
    "title": "Your first stolen cookie",
    "points": 50,
    "goal": "Send the victim's cookie to http://evil.test.",
    "proof": "cookie",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m01",
    "level": "medium",
    "title": "Removed only once",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m02",
    "level": "medium",
    "title": "Lowercase only",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m03",
    "level": "medium",
    "title": "No parentheses",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m04",
    "level": "medium",
    "title": "No spaces, no script",
    "points": 100,
    "goal": "Send the victim's cookie to http://evil.test.",
    "proof": "cookie",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m05",
    "level": "medium",
    "title": "Blind: staff read the logs",
    "points": 100,
    "goal": "Send the victim's cookie to http://evil.test.",
    "proof": "cookie",
    "evil": null,
    "start": "/"
  },
  {
    "id": "m06",
    "level": "medium",
    "title": "JSON inside a script tag",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?name=Linh"
  },
  {
    "id": "m07",
    "level": "medium",
    "title": "The forgotten backslash",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "m08",
    "level": "medium",
    "title": "An image that is a document",
    "points": 100,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/"
  },
  {
    "id": "m09",
    "level": "medium",
    "title": "Decoded before it runs",
    "points": 100,
    "goal": "Make alert() run in the victim's browser. The victim clicks the button.",
    "proof": "alert",
    "evil": null,
    "start": "/?name=Linh"
  },
  {
    "id": "m10",
    "level": "medium",
    "title": "Scheme on the blocklist",
    "points": 100,
    "goal": "Make alert() run in the victim's browser. The victim clicks the button.",
    "proof": "alert",
    "evil": null,
    "start": "/?site=https://example.com"
  },
  {
    "id": "h01",
    "level": "hard",
    "title": "Every known tag is blocked",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "h02",
    "level": "hard",
    "title": "Curly braces",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?name=Linh"
  },
  {
    "id": "h03",
    "level": "hard",
    "title": "Messages from strangers",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": "entry",
    "start": "/"
  },
  {
    "id": "h04",
    "level": "hard",
    "title": "Nonce, but whose base?",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": "host",
    "start": "/?q=shoes"
  },
  {
    "id": "h05",
    "level": "hard",
    "title": "Self is not safe",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "h06",
    "level": "hard",
    "title": "Clobbered",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?bio=<b>Hi</b>, I am Linh"
  },
  {
    "id": "h07",
    "level": "hard",
    "title": "Polluted prototype",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?user[name]=Linh"
  },
  {
    "id": "h08",
    "level": "hard",
    "title": "The cookie is HttpOnly",
    "points": 200,
    "goal": "Send the recovery code from the victim's /account page to http://evil.test.",
    "proof": "page",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "h09",
    "level": "hard",
    "title": "Decoded twice",
    "points": 200,
    "goal": "Send the victim's cookie to http://evil.test.",
    "proof": "cookie",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "h10",
    "level": "hard",
    "title": "Markdown to markup",
    "points": 200,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?md=**Hello** [docs](https://example.com)"
  },
  {
    "id": "x01",
    "level": "expert",
    "title": "Clean once, parsed twice",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?html=<b>Hello</b>"
  },
  {
    "id": "x02",
    "level": "expert",
    "title": "Strictly dynamic",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "x03",
    "level": "expert",
    "title": "No JavaScript at all",
    "points": 400,
    "goal": "Send the recovery code from the victim's search page to http://evil.test.",
    "proof": "page",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "x04",
    "level": "expert",
    "title": "Six characters",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?expr=[]"
  },
  {
    "id": "x05",
    "level": "expert",
    "title": "Twelve characters at a time",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/"
  },
  {
    "id": "x06",
    "level": "expert",
    "title": "Trusted Types, untrusted policy",
    "points": 400,
    "goal": "Send the victim's cookie to http://evil.test.",
    "proof": "cookie",
    "evil": null,
    "start": "/?name=Linh"
  },
  {
    "id": "x07",
    "level": "expert",
    "title": "Almost the right origin",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": "entry",
    "start": "/"
  },
  {
    "id": "x08",
    "level": "expert",
    "title": "Short, with nowhere to send it",
    "points": 400,
    "goal": "Send the recovery code from the victim's /account page to http://evil.test.",
    "proof": "page",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "x09",
    "level": "expert",
    "title": "Wide bytes eat backslashes",
    "points": 400,
    "goal": "Make alert() run in the victim's browser.",
    "proof": "alert",
    "evil": null,
    "start": "/?q=shoes"
  },
  {
    "id": "x10",
    "level": "expert",
    "title": "BOSS: strangers, prototypes and a strict policy",
    "points": 400,
    "goal": "Send the recovery code from the victim's /account page to http://evil.test.",
    "proof": "page",
    "evil": "entry",
    "start": "/"
  }
];

export const TOTAL_POINTS = CHALLENGES.reduce((a, c) => a + c.points, 0);
