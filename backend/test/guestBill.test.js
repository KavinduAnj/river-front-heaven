const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");

test("Guest bill: unauthenticated GET /api/guest/bill is rejected with 401", async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/guest/bill`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.code, "UNAUTHENTICATED");
  } finally {
    server.close();
  }
});
