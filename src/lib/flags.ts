// AUTO-GENERATED từ tools/lab-data.mjs. CHỈ import ở server.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const SLUGS: Record<string, string> = {
  "e01": "r3fl3ct3d",
  "e02": "1nn3rhtml",
  "e03": "4ttr1but3",
  "e04": "js_str1ng",
  "e05": "h4v3_4_l1nk",
  "e06": "st0r3d",
  "e07": "fr4gm3nt",
  "e08": "rcd4t4",
  "e09": "c0mm3nt",
  "e10": "c00k13_th13f",
  "m01": "0nc3_1s_n0t",
  "m02": "c4s3_bl1nd",
  "m03": "b4ckt1cks",
  "m04": "sl4sh_1s_sp4c3",
  "m05": "bl1nd_l0gs",
  "m06": "js0n_br34k",
  "m07": "b4cksl4sh",
  "m08": "svg_d0c",
  "m09": "3nt1ty_d3c0d3",
  "m10": "t4b_1n_sch3m3",
  "h01": "cust0m_t4g",
  "h02": "t3mpl4t3",
  "h03": "p0stm3ss4g3",
  "h04": "b4s3_ur1",
  "h05": "js0np_s3lf",
  "h06": "d0m_cl0bb3r",
  "h07": "pr0t0_p0llut3",
  "h08": "r34d_th3_p4g3",
  "h09": "d0ubl3_d3c0d3",
  "h10": "m4rkd0wn",
  "x01": "mut4t10n",
  "x02": "g4dg3t",
  "x03": "d4ngl1ng",
  "x04": "jsfuck",
  "x05": "sp1ic3",
  "x06": "tru5t3d_typ35",
  "x07": "0r1g1n_pr3f1x",
  "x08": "n0_w4y_0ut",
  "x09": "gbk_w1d3",
  "x10": "b0ss_ch41n"
};

// Flag riêng cho từng người chơi: đuôi là HMAC của (người chơi, bài), nên chép flag của nhau không được điểm.
export function flagOf(id: string, playerId: number): string | null {
  const secret = process.env.FLAG_SECRET;
  if (!secret) throw new Error("FLAG_SECRET is required");
  if (!Object.hasOwn(SLUGS, id)) return null;
  const tag = createHmac("sha256", secret).update(`${playerId}:${id}`).digest("hex").slice(0, 10);
  return `XSS{${id}_${SLUGS[id]}_${tag}}`;
}

export function checkFlag(id: string, playerId: number, given: string): boolean {
  const want = flagOf(id, playerId);
  if (!want) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
