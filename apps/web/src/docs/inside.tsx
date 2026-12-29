import { Code, Flow, Note, Table, To, type DocPage } from "./parts";

export const INSIDE: DocPage[] = [
  {
    slug: "architecture",
    name: "Architecture",
    lead: "Four parts: your browser, a small server, contracts on BSC testnet, and Zama's network. Secrets are made and opened in the browser.",
    sections: [
      [
        "The path of a contribution",
        <Flow
          items={[
            ["Browser", "Encrypts the amount and signs the transaction."],
            ["cUSDCMock", "Moves the encrypted dollars to the gift."],
            ["HushareGift", "Adds them to your record and to the total."],
            ["Zama", "Does the encrypted maths, and lets you read your part."],
          ]}
        />,
      ],
      [
        "What each part does",
        <Table
          head={["Part", "Job", "If it goes down"]}
          rows={[
            ["Browser", "Makes keys, encrypts, signs, decrypts your own values", "Your account is in it, so keep a recovery code"],
            ["Next.js server", "Serves the pages, pays gas for opening, refunds, handles and new accounts", "Call the contract directly"],
            ["Postgres", "Daily limits, the first opening transaction, the last nonce", "The server cannot sponsor for a while"],
            ["HandleRegistry", "Maps a handle to a public key", "Lives as long as the chain"],
            ["HushareGift", "Holds the money and the rules", "Lives as long as the chain"],
            ["Zama network", "Encrypted maths and decryption for those who may read", "Money is safe, amounts cannot be read"],
          ]}
        />,
      ],
      [
        "Who pays the gas",
        <Table
          head={["Action", "Who sends it"]}
          rows={[
            ["Wrap, chip in, cancel", "Your own account, with the tBNB it got at the start"],
            ["Open, refund, register a handle", "The sponsor wallet of our server"],
          ]}
        />,
      ],
      [
        "The life of a gift",
        <>
          <Flow
            items={[
              ["Open", "Friends can chip in. The creator can cancel."],
              ["Claimed", "Opened in time. The stock is with the recipient."],
            ]}
          />
          <Flow
            items={[
              ["Open", "Nobody opens it, or the creator cancels."],
              ["Refundable", "The deadline passed, or the status is Cancelled."],
              ["Refunded", "Every giver has their dollars back."],
            ]}
          />
          <p>
            The contract stores only <code>Open</code>, <code>Claimed</code> and <code>Cancelled</code>. An expired gift is an open
            one whose deadline has passed.
          </p>
        </>,
      ],
      [
        "Why it is built this way",
        <Table
          head={["Choice", "Reason", "Price"]}
          rows={[
            ["Money stays in dollars until opening", "Refunds are exact", "The number of shares depends on the day of opening"],
            ["All four stocks of a shelf are transferred", "Nobody can see which one counts", "Opening costs more gas"],
            ["One-time keys for gifts to a handle", "The creator cannot take the gift, and strangers cannot see whom it is for", "The recipient has to register first"],
            ["Cards live on the chain", "A gift survives without our server", "Wrapping costs about 735,000 gas"],
            ["The limit is per giver, not per gift", "A limit on the total would let strangers guess it", "A gift has no upper limit"],
          ]}
        />,
      ],
    ],
  },
  {
    slug: "gift-keys",
    name: "Gift keys",
    lead: "Every gift has its own key pair. The contract knows the address of that key, and only a signature from it opens the gift.",
    sections: [
      [
        "Gifts to a handle",
        <>
          <p>
            The owner of a handle holds a secret key <code>m</code>. The registry stores the public key <code>M = m·G</code>, on
            the same curve that wallets use, secp256k1.
          </p>
          <ol>
            <li>
              The creator&apos;s browser makes a random key <code>e</code> and computes a shared secret <code>s = ECDH(e, M)</code>.
            </li>
            <li>
              From <code>s</code> come two secrets: <code>c</code> to build the gift key, and <code>k</code> to encrypt the card.
            </li>
            <li>
              The address of the gift key is that of the point <code>M + c·G</code>. It goes into the gift, together with the
              public part <code>e·G</code>.
            </li>
            <li>
              The recipient computes the same secret as <code>s = ECDH(m, e·G)</code>, and from it the private gift key{" "}
              <code>m + c</code>.
            </li>
          </ol>
          <p>
            The creator knows <code>c</code> but not <code>m</code>, so they cannot open the gift. Two gifts to the same person
            have different keys, and nobody can link them. The idea is the same as a stealth address.
          </p>
        </>,
      ],
      [
        "How the recipient finds it",
        <p>
          The recipient&apos;s browser reads all gifts from the chain, 100 at a time, and tries its key on each new one. No server
          is asked, so no server learns which gifts belong to whom.
        </p>,
      ],
      [
        "How givers check it",
        <p>
          The friends link carries <code>c</code> after the <code>#</code>. A giver&apos;s browser takes <code>M</code> from the
          registry and checks that <code>M + c·G</code> matches the key stored in the gift. The value <code>c</code> alone cannot
          open the gift or its card.
        </p>,
      ],
      [
        "Gifts by link",
        <p>
          Without a handle, the browser makes a random key and puts it in the gift link. The creator holds it, and that is why
          givers have to agree first. These gifts carry a random <code>e·G</code> as well, so from outside they look like gifts to
          a handle.
        </p>,
      ],
      [
        "The links",
        <Table
          head={["Link", "After the #"]}
          rows={[
            [<code key="a">/g/12</code>, "for: the name to show. c: the secret for the check, only for gifts to a handle"],
            [<code key="b">/open/12</code>, "k: the private key, only for gifts by link"],
            [<code key="c">/proof/12</code>, "Nothing"],
          ]}
        />,
      ],
      [
        "The card",
        <p>
          The card is text, <code>{'{ "design", "note" }'}</code>. It is padded to 256, 1,024 or 2,560 bytes, so its size does not
          give away the length of your note. Then it is encrypted with AES-GCM. The chain, the contract and the gift key are bound
          to it, so nobody can show the same card on another gift.
        </p>,
      ],
      [
        "The signature that opens a gift",
        <>
          <p>The gift key signs this message, in the way wallets sign plain messages:</p>
          <Code name="What is signed">{`keccak256(abi.encode(chainId, giftContract, giftId, recipient))`}</Code>
          <p>It works for one gift, one recipient, one contract and one chain.</p>
        </>,
      ],
      [
        "Registering a handle",
        <>
          <p>
            Registering takes two transactions, so nobody can see your handle and grab it first. The first stores only a hash of
            the handle, the key and a random number. The second reveals them, at least 10 seconds and at most one hour later.
          </p>
          <p>
            Changing the key of a handle needs a signature from the old key and one from the new key. That proves that somebody
            holds the new one. See <To page="contracts">Contracts</To> for the functions.
          </p>
        </>,
      ],
    ],
  },
  {
    slug: "encrypted-maths",
    name: "Encrypted maths",
    lead: "The contract adds, compares and divides numbers that it cannot read. This is how a gift is counted and paid out.",
    sections: [
      [
        "Adding a contribution",
        <>
          <p>
            For an amount <code>a</code>, your earlier part <code>p</code>, the total <code>T</code> and the limit{" "}
            <code>CAP</code> of $10,000:
          </p>
          <Code name="On encrypted numbers">{`ok     = a <= CAP - p
added  = ok ? a : 0
p      = p + added
T      = T + added`}</Code>
          <p>
            The contract cannot branch on <code>ok</code>, because it cannot read it. It picks between two encrypted values
            instead. The token gets <code>ok</code> back, still encrypted, and returns the money if it is false. From outside, an
            accepted and a refused contribution look the same.
          </p>
        </>,
      ],
      [
        "Why the limit is per giver",
        <p>
          You always learn whether your own contribution was accepted. With a limit on the total, a stranger could send amounts
          just under it and learn the total from the ones that bounce. A limit on your own part only tells you what you already
          know.
        </p>,
      ],
      [
        "Paying out",
        <>
          <Code name="For every stock i with price P[i]">{`shares[i] = (pick == i) ? T * 10^6 / P[i] : 0
send shares[i] to the recipient
send T dollars if no stock was delivered, otherwise send 0`}</Code>
          <p>
            The recipient gets five encrypted transfers, and only one of them is not zero. The multiplication uses 128 bits, so it
            cannot overflow. The result is rounded down, by less than one millionth of a share.
          </p>
          <Table
            head={["Example", "Amount"]}
            rows={[
              ["Ani, Budi and Citra put in", "$50, $30 and $20"],
              ["Total", "$100"],
              ["Stock and demo price", "mNVDA, $137.96"],
              ["The recipient gets", "0.724847 shares"],
            ]}
          />
        </>,
      ],
      [
        "Prices",
        <p>
          Prices come from feeds in the format of Chainlink, read at the moment of opening. On testnet they are fixed mock prices.
          The contract refuses a price that is older than one hour, below $1, zero or negative. It checks every stock, not just the
          picked one. A failure would otherwise reveal the pick.
        </p>,
      ],
      [
        "A transfer that moves nothing",
        <Note title="Read back what arrived" tone="sky">
          An encrypted transfer above your balance does not fail. It moves zero, because a failure would reveal your balance. Apps
          must therefore read <code>paidBy</code> afterwards to learn what was credited.
        </Note>,
      ],
      [
        "Who may read a value",
        <Table
          head={["Value", "Type", "Who may decrypt it"]}
          rows={[
            [<code key="a">pick</code>, "euint8", "The creator"],
            [<code key="b">paidBy(id, giver)</code>, "euint64", "That giver"],
            [<code key="c">total</code>, "euint64", "Nobody"],
            ["The transfers at opening", "euint64", "The recipient"],
          ]}
        />,
      ],
      [
        "What it costs",
        <>
          <p>Gas of real transactions on BSC testnet:</p>
          <Table
            head={["Action", "Gas"]}
            rows={[
              ["Wrap a gift on a new shelf (deploys 4 MockStock clones, 28 Dec)", "2,214,975"],
              ["Wrap a gift on an existing shelf (28 Dec)", "741,914"],
              ["First contribution (28 Dec)", "1,135,907"],
              ["Next giver (28 Dec)", "1,118,803"],
              ["Open a gift (28 Dec)", "2,465,411"],
              ["Cancel (27 Dec v2)", "28,274"],
              ["Refund two givers (27 Dec v2)", "725,187"],
            ]}
          />
          <p>
            Opening uses 10,076,544 transaction HCU (depth 3,338,064) of the 20,000,000 transaction limit (5,000,000 depth)
            that Zama allows in one transaction. That is why the stocks stand on shelves of four, and a gift says in public
            which shelf it is from.
          </p>
        </>,
      ],
    ],
  },
];
