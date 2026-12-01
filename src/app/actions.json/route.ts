// Solana Actions discovery: maps Daiva vault links to the Blink endpoint.
const ACTIONS_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding",
  "Content-Type": "application/json",
};

export async function GET() {
  return Response.json(
    { rules: [{ pathPattern: "/v/*", apiPath: "/api/actions/vault/*" }] },
    { headers: ACTIONS_CORS }
  );
}

export async function OPTIONS() {
  return new Response(null, { headers: ACTIONS_CORS });
}
