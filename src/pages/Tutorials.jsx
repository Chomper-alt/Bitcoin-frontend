// src/pages/Tutorials.jsx
// Support > Guides: step-by-step walkthroughs of the site as it is now, each with a link to
// where the steps happen.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CreditCard, GraduationCap, LifeBuoy, LineChart, Smartphone, UserPlus, Users } from "lucide-react";
import "../styles/Support.css";

const GUIDES = [
  {
    id: "account",
    icon: UserPlus,
    title: "Create your account",
    steps: [
      "Tap Register and fill in your name, a username, your email and phone number, and a strong password you don't use anywhere else.",
      "Sign in. Your dashboard opens on the Overview page.",
      "Add a profile picture in Settings if you like (mentors' pictures appear on their cards).",
      "Forgot your password later? Use Forgot password on the sign-in page and follow the emailed link.",
    ],
    link: { to: "/register", label: "Register" },
  },
  {
    id: "free-books",
    icon: BookOpen,
    title: "Read Track 1 free",
    steps: [
      "Open Academy from your dashboard.",
      "Start with Book 1, What Markets Are. All of Track 1, Foundations (ten books), is free with any account.",
      "Books open five at a time. Finish the open books and the next five open a day later.",
      "Read each chapter to the end. A chapter counts as read when you reach its end, so take your time.",
      "Your progress is saved, and the library shows which books you've finished.",
    ],
    link: { to: "/dashboard/learn", label: "Open the Academy" },
  },
  {
    id: "plan",
    icon: CreditCard,
    title: "Get an Academy plan and pay with Bitcoin",
    steps: [
      "In the Academy, open Plans and choose 1 month (Tracks 1–3), 6 months (Tracks 1–5), 1 year or 5 years (every track).",
      "Read and accept the terms, then create the invoice.",
      "From any Bitcoin wallet, send the exact amount shown to the address shown, before the invoice expires.",
      "Access starts by itself after the payment's confirmations, usually 10 to 30 minutes. You can leave the page.",
      "Your receipt appears under Transactions → Receipts.",
    ],
    note: "Only pay to an invoice shown on the site. We never ask for payment anywhere else.",
    link: { to: "/dashboard/learn/plans", label: "See the plans" },
  },
  {
    id: "practice",
    icon: LineChart,
    title: "Practise trading without risking money",
    steps: [
      "Open Trade from your dashboard and choose Practice trading.",
      "Pick a market, choose buy or sell, enter the amount and place the trade. Prices are live market prices.",
      "Close the trade whenever you're ready; the result goes back to your practice balance.",
      "Want a fresh start? Reset the balance to 1,000, 10,000, 100,000 or 500,000 practice dollars.",
    ],
    note: "The practice balance isn't money and can't be withdrawn. It's for learning.",
    link: { to: "/dashboard/trade/demo", label: "Start practising" },
  },
  {
    id: "mentorship",
    icon: GraduationCap,
    title: "Join mentorship as a student",
    steps: [
      "Finish the published books in Academy Tracks 1–4 and close 100 practice trades. The Student mentorship page shows your progress.",
      "Choose a mentor. Each card shows their trading style, markets, record label and open places.",
      "Choose a plan (1, 3, 6 or 12 months) and the times you're free each week, and send your request.",
      "Your mentor proposes a weekly study plan. Once you agree, pay the plan's Bitcoin invoice on the site.",
      "Classes and live sessions then happen on MetaTrader X, on your agreed schedule.",
    ],
    note: "Mentors never ask for money, account access or chats outside the site. Report anyone who does.",
    link: { to: "/dashboard/mentorship/student", label: "Student mentorship" },
  },
  {
    id: "mentor",
    icon: Users,
    title: "Apply to become a mentor",
    steps: [
      "Open Mentorship and choose Apply to mentor.",
      "Describe your experience, the markets you trade and your trading style, and accept the mentorship rules.",
      "Optionally connect a read-only Binance or Bybit account so the owners can see your real results.",
      "The owners review applications and interview the candidates they shortlist.",
    ],
    link: { to: "/dashboard/mentorship/apply", label: "Apply to mentor" },
  },
  {
    id: "app",
    icon: Smartphone,
    title: "Put MetaTrader X on your phone",
    steps: [
      "Android: tap Download on Android on the Reviews page and install the app. If you had an app from before 4 December 2026, uninstall it first.",
      "iPhone: open metaxtrader.com in Safari, tap Share, then Add to Home Screen, then Add.",
      "Sign in once, and the app keeps your Academy progress, practice balance and mentorship.",
    ],
    link: { to: "/review", label: "Get the app" },
  },
  {
    id: "help",
    icon: LifeBuoy,
    title: "Get help from support",
    steps: [
      "Check the FAQ first: most questions are answered there.",
      "Otherwise open Contact support, choose a topic and describe the problem. For payments, include the invoice and transaction ID.",
      "Use the email address you can read: we reply by email.",
    ],
  },
];

export default function Tutorials({ onContact }) {
  const [open, setOpen] = useState(GUIDES[0].id);

  return (
    <div className="tutorials">
      <p className="support-muted">Step-by-step guides to the main parts of MetaTrader X.</p>
      {GUIDES.map((g) => {
        const isOpen = open === g.id;
        return (
          <div key={g.id} className={`tutorial-item ${isOpen ? "open" : ""}`}>
            <button type="button" className="tutorial-title" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
              <span className="tutorial-name">
                {React.createElement(g.icon, { size: 18, "aria-hidden": true })}
                {g.title}
              </span>
              <span className="tutorial-toggle" aria-hidden="true">{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen && (
              <div className="tutorial-content">
                <ol className="tutorial-steps">
                  {g.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                {g.note && <p className="tutorial-note">{g.note}</p>}
                {g.link && <Link to={g.link.to} className="support-btn">{g.link.label}</Link>}
                {g.id === "help" && onContact && (
                  <button type="button" className="support-btn" onClick={onContact}>Contact support</button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
