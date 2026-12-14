// src/legal/legalDocs.js
// The four legal documents shown at /terms, /privacy, /cookies and /risk. Each section's body is
// a list of paragraphs (strings) and bullet lists ({ list: [...] }).
// Keep these in step with what the site actually does: if a feature or a data use changes,
// update the matching document and its UPDATED date.

export const SUPPORT_EMAIL = "metaxtrades@gmail.com";
export const UPDATED = "14 December 2026";

const terms = {
  id: "terms",
  path: "/terms",
  label: "Terms & Conditions",
  title: "Terms and Conditions",
  summary: [
    "MetaTrader X is an education platform: the Academy library, practice trading with a virtual balance, and one-to-one mentorship.",
    "We are not a broker, exchange, wallet or investment adviser. We never take deposits, hold your crypto, manage money, sell signals or offer copy trading.",
    "Academy plans and mentorship are paid in Bitcoin through invoices on this site, and are non-refundable once they start (with one mentorship exception).",
    "Nothing here is financial advice. Any real trading you do, anywhere, is your own decision and your own risk.",
  ],
  sections: [
    {
      id: "about",
      title: "About these terms",
      body: [
        "These terms are an agreement between you and MetaTrader X (\"we\", \"us\") about your use of metaxtrader.com, the MetaTrader X app and everything offered through them (the \"Platform\").",
        "By creating an account or using the Platform you accept these terms, our Privacy Policy, our Cookie Policy and our Risk Disclosure. If you don't accept them, please don't use the Platform.",
      ],
    },
    {
      id: "what-we-are",
      title: "What MetaTrader X is, and isn't",
      body: [
        "MetaTrader X teaches people how crypto markets work. The Platform has three parts:",
        {
          list: [
            "The Academy: a library of books in tracks, from first principles to advanced trading. All of Track 1, Foundations, is free with any account; the other tracks come with a paid plan.",
            "Practice trading: trades placed at live market prices with a virtual balance, so you can learn without risking money.",
            "Mentorship: one-to-one study with an experienced trader reviewed by the MetaTrader X owners, for members who meet the entry requirements.",
          ],
        },
        "MetaTrader X is not a broker, exchange, bank, wallet provider, investment adviser or fund manager. We do not accept deposits, hold or look after your crypto, trade on your behalf, manage money, sell trading signals, offer copy trading, or promise or pay any returns.",
      ],
    },
    {
      id: "account",
      title: "Your account",
      body: [
        {
          list: [
            "You must be at least 18, or the age of majority where you live if that is higher, and able to enter a binding contract.",
            "The details you give us must be true and kept up to date. One account per person.",
            "Keep your password private and don't reuse it from another site. You are responsible for what happens on your account. Tell us straight away if you think someone else has used it.",
            "We will never ask for your password, private keys or seed words. Anyone who does is not us.",
          ],
        },
      ],
    },
    {
      id: "academy",
      title: "The Academy",
      body: [
        "A plan gives you access to the tracks shown with it, including books published later in those tracks, for the length of the plan. The current plans, prices and access rules are shown on the Plans page before you pay, and form part of these terms.",
        "Books open five at a time, in order. When you have finished the open books, the next five open 24 hours later. Books are read on the Platform; the 1-year and 5-year plans can also download PDFs of the books they have unlocked.",
        "Your access is a personal, non-transferable licence for your own learning. Chapters and PDFs are marked with your account ID. Sharing, reselling, copying or publishing them is not allowed, and we may end the access of an account whose material is shared.",
      ],
    },
    {
      id: "practice",
      title: "Practice trading",
      body: [
        "Practice trading uses a virtual balance in \"practice dollars\". It is not money and has no cash value. It cannot be deposited, withdrawn, transferred, sold or exchanged for anything, and it does not turn into a real balance.",
        "Prices come from live markets, but practice results leave out real-world conditions such as fees, slippage, liquidity and emotion. Good practice results do not mean you will make money trading for real.",
        "We may reset, correct or adjust practice balances and trades, for example to fix an error.",
      ],
    },
    {
      id: "mentorship",
      title: "Mentorship",
      body: [
        "Students can join once they meet the entry requirements shown on the Student mentorship page. A student and mentor agree a weekly study plan, and classes and live sessions take place on the Platform.",
        "\"One-to-one\" describes the teaching relationship: one mentor teaches one student. Live classes always have three people: the mentor, the student and a MetaTrader X moderator, who is there to protect the student and to make sure every class keeps to the Platform's teach-only policy. MetaTrader X will take disciplinary action against any mentor or student who breaks a rule in the agreement or rules they accepted, which may include a warning, suspension, ending the program or account, and reporting the matter to the relevant authorities.",
        "Mentors and students talk through the Platform's chat. Messages that appear to share contact details, ask for payments or account access, or move trading outside the Platform are flagged for a MetaTrader X moderator to review. The Platform may offer a Translate button that uses your device's own translator; translations are automatic and may contain mistakes.",
        "Mentors are experienced traders whose application, interview and, where they connect one, read-only exchange record have been reviewed by the owners. A mentor's record label describes what the owners reviewed. It is not a promise of future results, and mentors can be wrong.",
        "Mentorship is education only. It is not an investment, pays no returns and adds nothing to any trading balance. Mentors must never ask students for money, account access, passwords, keys or contact outside the Platform. Please report any mentor who does, through Support.",
        "If your mentor stops mentoring during your plan, the owners will assign you a new mentor or refund the unused time.",
      ],
    },
    {
      id: "hpdm",
      title: "High Profile Dedicated Mentorship (HPDM)",
      body: [
        "HPDM is a one-to-one program planned by the owners. It has no Academy or practice entry requirements, but it is for adults aged 18 and over.",
        "To request HPDM you fill in the request form and pay a $2,000 assessment fee in Bitcoin through the Platform. The owners then review your request with their mentors and either offer you a program or decline it.",
        "If the owners decline your request, the full assessment fee is refunded in Bitcoin to an address you give us. You are free to turn down an offer, or to withdraw at any point before your first month is paid; if you do, the full assessment fee is refunded in Bitcoin in the same way.",
        "An offer sets the strategy you will learn, your mentor, the program length and the monthly price, from $5,000 a month. The assessment fee is an advance: it is taken off your first month's invoice. Your referral discount applies to the monthly price.",
        "Before the program starts, you and your mentor both sign the teach-only, no-trading agreement shown on the Platform. Breaking it may end your program and access, and the matter may be reported to the relevant authorities.",
        "Each month is paid only through an invoice on the Platform and runs for 30 days. Never pay a mentor, or anyone else, directly. Mentors are paid by the owners and do not see what you pay.",
        "HPDM is education only. It is not an investment, pays no returns and promises no profits. Your program sets learning goals, not income targets. If your mentor stops mentoring during your program, the owners will assign you a new mentor or refund the unused time.",
      ],
    },
    {
      id: "mentors",
      title: "Mentor applicants and mentors",
      body: [
        "If you apply to mentor, the information you give must be true. You may connect a read-only Binance or Bybit API key so the owners can review your real trading record. Only connect a key with read-only permission. Never give us a key that can trade or withdraw.",
        "The owners decide who becomes a mentor, and may suspend or remove a mentor at any time, for example after a complaint or a breach of the mentorship rules you accepted when applying.",
      ],
    },
    {
      id: "shop",
      title: "Catalogue",
      body: [
        "The catalogue sells app themes (Personalization), digital collectibles (NFT) and growth items such as the EXP boost (Loyalty), paid in Bitcoin through an invoice on the Platform like other purchases. You can pay for several items with one invoice. Catalogue prices are fixed: the referral discount doesn't apply to them.",
        "Each item is bought once and stays on your account. Themes change how the app looks. The EXP boost gives you three times the usual XP (200% more) for chapters, books, tracks and practice wins from the day it is paid; it doesn't add XP for anything done before.",
        "XP and VIP levels measure learning activity, and with the EXP boost they also reflect that purchase. They are not a qualification or a measure of trading skill.",
        "Catalogue items have no cash value. They can't be sold, transferred, withdrawn or exchanged, and they unlock no trading, deposits or other financial features. Purchases are non-refundable once the item is on your account, except where the law where you live gives you a right to a refund.",
      ],
    },
    {
      id: "events",
      title: "Events, the crypto seminar and weekend classes",
      body: [
        "Passes are sold in the catalogue for one event or one weekend class each: an Event pass ($200), weekend class passes (a text pass with the class notes, $100, or a video pass to join live and watch the recording, notes included, $150), and crypto seminar passes from Common access (text, $100) to VIP access (a seat at the venue, $1,500) and travel packs. Each seminar level includes the ones below it.",
        "Weekend classes are hosted by MetaTrader X and taught by our mentors. Members with an active mentorship plan can join them without a ticket.",
        "Speakers named for an event are those who have confirmed. If a speaker can't attend, we may replace them; the event goes ahead.",
        "Links to streams, podcasts and recordings are for the pass holder only. Sharing them may end your access.",
        "If MetaTrader X cancels an event or class, passes for it are refunded in Bitcoin. In-person seats are limited; if the last seat goes before your payment confirms, that payment is refunded in Bitcoin.",
        "Travel packs (event seat, flight, hotel and meals) are booked by MetaTrader X with the details you give after paying. Each seminar shows its own refund terms for travel packs, which form part of these terms. Visas, insurance and travel documents are your responsibility unless the event's terms say otherwise.",
        "Events and classes are education only. Nothing said at them is investment advice or a promise of profit.",
      ],
    },
    {
      id: "collectibles",
      title: "Digital collectibles (NFT section)",
      body: [
        "The catalogue's NFT section sells digital collectibles recorded on the Platform. They are not blockchain tokens or NFTs on any blockchain, they are not held in a crypto wallet, and they are not an investment.",
        "Each collectible is made in an edition the owners choose (a set number of copies, or unlimited). Each copy you own has its own number and ID and is shown in My Collection. You can own one copy of each collectible. Rarity labels describe how many copies exist, not a value.",
        "Collectibles can't be resold, traded, transferred to another member, withdrawn or exchanged for money or anything else. The owners may give collectibles as gifts.",
        "Limited-edition copies are numbered in the order payments confirm. If an edition sells out before your payment confirms, the price of that collectible is refunded to you in Bitcoin.",
        "We may remove a collectible from an account where it was given by mistake or obtained through fraud or a breach of these terms. We may stop selling a collectible at any time; copies already owned stay in their owners' collections.",
      ],
    },
    {
      id: "payments",
      title: "Payments and refunds",
      body: [
        {
          list: [
            "Prices are shown in US dollars and paid in Bitcoin through an invoice created on the Platform. The invoice shows the exact amount, the address and when it expires.",
            "Send the exact amount to the address shown, before the invoice expires. Bitcoin payments can't be reversed. Payments sent to another address, to an expired or old invoice, or for the wrong amount may be lost, and we may not be able to recover them.",
            "You pay any network fee charged by your wallet. Access starts automatically once the payment has the required confirmations on the blockchain.",
            "Fees are non-refundable once access, a mentorship plan or a catalogue item has started, except as set out under Mentorship, HPDM and Digital collectibles above, or where the law where you live gives you a right to a refund.",
            "Only ever pay through an invoice shown on the Platform. We never ask for payment by message, email or any other way.",
          ],
        },
      ],
    },
    {
      id: "referrals",
      title: "Referral discount",
      body: [
        "You can invite friends with the link or code on your Referrals page. A friend counts once they register with your link or code and then either read every chapter of Track 1 (Foundations, free for everyone) to the end, or pay for any Academy or mentorship plan. Signing up alone, or reading only part of Track 1, doesn't count. Each friend counts once, whichever way and however many plans they buy, and you can't refer yourself.",
        "Each friend who counts gives you 1% off the price of your own Academy and mentorship plans, up to a maximum of 20%. Your discount doesn't expire and isn't used up when you buy.",
        "The discount is applied when you create an invoice. A plan you've already paid for keeps the price you paid, and any larger discount applies to your next purchase. If your discount grows while an invoice is unpaid, choosing the plan again gives you a new invoice at the lower price.",
        "The discount is only ever a lower plan price. It is not cash, credit or a balance, and it can't be transferred, withdrawn or exchanged. We may remove a discount gained through fake or duplicate accounts, or other abuse, and we may change or end the referral programme for future purchases, keeping any discount you have already earned.",
      ],
    },
    {
      id: "conduct",
      title: "Acceptable use",
      body: [
        "When using the Platform you must not:",
        {
          list: [
            "break the law, or use the Platform for fraud, money laundering or any other illegal purpose;",
            "ask other members for money, investments, account access or personal contact details, or promote other services, signals or schemes;",
            "harass, threaten or mislead other members, or pretend to be someone else, including MetaTrader X staff or a mentor;",
            "share or resell Academy material or your account;",
            "try to get around access rules, payments or security, or interfere with the Platform (for example by hacking, scraping or overloading it);",
            "create extra accounts to get around a suspension or a limit.",
          ],
        },
      ],
    },
    {
      id: "content",
      title: "What you send us",
      body: [
        "You keep ownership of what you send through the Platform, such as your profile picture, mentor profile, messages and support tickets. You allow us to store and show it as needed to run the Platform; for example, a mentor's picture, trading style and markets are shown to members.",
        "Don't send anything you don't have the right to share, or anything unlawful or offensive. We may remove content that breaks these terms.",
      ],
    },
    {
      id: "ip",
      title: "Our content",
      body: [
        "The Platform, its books, design, logos, text and software belong to MetaTrader X or its licensors and are protected by copyright and other laws. Apart from the personal use these terms allow, you may not copy, reproduce or distribute them without our written permission.",
      ],
    },
    {
      id: "advice",
      title: "No financial advice",
      body: [
        "Everything on the Platform, including books, practice tools, mentor sessions and support replies, is general education. It is not financial, investment, legal or tax advice and does not take your circumstances into account. Decide for yourself, and get independent advice if you need it, before risking real money. Read our Risk Disclosure.",
      ],
    },
    {
      id: "availability",
      title: "Availability and changes to the Platform",
      body: [
        "We work to keep the Platform available and accurate, but we don't promise that it will always be available, error-free or uninterrupted. We may change, add or remove features, books and plans. If we permanently remove something you have paid for while your plan is running, we will offer you a fair alternative or refund the unused time.",
      ],
    },
    {
      id: "closing",
      title: "Suspension and closing your account",
      body: [
        "You can close your account at any time by emailing us from the address on your account.",
        "We may suspend or close an account that breaks these terms, puts other members at risk, or where the law requires it. Where it is safe and lawful to do so, we will tell you why.",
      ],
    },
    {
      id: "liability",
      title: "Our liability",
      body: [
        "We are not responsible for losses from trading or investing you do anywhere, on any platform or exchange, including decisions you make after reading our books or speaking with a mentor.",
        "To the fullest extent the law allows, we are not liable for indirect or consequential losses, or for loss of profits, revenue or data. Our total liability to you for any claim is limited to the greater of the fees you paid us in the 12 months before the claim and USD 100.",
        "Nothing in these terms limits any liability that cannot be limited by law, or takes away rights you have as a consumer under the law where you live.",
      ],
    },
    {
      id: "law",
      title: "Governing law and disputes",
      body: [
        "These terms are governed by the laws of England and Wales. If you have a complaint, please contact us first so we can try to put it right. Any dispute we can't resolve together will be decided by the courts of England and Wales, unless the law where you live gives you the right to bring it in your local courts.",
      ],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      body: [
        "We may update these terms. We will post the new version here with a new date and, for significant changes, tell signed-in members on the Platform or by email. If you keep using the Platform after a change takes effect, the new terms apply. If you don't accept them, you can close your account.",
      ],
    },
  ],
};

