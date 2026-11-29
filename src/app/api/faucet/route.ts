// Devnet only: asks the pm-AMM demo faucet for 1,000 test USDC on the user's behalf.
// Done on the server so the browser doesn't hit cross-site (CORS) limits.
const FAUCET_URL = "https://pm-amm-devnet.vercel.app/api/faucet";
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_CLUSTER === "mainnet-beta") {
    return Response.json({ error: "The faucet is only available on devnet." }, { status: 400 });
  }

  let wallet = "";
  try {
    const body = await req.json();
    wallet = String(body?.wallet ?? "");
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  if (!BASE58.test(wallet)) {
    return Response.json({ error: "That doesn't look like a wallet address." }, { status: 400 });
  }

  try {
    const res = await fetch(FAUCET_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet }),
      cache: "no-store",
    });
    const text = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 200) || "The faucet sent an unexpected reply." };
    }
    return Response.json(data, { status: res.status });
  } catch {
    return Response.json({ error: "Couldn't reach the faucet. Try again in a minute." }, { status: 502 });
  }
}
