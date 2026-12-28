// Runs the real migration in an in-memory Postgres and checks who can see and change what.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create role anon; create role authenticated; grant usage on schema public, auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
await db.exec(await readFile(new URL("../supabase/migrations/0001_fai_lab.sql", import.meta.url), "utf8"));
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b";
await db.exec(`insert into auth.users values ('${A}','a@x.co'),('${B}','b@x.co'); insert into public.admins values ('${B}')`);
const as = async (uid, sql) => {
  await db.exec(`reset role; select set_config('test.uid','${uid ?? ""}',false); set role ${uid ? "authenticated" : "anon"}`);
  try { return (await db.query(sql)).rows; } finally { await db.exec("reset role"); }
};
const denied = (p) => assert.rejects(p);
let n = 0; const ok = async (name, f) => { await f(); n++; console.log("ok", name); };
await ok("each account gets its own subject number", async () => { assert.equal((await as(A, "select subject_no from profiles")).length, 1); assert.notEqual((await as(A, "select subject_no s from profiles"))[0].s, (await as(B, "select subject_no s from profiles"))[0].s); });
await ok("a person can save a report", () => as(A, `insert into reports (id, user_id, body, updated_at) values ('r1','${A}','{"n":1}',10)`));
await ok("nobody else can read it, admins included", async () => { assert.equal((await as(B, "select * from reports")).length, 0); await denied(as(null, "select * from reports")); });
await ok("nobody can write into another person's file", () => denied(as(B, `insert into reports (id, user_id, body, updated_at) values ('r2','${A}','{}',10)`)));
await ok("an older copy does not overwrite a newer one", async () => {
  const up = (t, v) => as(A, `insert into reports (id,user_id,body,updated_at) values ('r1','${A}','{"n":${v}}',${t}) on conflict (user_id,id) do update set body=excluded.body, updated_at=excluded.updated_at`);
  await up(5, 5); assert.equal((await as(A, "select body from reports"))[0].body.n, 1);
  await up(20, 2); assert.equal((await as(A, "select body from reports"))[0].body.n, 2);
});
await ok("subject numbers cannot be edited", () => denied(as(A, "update profiles set subject_no = 999")));
await ok("nobody can make themselves an admin", () => denied(as(A, `insert into admins values ('${A}')`)));
await ok("only admins publish", async () => { await denied(as(A, `insert into experiments (slug, body) values ('x','{}')`)); await as(B, `insert into experiments (slug, body) values ('x','{}')`); });
await ok("everyone reads published experiments", async () => assert.equal((await as(null, "select * from experiments")).length, 1));
await ok("deleting an account removes its reports", async () => { await as(A, "select delete_my_account()"); assert.equal((await db.query("select * from reports")).rows.length, 0); assert.equal((await db.query("select * from auth.users")).rows.length, 1); });
console.log(`${n} checks passed`);
