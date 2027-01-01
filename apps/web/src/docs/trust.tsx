import { CODE } from "@/components/site";
import { Note, Out, Table, To, type DocPage } from "./parts";

export const TRUST: DocPage[] = [
  {
    slug: "privacy",
    name: "Who can see what",
    lead: "Hushare hides amounts, totals and stocks. It does not make you anonymous. This page lists both sides.",
    sections: [
      [
        "At a glance",
        <Table
          head={["Detail", "Public", "Creator", "Other givers", "Recipient", "Our server"]}
          rows={[
            ["What one giver put in", "No", "No", "No", "No", "No"],
            ["Total", "No", "No", "No", "After opening", "No"],
            ["Stock inside", "No", "Yes", "No", "After opening", "No"],
            ["Card and note", "No", "Yes", "No", "Yes", "No"],
            ["@handle a gift is for", "No", "Yes", "Yes", "Yes", "No"],
            ["Wallet addresses of givers, and when they gave", "Yes", "Yes", "Yes", "Yes", "Yes"],
            ["Number of givers", "Yes", "Yes", "Yes", "Yes", "Yes"],
            ["Wallet that opened the gift", "Yes", "Yes", "Yes", "Yes", "Yes"],
          ]}
        />,
      ],
      [
        "What can still be worked out",
        <ul>
          <li>
            <b>Small groups.</b> With two givers, anyone who learns the total and knows their own part also knows the other one.
            The recipient learns the total when they open the gift. The app warns you when there are fewer than three givers.
          </li>
          <li>
            <b>Timing.</b> Transactions that follow each other closely can be linked to each other.
          </li>
          <li>
            <b>Money going in.</b> Turning normal tokens into encrypted ones shows the amount. That is why every account gets the
            same demo dollars.
          </li>
          <li>
            <b>Money going out.</b> Turning encrypted shares back into normal tokens shows the stock and the amount.
          </li>
          <li>
            <b>The choice itself.</b> A gift says in public which shelf of four stocks it is from. Everyone knows that it
            holds one of those four, but not which one.
          </li>
        </ul>,
      ],
      [
        "What our server learns",
        <>
          <p>
            It sees your network address and the wallet address it pays gas for. To enforce daily limits it stores a scrambled
            form of the network address, and wipes it after a day, when the next request comes in.
          </p>
          <p>
            It never receives amounts, stocks, cards or gift keys. The secret part of a link comes after the <code>#</code>, and
            browsers do not send that part to a server.
          </p>
          <Note title="As long as the website is honest">
            Your browser runs the code that our site serves. If someone changed that code, it could leak what you type. The
            source is <Out href={CODE}>public</Out>, and you can run it yourself.
          </Note>
        </>,
      ],
      [
        "Other services",
        <Table
          head={["Service", "What it sees"]}
          rows={[
            ["Zama relayer", "Your network address, encrypted inputs, and signed requests to read your own values"],
            ["BSC testnet nodes", "Your network address and which gifts your browser reads"],
            ["Privy, only if you choose to log in", "Your email address and the address of the login wallet. It does not get your Hushare wallet address"],
          ]}
        />,
      ],
      [
        "Check it yourself",
        <p>
          Every gift has a page at <code>/proof/</code> followed by its number. It shows what the chain stores next to what your
          account may read. The app loads no analytics and no trackers.
        </p>,
      ],
    ],
  },
  {
    slug: "security",
    name: "Security",
    lead: "What protects a gift, whom you still have to trust, and what is not solved yet.",
    sections: [
      [
        "Status",
        <Note title="No outside audit yet">
          The contracts went through two rounds of internal review. The findings are fixed and covered by tests. Real money would
          need an outside auditor who knows FHE. The contracts refuse to run with mock stocks on a mainnet.
        </Note>,
      ],
      [
        "What the contract guarantees",
        <ol>
          <li>A giver&apos;s money can go to two places only: into the opened gift, or back to that giver.</li>
          <li>A gift is opened or refunded, never both.</li>
          <li>Whether a contribution is accepted depends only on that giver&apos;s own record. It says nothing about the total.</li>
          <li>The signature that opens a gift names the recipient, so nobody can copy it and send the gift elsewhere.</li>
          <li>The owner of the contract cannot touch the money of a gift that has not been opened.</li>
        </ol>,
      ],
      [
        "What the owner can do",
        <Table
          head={["Can", "Cannot"]}
          rows={[
            ["Pause new gifts and contributions", "Stop anyone from opening, cancelling or refunding"],
            ["Collect the dollars of opened gifts, at most once every 10 gifts", "Take dollars from a gift that is still closed"],
            ["Take back unsold stock, only while paused", "Change the tokens, the price sources, a recipient or a deadline"],
            ["Hand the role to a wallet that accepts it", "Give up the role and leave funds stuck"],
          ]}
        />,
      ],
      [
        "Whom you trust",
        <ul>
          <li>
            <b>Zama.</b> Its network does the encrypted maths and guards the decryption keys. If it stops, your money stays in the
            contract, but amounts cannot be read and contributions wait.
          </li>
          <li>
            <b>The website.</b> It handles your keys in your browser.
          </li>
          <li>
            <b>The creator, for gifts by link.</b> They hold the key. Gifts to an @handle do not have this problem.
          </li>
          <li>
            <b>Our server, for convenience only.</b> It pays gas. Without it you can still call the contract yourself.
          </li>
        </ul>,
      ],
      [
        "Known limits",
        <Table
          head={["Limit", "What it means"]}
          rows={[
            ["Handles are first come, first served", "The contract does not prove that @maya is a certain person"],
            ["A lost handle key is gone", "Without a recovery code, the handle cannot be recovered"],
            ["An owner who opens nine gifts of their own", "They could work out the total of the tenth when collecting"],
            ["One old price", "It holds back all gifts for a while, on purpose. Blocking only some would reveal their stock. After 7 days, gifts pay out dollars"],
            ["A plain transfer to the contract", "Money sent outside the app, without a gift number, is credited to nobody and cannot come back"],
          ]}
        />,
      ],
      [
        "Protection in the browser",
        <ul>
          <li>A content security policy limits which servers the page can talk to.</li>
          <li>No analytics, no ads, and no fonts from other servers.</li>
          <li>Pages never send their address to other sites.</li>
          <li>Notes from other people are always shown as plain text.</li>
          <li>With a password, the account is encrypted with AES-GCM and a key made with scrypt.</li>
        </ul>,
      ],
      [
        "Report a problem",
        <p>
          Found something? Open an issue on <Out href={`${CODE}/issues`}>GitHub</Out>. Leave out details that would let someone
          misuse it, and ask for a private way to share them. The full review, in Indonesian, is in{" "}
          <Out href={`${CODE}/blob/main/docs/CONTRACT-AUDIT.md`}>CONTRACT-AUDIT.md</Out>. For the way keys work, see{" "}
          <To page="gift-keys">Gift keys</To>.
        </p>,
      ],
    ],
  },
  {
    slug: "privacy-policy",
    name: "Privacy policy",
    lead: "What this website keeps about you, why, and how to remove it. Last changed on 28 December 2026.",
    sections: [
      [
        "Who runs this",
        <p>
          Hushare is a testnet demo by a small team, made for a hackathon. It is not a company and offers no financial service.
          Reach the team through <Out href={`${CODE}/issues`}>GitHub</Out>. That page is public, so leave personal details out.
        </p>,
      ],
      [
        "What we keep",
        <Table
          head={["Data", "Why", "How long"]}
          rows={[
            ["A scrambled form of your network address", "Daily limits, so nobody can empty the gas wallet", "One day. It is wiped at the next request after that"],
            ["Your wallet address, when you get demo dollars", "Each account gets them once", "As long as the demo runs"],
            ["The number of a gift, the wallet that opened it, and the transaction", "You can see your gift again after a lost connection. All of this is public on the chain too", "As long as the demo runs"],
            ["That a handle, an opening or a refund was paid for", "Daily limits", "About two days"],
            ["Encrypted account backup and pseudonymous identifier", "Restore synced handle, gifts and recent activity", "As long as the demo runs"],
          ]}
        />,
      ],
      [
        "What stays in your browser",
        <p>
          Your wallet key and local password stay in your browser. For Google or email accounts, your handle, handle keys,
          gifts and recent activity are backed up as encrypted data using a key derived in your browser. Our server stores
          encrypted data and a pseudonymous sync identifier, not the decrypted contents or your email address. Guest accounts
          remain local. We use no advertising, no analytics and no tracking cookies.
        </p>,
      ],
      [
        "Who else gets data",
        <p>
          The site is delivered through Cloudflare, which sees your network address. If you log in with Google or email, Privy
          handles that login and receives your email address. Zama and the public blockchain nodes see your network address and
          your requests. <To page="privacy">Who can see what</To> has the details.
        </p>,
      ],
      [
        "Google and email login",
        <p>
          The login only opens your account. We do not read your contacts, mail or files, we do not store your email address on our
          server, and we do not sell or share it.
        </p>,
      ],
      [
        "Removing your data",
        <ul>
          <li>Logging out in the app, or clearing the site data, removes everything in your browser. Copy your recovery code first.</li>
          <li>For accounts with login, encrypted backups remain after logging out. We cannot look up a backup by email or wallet address.</li>
          <li>For other server records, ask us on GitHub. Name the wallet address, not your name or email.</li>
          <li>What is on the blockchain is public and cannot be removed by anyone.</li>
        </ul>,
      ],
    ],
  },
  {
    slug: "terms",
    name: "Terms of use",
    lead: "The short rules for using this demo. Last changed on 28 December 2026.",
    sections: [
      [
        "It is a demo",
        <ul>
          <li>Everything runs on a test network. The dollars and stocks are mock tokens without value.</li>
          <li>Nothing here is a share, a security, an offer or financial advice, and nothing can be exchanged for money.</li>
          <li>The demo can change, pause or stop, and test data can disappear.</li>
        </ul>,
      ],
      [
        "Your part",
        <ul>
          <li>Never send real money or real tokens to an address you see here.</li>
          <li>Keep your recovery code and gift links safe. We do not have them and cannot restore them.</li>
          <li>Do not take handles to pretend to be someone else, and do not send unlawful or hurtful notes.</li>
          <li>Do not try to drain the demo or block it for others. To test its security, run your own copy.</li>
        </ul>,
      ],
      [
        "No guarantee",
        <p>
          The software comes as it is. The contracts have had no outside audit. As far as the law allows, the team is not liable
          for losses from using this demo.
        </p>,
      ],
    ],
  },
];
