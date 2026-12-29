// Chạy migration Drizzle (thư mục drizzle/) — container hub gọi script này trước khi start.
import "dotenv/config";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const pool = new pg.Pool({ connectionString: url });
// Postgres có thể chưa nhận kết nối ngay khi container vừa lên.
for (let i = 1; ; i++) {
  try {
    await pool.query("select 1");
    break;
  } catch (e) {
    if (i >= 30) throw e;
    await new Promise((r) => setTimeout(r, 1000));
  }
}
await migrate(drizzle(pool), { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
await pool.end();
console.log("migrations: ok");
