// src/pages/FAQ.jsx
// Support > FAQ: questions grouped by topic, with a search box. Answers describe the site as it
// is now (Academy, Bitcoin payments, practice trading, mentorship). Prices and rules here must
// match the backend config (config/academyConfig.js, config/mentorshipConfig.js, config/hpdmConfig.js).
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import "../styles/Support.css";

const FAQ_GROUPS = [
  {
    id: "about",
    title: "About MetaTrader X",
    items: [
      {
        q: "What is MetaTrader X?",
        a: (
          <>
            MetaTrader X is a crypto trading education platform. You learn from the Academy library, practise on live
            market prices with a practice balance, and can study one-to-one with a mentor. It's a place to learn, not a
            broker or an investment service.
          </>
        ),
      },
      {
        q: "Is MetaTrader X an investment? Will I earn returns?",
        a: "No. MetaTrader X sells education: Academy plans and mentorship, plus app themes, an EXP boost and event passes in the shop. It doesn't take deposits, manage money, pay returns or promise profits. Anyone who tells you otherwise in our name is not us.",
      },
      {
        q: "Can I deposit money, withdraw, or copy other traders' trades?",
        a: "No. MetaTrader X doesn't hold funds, so there are no deposits or withdrawals, and it doesn't offer copy trading or sell trading signals. The only payments on the site are for Academy plans, mentorship and the shop, in Bitcoin, to an invoice shown on the site.",
      },
      {
        q: "Who is MetaTrader X for?",
        a: "Complete beginners who want to learn properly from the start, and traders who want a structured library, a safe place to practise and a mentor to check their process.",
      },
    ],
  },
  {
    id: "academy",
    title: "The Academy library",
    items: [
      {
        q: "What's in the Academy?",
        a: "100 books organised in ten tracks, from Foundations and Technical Analysis through Strategy, Risk, Psychology, Markets, Derivatives and Macro to Advanced and Safety. All 100 are published, and your plan covers every book in its tracks.",
      },
      {
        q: "Can I read anything for free?",
        a: (
          <>
            Yes. All of Track 1, Foundations (ten books, from What Markets Are to Fundamentals and Staying Safe), is free with any
            account, PDFs included. Books open five at a time: finish the open ones and the next five open a day later.{" "}
            <Link to="/dashboard/learn">Open the Academy</Link>
          </>
        ),
      },
      {
        q: "How much are the Academy plans?",
        a: (
          <ul>
            <li><strong>1 month, $100:</strong> Tracks 1–3, read online.</li>
            <li><strong>6 months, $500:</strong> Tracks 1–5, read online.</li>
            <li><strong>1 year, $1,000:</strong> every track, plus PDFs of the books you've unlocked (watermarked with your account ID).</li>
            <li><strong>5 years, $3,500:</strong> every track, plus PDFs with your account ID in the footer only.</li>
          </ul>
        ),
      },
      {
        q: "Why do books open five at a time?",
        a: "So you learn in order instead of skimming. Books open five at a time; when you've finished the open books, the next five open 24 hours later.",
      },
      {
        q: "When does a chapter count as read?",
        a: "When you reach the end of it. Reading too quickly doesn't count, so give each chapter the time it needs.",
      },
      {
        q: "Can I upgrade my plan?",
        a: "Yes. A higher plan upgrades your access straight away, and its time is added after your current plan ends.",
      },
      {
        q: "Can I get a refund?",
        a: "Fees are non-refundable once access has started. If something went wrong with a payment, contact support with your invoice details.",
      },
      {
        q: "Can I share the books or PDFs?",
        a: "No. Chapters and PDFs are marked with your account ID, and sharing them isn't permitted.",
      },
    ],
  },
  {
    id: "payments",
    title: "Paying with Bitcoin",
    items: [
      {
        q: "How do I pay?",
        a: "In Bitcoin only, on the site. Choose a plan, accept the terms, and the site shows an invoice with an amount and a Bitcoin address made for that invoice. Send the exact amount from any Bitcoin wallet before the invoice expires.",
      },
      {
        q: "How long until my access starts?",
        a: "Automatically, once the payment has the required confirmations on the blockchain, usually 10 to 30 minutes. You don't need to keep the page open.",
      },
      {
        q: "What makes the payments secure?",
        a: "Every invoice gets its own address, and the site checks the payment on the public Bitcoin blockchain itself before unlocking access. Nobody from MetaTrader X will ever ask you to pay anywhere else.",
      },
      {
        q: "I sent the wrong amount, or paid an old invoice. What now?",
        a: "Payments sent to the wrong address, or to an expired invoice, may be lost, so always copy the address and amount from a current invoice. If it has already happened, open a support ticket with the invoice and your transaction ID.",
      },
      {
        q: "Where are my receipts?",
        a: (
          <>
            Under <Link to="/dashboard/purchases">Purchases</Link> in your dashboard.
          </>
        ),
      },
      {
        q: "Can I get a discount by inviting friends?",
        a: (
          <>
            Yes. Share your link from <Link to="/dashboard/referrals">Referrals</Link>. Every friend who signs up with it and
            either reads the whole of Track 1 (which is free) or starts an Academy or mentorship plan gives you 1% off your
            own plans, up to 20%, and the discount never expires. Each friend counts once.
            It's applied when you create an invoice, so a plan you've already paid for keeps its price and the discount
            applies to your next one.
          </>
        ),
      },
    ],
  },
  {
    id: "practice",
    title: "Practice trading",
    items: [
      {
        q: "What is practice trading?",
        a: "Trading on live market prices with a practice balance instead of real money, so you can try what you learn and make mistakes safely. It follows real exchange rules: you buy a coin with a market or limit order and sell it when you choose, or at a stop-loss or take-profit. Every fill pays a 0.1% fee and a small spread, so your results match what a real account would show.",
      },
      {
        q: "How big is the practice balance? Can I reset it?",
        a: "You start with 10,000 practice dollars, and you can reset to 1,000, 10,000, 100,000 or 500,000 whenever you want a fresh start.",
      },
      {
        q: "What are stop-loss, take-profit and the trade journal?",
        a: "A stop-loss sells your position if the price falls to your level; a take-profit sells it if the price rises to your target. Both work even when the page is closed. The journal is a note on each trade: why you took it and what you learned. Your mentor can read it, and the Stats tab shows your win rate, average win and loss, and largest drop.",
      },
      {
        q: "What are practice futures?",
        a: "A second practice balance, switched on with Futures at the top of the terminal, for practising what mentors teach about futures. You can go long (profit if the price rises) or short (profit if it falls) with 1x to 10x leverage. Leverage multiplies losses as well as gains: if a position's losses use up its margin it's liquidated and the margin is lost, and the terminal shows that liquidation price before you open. Fills pay a 0.05% fee, longs pay shorts 0.01% funding every 8 hours, and above 5x a stop-loss is required. Closed futures trades count towards the 100 practice trades for mentorship.",
      },
      {
        q: "Can I withdraw my practice profits?",
        a: "No. The practice balance isn't money. It can't be deposited, withdrawn or swapped for anything.",
      },
    ],
  },
  {
    id: "mentorship",
    title: "Mentorship",
    items: [
      {
        q: "How does mentorship work?",
        a: "You choose a mentor and the times you're free, agree a weekly study plan with them, then take classes and live sessions on the site. Mentors teach their process on real charts; they don't trade for you.",
      },
      {
        q: "Is mentorship really one-to-one?",
        a: "Yes: one mentor teaches one student. Live classes always have three people: your mentor, you, and a MetaTrader X moderator. The moderator is there to protect you and to make sure every class keeps to the site's teach-only policy. Mentors or students who break the agreement they signed face disciplinary action.",
      },
      {
        q: "Can I message my mentor?",
        a: "Yes. A chat with your mentor opens in your mentorship panel once they accept you (or once you accept your HPDM offer). Pick your language, and on the Android app or desktop Chrome a Translate button appears on messages in another language. Messages that share contact details, payments or logins are reviewed by a MetaTrader X moderator.",
      },
      {
        q: "What do I need before I can join?",
        a: "For general mentorship, finish the books in Academy Tracks 1–4 and close 100 practice trades. Mentors spend their time on students who already have the basics. HPDM has no entry requirements.",
      },
      {
        q: "How much is mentorship?",
        a: "General mentorship is 1 month $300, 3 months $750, 6 months $1,200, or 1 year $2,000, paid in Bitcoin on the site. HPDM is priced per program, from $5,000 a month.",
      },
      {
        q: "What is HPDM?",
        a: "High Profile Dedicated Mentorship is a one-to-one program planned around you. You fill in a request form and pay a $2,000 assessment fee. The owners review it with their experts and mentors, then choose the strategy you'll learn, your mentor and how long the program runs. There are no Academy or practice requirements, but you must be 18 or over.",
      },
      {
        q: "How is HPDM paid?",
        a: "Every payment is a Bitcoin invoice on the site. If you're offered a program, the $2,000 assessment fee is taken off your first month: for a $5,000-a-month program the first invoice is $3,000 and each later month is $5,000. A referral discount comes off the monthly price before the fee is taken off. If the owners can't offer you a program, or you turn down the offer or withdraw before your first month is paid, the assessment fee is refunded in full. Never pay a mentor directly.",
      },
      {
        q: "What is the teach-only agreement?",
        a: "Before an HPDM program starts, you and your mentor both sign an agreement that you are only teaching or learning trading: no trading for each other, managing money, signals, bots, investments or payments outside the site. Breaking it can end the program and may be reported to the authorities.",
      },
      {
        q: "How are mentors chosen?",
        a: "The owners hire every mentor and check who they are. Each mentor's label shows who checked their trading record: the site (from a read-only exchange account), the owners, or nobody yet. Each card also shows the mentor's trading style.",
      },
      {
        q: "A mentor asked me for money or to talk on WhatsApp or Telegram. What do I do?",
        a: "Don't pay and don't move off the site. Mentors must never ask students for money, crypto, account access or outside chats. Report it in a support ticket and the owners will act on it. If it happened in the mentorship chat, a moderator may already have been alerted.",
      },
      {
        q: "Can I become a mentor?",
        a: (
          <>
            Yes. Apply from the <Link to="/dashboard/mentorship">Mentorship page</Link>. The owners read every
            application, interview the candidates they shortlist, and may ask you to connect a read-only exchange account.
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    title: "Account and safety",
    items: [
      {
        q: "What is VIP, and how do I level up?",
        a: (
          <>
            VIP is your trader prestige: a record of your learning progress. You earn XP for every chapter you read to the
            end (+10), every book you finish (+100), every whole track you finish (+500) and every practice trade you close
            in profit (+10). There are nine levels, from Beginner to Eternal, and each one gives you a profile badge and
            unlocks an app theme. VIP gives no financial benefit and doesn't unlock deposits, withdrawals, real-money
            trading, copy trading or signals. See your progress on the <Link to="/dashboard/vip">VIP page</Link>.
          </>
        ),
      },
      {
        q: "What's in the shop?",
        a: (
          <>
            Two sections. Personalization: app themes that redesign the whole app, Blossom, Crimson, Emerald and Sunburst
            ($25 each) and Prism and Gold Luxe ($50 each). Loyalty: the EXP boost ($100, three times the usual XP from then
            on) and passes for events and weekend classes. Add anything to your cart and pay once in Bitcoin. Items have no
            cash value and can't be resold. Visit the <Link to="/dashboard/shop">shop</Link>.
          </>
        ),
      },
      {
        q: "What are weekend classes and how do I join?",
        a: (
          <>
            Every weekend MetaTrader X hosts a class in the <Link to="/dashboard/theater">Lecture Theater</Link>: a mentor
            teaches, takes questions and shares how they trade. The text pass ($100) gives you the class notes; the video pass
            ($150) lets you join live and watch the recording, notes included. Members with an active mentorship plan join
            every class free.
          </>
        ),
      },
      {
        q: "What's at the crypto seminar?",
        a: (
          <>
            A quarterly program with assessments, interviews and teaching from guest traders, named on each seminar's page once
            confirmed. Join through text ($100), a voice podcast ($300), the live video stream ($700), a seat at the venue
            ($1,500), or a travel pack with flight, hotel and meals. See <Link to="/dashboard/events">Events</Link>.
          </>
        ),
      },
      {
        q: "I forgot my password.",
        a: (
          <>
            Use <Link to="/forgot-password">Forgot password</Link> on the sign-in page and follow the link sent to your
            email.
          </>
        ),
      },
      {
        q: "How do I change my profile picture?",
        a: (
          <>
            In <Link to="/dashboard/settings">Settings</Link>. Mentors' pictures are shown on their mentor cards.
          </>
        ),
      },
      {
        q: "How do I keep my account safe?",
        a: "Use a strong password you don't use anywhere else. MetaTrader X will never ask for your password, your wallet's private key or seed words, or for money outside an invoice on the site.",
      },
      {
        q: "Someone contacted me claiming to be MetaTrader X. Is it real?",
        a: "Be careful. We don't offer investments, account management or signals, and we don't message people to ask for money. If in doubt, don't pay, and check with us through a support ticket.",
      },
      {
        q: "Is there a mobile app?",
        a: (
          <>
            Yes. Android users can download the app; on iPhone, add the site to your home screen. See the download card
            on the <Link to="/review">Reviews page</Link>.
          </>
        ),
      },
    ],
  },
  {
    id: "basics",
    title: "Crypto basics",
    items: [
      { q: "What is cryptocurrency?", a: "A digital form of money secured by cryptography and recorded on a public network called a blockchain, rather than by a bank." },
      { q: "What is a blockchain?", a: "A shared public ledger. Transactions are grouped into blocks and linked in order, which makes past records very hard to change." },
      { q: "What is Bitcoin?", a: "The first cryptocurrency, launched in 2009. It's also how you pay for plans on MetaTrader X." },
      { q: "What are altcoins?", a: "Any cryptocurrency other than Bitcoin, such as Ethereum or Solana." },
      { q: "What is a trading pair?", a: "Two assets priced against each other, such as BTC/USDT: how many USDT one Bitcoin costs." },
      { q: "What's the difference between spot and margin trading?", a: "Spot trading buys and sells the actual coin. Margin trading uses borrowed money to take a bigger position, which makes both gains and losses larger. The Academy covers both, and the risks, in detail." },
      { q: "What are market, limit and stop orders?", a: "A market order fills straight away at the current price. A limit order waits for a price you set. A stop order triggers once the price reaches a level, often to limit a loss." },
      { q: "What is a crypto wallet and a private key?", a: "A wallet holds the keys to your coins. The private key (or seed words) controls them: anyone who has it can take your coins, so never share it with anyone, including us." },
      { q: "What are the risks of trading crypto?", a: "Prices move fast, leverage can wipe out an account, and scams are common. Learn first, practise before using real money, and never trade money you can't afford to lose." },
    ],
  },
];

const textOf = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  return textOf(node.props?.children);
};

export default function FAQ() {
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_GROUPS;
    return FAQ_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((it) => `${it.q} ${textOf(it.a)}`.toLowerCase().includes(q)),
    })).filter((g) => g.items.length);
  }, [query]);

  return (
    <div className="faq">
      <label className="support-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" placeholder="Search questions, e.g. Bitcoin payment" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search the FAQ" />
      </label>

      {!query && (
        <nav className="faq-topics" aria-label="FAQ topics">
          {FAQ_GROUPS.map((g) => (
            <a key={g.id} href={`#faq-${g.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`faq-${g.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
              {g.title}
            </a>
          ))}
        </nav>
      )}

      {groups.length === 0 && <p className="support-muted">No questions match. Try other words, or contact support.</p>}

      {groups.map((g) => (
        <section key={g.id} id={`faq-${g.id}`} className="faq-group" aria-labelledby={`faq-${g.id}-title`}>
          <h3 id={`faq-${g.id}-title`}>{g.title}</h3>
          {g.items.map((it) => {
            const key = `${g.id}:${it.q}`;
            const isOpen = open === key || Boolean(query.trim());
            return (
              <div key={key} className="faq-item">
                <button type="button" className="faq-question" aria-expanded={isOpen} onClick={() => setOpen(open === key ? null : key)}>
                  <span>{it.q}</span>
                  <span className="faq-toggle" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && <div className="faq-answer">{it.a}</div>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
