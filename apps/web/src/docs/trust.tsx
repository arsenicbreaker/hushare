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
];
