import { execSync } from "node:child_process";
import fs from "node:fs";

export default function setup() {
  for (const f of ["prisma/test.sqlite", "prisma/test.sqlite-journal"]) if (fs.existsSync(f)) fs.rmSync(f);
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: "file:./test.sqlite" }, stdio: "ignore" });
}
