import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { Pool } from "pg";
import { seedCinema, buildShows } from "../src/cinema-data.js";

function extend(state) {
  const ids = new Set(state.shows.map((s) => s.id));
  for (const show of buildShows(state.movies, state.rooms))
    if (!ids.has(show.id)) state.shows.push(show);
  return state;
}

// One process owns a local file. PostgreSQL uses a row lock across processes.
export function createStore({ file, databaseUrl, ssl = false, initial } = {}) {
  const pool = databaseUrl
    ? new Pool({
        connectionString: databaseUrl,
        ssl: ssl ? { rejectUnauthorized: true } : false,
      })
    : null;
  let memory = initial && structuredClone(initial),
    tail = Promise.resolve();
  const ready = pool
    ? readFile(
        new URL("./migrations/001_app_state.sql", import.meta.url),
        "utf8",
      )
        .then((sql) => pool.query(sql))
        .then(() =>
          pool.query(
            "INSERT INTO hhc_private.app_state VALUES (1, $1) ON CONFLICT DO NOTHING",
            [JSON.stringify(initial || seedCinema())],
          ),
        )
    : Promise.resolve();
  async function transaction(change = (s) => s) {
    const run = tail.then(async () => {
      await ready;
      if (pool) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const { rows } = await client.query(
            "SELECT data FROM hhc_private.app_state WHERE id = 1 FOR UPDATE",
          );
          const state = extend(rows[0].data);
          const result = await change(state);
          await client.query(
            "UPDATE hhc_private.app_state SET data=$1 WHERE id=1",
            [JSON.stringify(state)],
          );
          await client.query("COMMIT");
          return structuredClone(result);
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      }
      if (!memory) {
        try {
          memory = file
            ? JSON.parse(await readFile(file, "utf8"))
            : seedCinema();
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
          memory = seedCinema();
        }
      }
      const next = extend(structuredClone(memory));
      const result = await change(next);
      if (file) {
        await mkdir(dirname(file), { recursive: true });
        await writeFile(`${file}.tmp`, JSON.stringify(next), { mode: 0o600 });
        await rename(`${file}.tmp`, file);
      }
      memory = next;
      return structuredClone(result);
    });
    tail = run.catch(() => {});
    return run;
  }
  return {
    transaction,
    close: async () => {
      await tail;
      await pool?.end();
    },
    kind: pool ? "postgresql" : file ? "file" : "memory",
  };
}