const privacy = {
  id: "privacy",
  path: "/privacy",
  label: "Privacy Policy",
  title: "Privacy Policy",
  summary: [
    "We collect what we need to run your account, the Academy, practice trading, mentorship, payments and support.",
    "We don't sell your data, show adverts or use tracking or analytics cookies.",
    "Your password is stored encrypted (hashed). Mentor applicants' exchange keys are encrypted and read-only.",
    "You can ask to see, correct or delete your data by emailing us.",
  ],
  sections: [
    {
      id: "who",
      title: "Who we are",
      body: [
        "MetaTrader X (\"we\", \"us\") runs metaxtrader.com and the MetaTrader X app, and is responsible for the personal data described here. Questions about privacy go to the email address at the end of this page.",
      ],
    },
    {
      id: "collect",
      title: "What we collect",
      body: [
        {
          list: [
            "Account details: your first and last name, username, email address, phone number, country and password. The password is stored only as a secure hash, never as plain text.",
            "Profile: your profile picture, if you add one, and your referral code and who referred you, if anyone.",
            "Learning: the plans you hold, the books and chapters you have opened and finished, and when.",
            "Practice trading: your practice balance and the practice trades you place.",
            "Mentorship: for students, your requests, plan, availability, agreed study plan and progress; for mentor applicants and mentors, your application, experience, trading style, markets, interview notes, profile and activity log.",
            "Events: the passes you hold and, for travel packs, the booking details you give (full name as on your passport, departure city or airport, nationality, phone, dietary needs and notes). We use these only to book your trip and share them with the airline and hotel for that purpose. We don't collect passport numbers on the Platform.",
            "Mentorship chat: the messages you send and receive, when, the chat language you choose, and when you last read each chat. Messages that look like contact details, payments, wallet addresses, outside links or account access are flagged automatically. MetaTrader X moderators (admins) review flagged messages and may read the whole chat to do so; each time they open a chat is recorded. Translations made with the Translate button happen on your device and are not stored.",
            "HPDM: the request form you fill in (your full name, date of birth, country, time zone, language, wake and sleep times, study time, trading experience and style, platforms and markets, your goal and aim, and, if you choose to give them, ranges for your past trading results and planned capital), the owners' review notes and offer, your signed agreement (the name you typed, when, and your IP address) and, if a refund is due, the Bitcoin address you give for it.",
            "Exchange records: if a mentor applicant connects a read-only Binance or Bybit API key, the key (stored encrypted) and the trade history and account summaries read with it.",
            "Payments: your invoices, the Bitcoin address and amount for each, and the transaction ID and confirmations. Bitcoin transactions are public on the blockchain by design.",
            "Support: the name, email address and message in each ticket you send, and our replies.",
            "Technical data: your IP address, device and browser details and request logs, which our servers record to run the Platform, limit abuse and keep it secure.",
          ],
        },
      ],
    },
    {
      id: "use",
      title: "How we use it",
      body: [
        {
          list: [
            "To create and run your account and give you the access you have paid for (to perform our contract with you).",
            "To match students with mentors, run classes and review mentor applications and records (contract, and our legitimate interest in keeping mentorship safe and good quality).",
            "To create invoices and confirm Bitcoin payments (contract, and keeping records the law requires).",
            "To answer support tickets and send service emails, such as password resets (contract).",
            "To keep the Platform secure, prevent fraud and scams, and enforce our terms (legitimate interests).",
            "To meet legal obligations, for example accounting records or lawful requests from authorities.",
          ],
        },
        "We don't use your data for advertising, and we don't make automated decisions about you that have legal or similarly significant effects.",
      ],
    },
    {
      id: "share",
      title: "Who can see it",
      body: [
        {
          list: [
            "The MetaTrader X owners and staff, as their role needs.",
            "The friend who invited you, if you signed up with their link or code: they see your first name and last initial, when you joined, and whether you have finished Track 1 or started a plan (not which plan or what you paid).",
            "Your mentor or students: a mentor sees what they need to teach you, such as your name, picture, availability, study plan and progress. Mentors' names, pictures, trading styles, markets and record labels are shown to members choosing a mentor.",
            "For HPDM, your mentor also sees your learning profile from the request form (such as your age, country, time zone, experience, style, markets, goal and aim), but never your trading results, planned capital, the owners' notes or what you pay.",
            "Service providers who run parts of the Platform for us, such as hosting, database and email delivery, under agreements that let them use your data only to provide that service.",
            "Binance or Bybit, only when a mentor applicant connects a read-only key, to read that account's record.",
            "Authorities or others where the law requires it, or where needed to protect members or the Platform from fraud or harm.",
          ],
        },
        "We never sell or rent your personal data.",
      ],
    },
    {
      id: "transfers",
      title: "International transfers",
      body: [
        "Our service providers may store or process data in countries other than yours, including outside the UK and the European Economic Area. Where they do, we rely on appropriate safeguards, such as standard contractual clauses, to protect it.",
      ],
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: [
        "We keep your account data while your account is open. When you close your account, we delete or anonymise your personal data within a reasonable time, except what we must keep longer: payment and invoice records for as long as accounting and tax laws require, and records needed to deal with fraud, disputes or legal claims. Support tickets are kept for as long as they are needed to help you, and server logs for a short period.",
      ],
    },
    {
      id: "security",
      title: "How we protect it",
      body: [
        "Passwords are hashed, exchange keys are encrypted, connections use HTTPS, and access to member data is limited to people who need it. No system is perfectly secure, so please use a strong password you don't use elsewhere, and tell us straight away if you notice anything suspicious.",
      ],
    },
    {
      id: "rights",
      title: "Your rights",
      body: [
        "Depending on where you live, you can ask us to:",
        {
          list: [
            "give you a copy of your personal data;",
            "correct data that is wrong or incomplete;",
            "delete your data, or close your account;",
            "restrict or object to how we use it;",
            "send your data to you or another service in a usable format.",
          ],
        },
        "Email us from the address on your account and we will reply within one month. You can also complain to your local data protection authority (in the UK, the Information Commissioner's Office), but we'd appreciate the chance to put things right first.",
      ],
    },
    {
      id: "children",
      title: "Children",
      body: [
        "The Platform is for adults aged 18 and over. We don't knowingly collect data from children. If you believe a child has created an account, contact us and we will delete it.",
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: [
        "We will post any changes here with a new date and, for significant changes, tell signed-in members on the Platform or by email.",
      ],
    },
  ],
};

const cookies = {
  id: "cookies",
  path: "/cookies",
  label: "Cookie Policy",
  title: "Cookie Policy",
  summary: [
    "We don't use advertising, analytics or tracking cookies, and no third-party trackers load on the Platform.",
    "We only store what is needed to keep you signed in and remember your settings.",
    "Because everything we store is necessary for the Platform to work, there is no cookie banner to accept.",
  ],
  sections: [
    {
      id: "what",
      title: "Cookies and similar storage",
      body: [
        "Cookies are small files a website saves in your browser. Browsers also have \"local storage\", which works in a similar way. This policy covers both.",
      ],
    },
    {
      id: "use",
      title: "What we store",
      body: [
        "We store only these items, all needed for the Platform to work:",
        {
          list: [
            "token: your sign-in token, which keeps you signed in. It is removed when you sign out and expires after 30 days.",
            "userInfo: a copy of your basic account details, so pages load quickly. Removed when you sign out.",
            "theme: whether you chose the light or dark theme.",
            "demoBalance: your practice balance for practice trading on this device.",
          ],
        },
        "Our servers can also accept a sign-in cookie that does the same job as the sign-in token. It is used only to keep you signed in.",
      ],
    },
    {
      id: "none",
      title: "What we don't use",
      body: [
        "We don't use cookies or storage for advertising, analytics, tracking you across other websites or building profiles of you, and we don't load third-party tracking scripts. If that ever changes, we will update this policy first and ask for your consent where the law requires it.",
      ],
    },
    {
      id: "control",
      title: "Your choices",
      body: [
        "Signing out removes your sign-in details from the browser. You can also clear cookies and site data at any time in your browser's settings, or block them entirely. If you do, you will need to sign in again, your theme choice will reset, and the Platform may not work properly while storage is blocked.",
      ],
    },
  ],
};

const risk = {
  id: "risk",
  path: "/risk",
  label: "Risk Disclosure",
  title: "Risk Disclosure",
  summary: [
    "Crypto prices are highly volatile. If you trade with real money, you can lose some or all of it.",
    "MetaTrader X teaches; it doesn't advise. Nothing on the Platform is financial advice.",
    "Practice results and mentors' past records do not predict your real results.",
    "Only ever risk money you can afford to lose completely.",
  ],
  sections: [
    {
      id: "purpose",
      title: "Why this matters",
      body: [
        "MetaTrader X is an education platform. You can learn and practise here without risking any money. But many members go on to trade with real money on other platforms, and you should understand the risks before you do.",
      ],
    },
    {
      id: "market",
      title: "Risks of trading crypto",
      body: [
        {
          list: [
            "Volatility: crypto prices can move sharply in minutes, and can fall to close to zero.",
            "Leverage and derivatives: futures, margin and other leveraged products multiply losses as well as gains. You can lose more than you put in, and positions can be closed automatically at a loss.",
            "Liquidity: in fast or thin markets you may not be able to buy or sell at the price you expect, or at all.",
            "Platforms and custody: exchanges and wallets can fail, freeze withdrawals or be hacked. Crypto held with a third party may not be protected by any compensation scheme.",
            "Irreversible transactions: crypto sent to the wrong address, or to a scammer, is usually gone for good.",
            "Regulation and tax: rules differ between countries and can change, and may affect your ability to trade. You are responsible for any tax on your trading.",
            "Scams: fake investment schemes, \"guaranteed returns\", account managers and impostors are common in crypto.",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Practice is not the same as real trading",
      body: [
        "Practice trading uses live prices, but no real money. It leaves out fees, slippage, the difficulty of filling orders, and the pressure of risking your own money. Many people who do well in practice do worse with real money. Treat practice results as training, not proof.",
      ],
    },
    {
      id: "education",
      title: "Education, not advice",
      body: [
        "Our books, practice tools, mentor sessions and support replies are general education. They don't take your finances, goals or circumstances into account, and they are not a recommendation to buy, sell or hold anything. Mentors share their own experience and can be wrong. A mentor's past record does not guarantee future results, for them or for you.",
        "Before trading with real money, think about whether it suits your circumstances, and consider getting advice from an independent, properly authorised financial adviser.",
      ],
    },
    {
      id: "payments",
      title: "Paying us in Bitcoin",
      body: [
        "Academy plans and mentorship are paid in Bitcoin. The amount on an invoice is fixed in Bitcoin until it expires, and Bitcoin payments can't be reversed. Always check the amount and the address on the invoice on the Platform before you pay.",
      ],
    },
    {
      id: "protect",
      title: "Protect yourself",
      body: [
        {
          list: [
            "Only risk money you can afford to lose completely, and never borrow to trade.",
            "MetaTrader X never takes deposits, manages money, sells signals or offers copy trading. Anyone offering these in our name is not us.",
            "We, and our mentors, will never ask for your passwords, private keys, seed words, exchange access or payment outside an invoice on the Platform.",
            "If something sounds too good to be true, it is. Report anything suspicious through Support.",
          ],
        },
      ],
    },
  ],
};

export const LEGAL_DOCS = [terms, privacy, cookies, risk];
