import Link from "next/link";
import Nav from "@/components/Nav";

export const metadata = { title: "How it works · Daiva" };

const roles = [
  {
    title: "Funders",
    body: "Commit USDC to a vault you want to exist. If the target is met, you become a liquidity provider in the market. Your side (YES or NO) helps set the opening price. You earn from the pool's price dynamics, not from swap fees, and you can lose money to informed traders.",
  },
  {
    title: "Traders",
    body: "Once the market is live, buy YES or NO with USDC. Each winning token pays $1 when the market resolves. This is where bets happen and where volume comes from.",
  },
  {
    title: "Creators",
    body: "Ask the question, set the target and share the link. The creator also resolves the market after it ends, and earns half of the 2% swap fee.",
  },
];

const problems = [
  "Niche questions never get a market because nobody wants to fund the liquidity alone.",
  "Pooling the funding in a community means no single person carries the risk or the cost.",
  "If the target isn't met, every funder gets a full 1:1 refund. Nobody is stuck.",
];

export default function How() {
  return (
    <div className="wrap">
      <Nav />
      <h1 className="vtitle" style={{ marginTop: 32 }}>How Daiva works</h1>
      <p className="muted" style={{ maxWidth: 640 }}>
        Daiva lets a community fund a prediction market together before it exists, then trade it on the pm-AMM.
      </p>

      <div className="panel" style={{ marginTop: 24 }}>
        <h2>The problem</h2>
        <div className="next-list">
          {problems.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>

      <div className="panel next">
        <h2>The flow</h2>
        <div className="next-list">
          <p><strong>1. Ask.</strong> Open a vault with a YES/NO question, a funding target and a deadline.</p>
          <p><strong>2. Fund.</strong> People commit at least $1 each. Money is locked until funding ends.</p>
          <p><strong>3. Launch.</strong> Target met: anyone launches the market. Not met: everyone refunds.</p>
          <p><strong>4. Trade.</strong> Anyone buys YES or NO. Prices move with demand.</p>
          <p><strong>5. Resolve.</strong> The creator picks the winner. Winning tokens pay $1 each.</p>
        </div>
      </div>

      {roles.map((r) => (
        <div className="panel" key={r.title}>
          <h2>{r.title}</h2>
          <p className="muted" style={{ margin: "8px 0 0" }}>{r.body}</p>
        </div>
      ))}

      <div className="panel">
        <h2>Why the pm-AMM</h2>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          Ordinary pools bleed liquidity providers faster as expiry nears. The pm-AMM shrinks liquidity on a schedule so
          losses to informed traders stay steady. The market is always fully collateralized, so winners can always be paid.
        </p>
      </div>

      <div className="panel">
        <h2>Risks, plainly</h2>
        <div className="next-list">
          <p>Resolution is manual and by the creator. There is no oracle. Only trade markets whose creator you trust.</p>
          <p>Liquidity providers can lose money. Traders can lose their whole stake.</p>
          <p>The underlying protocol is an unaudited proof of concept. Only use what you can afford to lose.</p>
        </div>
      </div>

      <p style={{ margin: "24px 0 48px" }}>
        <Link href="/create" className="btn btn-amber">Open a vault</Link>
      </p>
    </div>
  );
}
