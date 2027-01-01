const fs = require("node:fs");
const path = require("node:path");
const schema = fs.readFileSync(path.join(__dirname, "schema.sql"),"utf8");

async function connect(url, localPath) {
  if (!url) {
    if (!localPath) throw Error("Set DATABASE_URL or explicitly enable local development");
    const {PGlite} = require("@electric-sql/pglite");
    const local = new PGlite(localPath);
    await local.exec(schema);
    return {
      query: (sql,args) => local.query(sql,args),
      transaction: fn => local.transaction(fn),
      close: () => local.close(),
    };
  }
  const {Pool} = require("pg");
  const pool = new Pool({connectionString:url,max:12,connectionTimeoutMillis:5000,statement_timeout:10000});
  pool.on("error", err => console.error("Database connection",err.code));
  await pool.query("SELECT id FROM players LIMIT 0");
  return {
    query: (sql,args) => pool.query(sql,args),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally { client.release(); }
    },
    close: () => pool.end(),
  };
}
module.exports = {connect};
