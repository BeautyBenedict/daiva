import Link from "next/link";
import Logo from "@/components/Logo";

const steps = [
  { n: "1", title: "Ask", body: "Write a YES/NO question, set a funding target and pick a deadline." },
  { n: "2", title: "Share", body: "Send one link to Telegram, WhatsApp, X or Discord. No wallet needed to look." },
  { n: "3", title: "Fund", body: "People commit USDC from their own wallets. Together, their commits set the opening price." },
  { n: "4", title: "Launch", body: "Target met by the deadline? The market goes live on the pm-AMM and funders become its liquidity providers.", dark: true },
];

const why = [
  { title: "Even risk for liquidity providers", body: "Liquidity tapers as expiry approaches, so losses to arbitrage stay steady instead of spiking at the end." },
  { title: "Prices that track probability", body: "A YES price of 0.62 means roughly 62% likely. Prices follow the event, not just inventory." },
  { title: "Always fully collateralized", body: "The vault holds enough USDC to pay every winning token, so a winner is never locked out." },
  { title: "Creators earn from trading", body: "Whoever opens a market earns half of the 2% swap fee on every trade in it." },
];

export default function Home() {
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <nav className="nav">
            <Link href="/" className="logo">
              <Logo />
              Daiva
            </Link>
            <div className="navlinks">
              <a href="#how">How it works</a>
              <a href="#why">Why the pm-AMM</a>
              <Link href="/vault">Example vault</Link>
            </div>
            <Link href="/vault" className="btn btn-amber btn-sm">
              Open a vault
            </Link>
          </nav>

          <div className="hero-grid">
            <div className="hero-copy">
              <div className="pill">
                <span className="dot" />
                Preview on Solana devnet
              </div>
              <h1 className="display">
                Fund the market <span className="serif accent">together</span>, then trade it.
              </h1>
              <p className="lede">
                Open a vault, share one link and let your community commit USDC. When the target is met, the market
                launches on the pm-AMM and your funders become its liquidity providers.
              </p>
              <div className="actions">
                <Link href="/vault" className="btn btn-amber">
                  Open a vault
                </Link>
                <a href="#how" className="btn btn-ghost">
                  See how it works
                </a>
              </div>
              <p className="fine">Built on the open-source PREDICT pm-AMM. USDC collateral.</p>
            </div>

            <div className="vcard">
              <div className="row">
                <span className="label">Example vault</span>
                <span className="status">Funding</span>
              </div>
              <h2>Will SOL close above $150 on Dec 15?</h2>
              <p className="muted" style={{ margin: "8px 0 0", fontSize: 14 }}>
                Opened by 7xKp…3dQ
              </p>

              <div className="raised">
                <span className="big">$640</span>
                <span className="muted">of $1,000 target</span>
              </div>
              <div className="track">
                <div className="fill" style={{ width: "64%" }} />
              </div>
              <div className="meta">
                <span>23 committers</span>
                <span>2d 14h left</span>
              </div>

              <div className="sect">
                <div className="row" style={{ fontSize: 14, color: "var(--soft)" }}>
                  <span>Opening price at launch</span>
                  <span style={{ color: "var(--text)", fontWeight: 600 }}>62% YES</span>
                </div>
                <div className="split">
                  <div style={{ width: "62%", background: "var(--yes)" }} />
                  <div style={{ width: "38%", background: "var(--no)" }} />
                </div>
              </div>

              <div className="chips" style={{ marginTop: 24 }}>
                <span className="chip">$5</span>
                <span className="chip">$10</span>
                <span className="chip">$25</span>
              </div>
              <Link href="/vault" className="btn btn-amber btn-block" style={{ marginTop: 16 }}>
                Commit USDC
              </Link>
              <p className="muted" style={{ margin: "12px 0 0", fontSize: 13 }}>
                Funders become the market's liquidity providers.
              </p>
            </div>
          </div>
        </div>
      </div>

      <section id="how" className="paper">
        <div className="wrap section">
          <span className="eyebrow">How it works</span>
          <h2 className="h2">
            Four steps, <span className="serif">one link.</span>
          </h2>
          <div className="steps">
            {steps.map((s) => (
              <div key={s.n} className={s.dark ? "step dark" : "step"}>
                <div className="num">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="why">
        <div className="wrap section">
          <div className="why">
            <div className="why-left">
              <span className="eyebrow">Why the pm-AMM</span>
              <h2 className="h2">
                Liquidity that doesn't <span className="serif accent">bleed out</span> at expiry.
              </h2>
              <p>
                Generic pools punish the people who fund them as a deadline approaches. The pm-AMM was designed for
                outcome tokens, so the people backing your vault aren't left holding the bag.
              </p>
            </div>
            <div className="why-right">
              {why.map((w) => (
                <div key={w.title} className="why-item">
                  <h3>{w.title}</h3>
                  <p>{w.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="wrap cta-inner">
          <div className="cta-copy">
            <h2 className="h2" style={{ margin: 0 }}>
              Got a question your group <span className="serif">can't settle?</span>
            </h2>
            <p>Turn it into a market and let them fund it.</p>
          </div>
          <Link href="/vault" className="btn btn-dark">
            Open your first vault
          </Link>
        </div>
      </section>

      <footer>
        <div className="wrap footer-inner">
          <div>
            <div className="logo" style={{ fontSize: 20 }}>
              <Logo size={24} />
              Daiva
            </div>
            <p className="muted" style={{ margin: "12px 0 0", fontSize: 14 }}>
              Community-funded prediction markets on Solana.
            </p>
          </div>
          <p className="footer-note">
            Daiva is a hackathon prototype built on the PREDICT pm-AMM. Mainnet markets use real USDC. The underlying
            protocol is an unaudited proof of concept with centralized resolution. Only commit what you can afford to
            lose.
          </p>
        </div>
      </footer>
    </>
  );
}
