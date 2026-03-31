import autocannon from "autocannon";

const BASE = "http://localhost:3000";

// Phase 1: Seed URLs so we have something to redirect to
async function seed(count) {
  console.log(`Seeding ${count} URLs...`);
  for (let i = 0; i < count; i++) {
    await fetch(`${BASE}/urls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: `https://example.com/page/${i}` }),
    });
  }
  console.log("Seeding done.\n");
}

// Phase 2: Hammer the read path with weighted distribution
// Some codes get hit way more than others (power law)
function runReadTest(totalUrls, connections, duration) {
  return new Promise((resolve) => {
    console.log(
      `--- Read test: ${connections} connections, ${duration}s, ${totalUrls} URLs ---`
    );

    const instance = autocannon({
      url: BASE,
      connections,
      duration,
      requests: [
        {
          setupRequest(req) {
            // Power law: lower IDs get hit exponentially more often
            // Math.random()^3 skews heavily toward 0
            const id = Math.floor(Math.pow(Math.random(), 3) * totalUrls) + 1;
            const code = encodeId(id);
            req.path = `/${code}`;
            return req;
          },
        },
      ],
    });

    autocannon.track(instance, { renderProgressBar: true });
    instance.on("done", (results) => {
      console.log(`  Avg latency: ${results.latency.average}ms`);
      console.log(`  p99 latency: ${results.latency.p99}ms`);
      console.log(`  Requests/s:  ${results.requests.average}`);
      console.log(`  Errors:      ${results.errors}\n`);
      resolve(results);
    });
  });
}

// Phase 3: Test the write path
function runWriteTest(connections, duration) {
  return new Promise((resolve) => {
    console.log(
      `--- Write test: ${connections} connections, ${duration}s ---`
    );

    let counter = 10000;
    const instance = autocannon({
      url: `${BASE}/urls`,
      connections,
      duration,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      requests: [
        {
          setupRequest(req) {
            req.body = JSON.stringify({
              url: `https://example.com/load/${counter++}`,
            });
            return req;
          },
        },
      ],
    });

    autocannon.track(instance, { renderProgressBar: true });
    instance.on("done", (results) => {
      console.log(`  Avg latency: ${results.latency.average}ms`);
      console.log(`  p99 latency: ${results.latency.p99}ms`);
      console.log(`  Requests/s:  ${results.requests.average}`);
      console.log(`  Errors:      ${results.errors}\n`);
      resolve(results);
    });
  });
}

// Base62 encoder (matches server)
const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
function encodeId(id) {
  let num = id;
  let chars = "";
  while (chars.length < 6) {
    chars += ALPHABET[num % 62];
    num = Math.floor(num / 62);
  }
  return chars.split("").reverse().join("");
}

// Run the load test sequence
async function main() {
  const SEED_COUNT = 100;
  await seed(SEED_COUNT);

  // Ramp up: 10 → 50 → 200 concurrent connections
  console.log("=== READ PATH (redirects) ===\n");
  await runReadTest(SEED_COUNT, 10, 10);
  await runReadTest(SEED_COUNT, 50, 10);
  await runReadTest(SEED_COUNT, 200, 10);

  console.log("=== WRITE PATH (create URLs) ===\n");
  await runWriteTest(10, 10);
  await runWriteTest(50, 10);

  console.log("Load test complete. Check Grafana dashboard.");
}

main();
