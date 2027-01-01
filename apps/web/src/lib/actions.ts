import { encodeAbiParameters, isAddress, isAddressEqual, parseEventLogs, zeroHash, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { confidentialAbi, giftAbi, GiftStatus, registryAbi, shelvesAbi } from "@hushare/shared/abi";
import { loadProfile, rememberGift, session, updateProfile, walletAccount } from "./account";
import { loadActivity, recordActivity } from "./activity";
import { unpackCard, type Card } from "@hushare/shared/card";
import { giftCode, giftIdIn } from "@hushare/shared/links";
import { placeOf, shelfOf, stockAt, STOCKS, worth } from "@hushare/shared/stocks";
import { CHAIN_ID, DEMO_DOLLARS, deployment, withRoom } from "./config";
import { decrypt, encrypt, getSession, publicClient } from "./fhe";
import { formatUnits6, UNIT } from "./money";
import { SingleFlight, readContiguousPages } from "./read-queue";
import {
  cardContext,
  decoyEphemeral,
  decryptCard,
  encryptCard,
  handleHash,
  joinEphemeral,
  linkGiftKey,
  normalizeHandle,
  openSealedGift,
  publicKeyToXY,
  sealToHandle,
  signClaim,
  signHandle,
  signRotation,
  splitEphemeral,
  xyToPublicKey,
  type GiftKey,
} from "@hushare/shared/keys";


class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function api<T>(path: string, payload?: object): Promise<T> {
  const response = await fetch(
    path,
    payload
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      : { cache: "no-store" },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.error ?? "The server did not answer. Try again.");
  return data as T;
}

async function confirmed(hash: Hex) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("The transaction failed. Nothing was moved.");
  return receipt;
}

const myContribution = (id: string) =>
  publicClient.readContract({
    address: deployment().gift,
    abi: giftAbi,
    functionName: "paidBy",
    args: [BigInt(id), getSession().account.address],
  });

export interface GiftView {
  id: string;
  creator: Address;
  deadline: Date;
  status: GiftStatus;
  givers: number;
  claimKey: Address;
  ephemeral: Hex;
  card: Hex;
  /** The four stocks it can hold. Public. */
  shelf: number;
  /** Which of the four it is. Encrypted. */
  pick: Hex;
  total: Hex;
  isOpen: boolean;
  /** Open with enough time left for the opening transaction to land. */
  isOpenable: boolean;
  isRefundable: boolean;
  /** This account put money in and has not got it back. Only checked once refunds are open. */
  isOwed: boolean;
}

const OPENING_TIME = 60_000;

const fetchGift = (id: string) => publicClient.readContract({
  address: deployment().gift, abi: giftAbi, functionName: "gifts", args: [BigInt(id)],
});
const giftReads = new SingleFlight<string, Awaited<ReturnType<typeof fetchGift>>>();

export async function readGift(id: string): Promise<GiftView | null> {
  if (!/^[1-9]\d{0,17}$/.test(id)) return null;
  // The raw gift is public; calculate time and account-specific flags after the shared read.
  const gift = await giftReads.run(deployment().gift + ":" + id, () => fetchGift(id));
  if (gift.status === GiftStatus.None) return null;
  const deadline = new Date(Number(gift.deadline) * 1000);
  const timeLeft = deadline.getTime() - Date.now();
  const isRefundable = gift.status === GiftStatus.Cancelled || (gift.status === GiftStatus.Open && timeLeft <= 0);
  return {
    ...gift,
    id,
    deadline,
    ephemeral: joinEphemeral(gift.ephemeralPrefix, gift.ephemeralX),
    isOpen: gift.status === GiftStatus.Open && timeLeft > 0,
    isOpenable: gift.status === GiftStatus.Open && timeLeft > OPENING_TIME,
    isRefundable,
    isOwed: isRefundable && (await myContribution(id)) !== zeroHash,
  };
}

/** What stands for a gift in every address of the site, so that nobody can count through them. */
export const codeOf = ({ id, claimKey }: Pick<GiftView, "id" | "claimKey">): string =>
  giftCode({ chainId: CHAIN_ID, contract: deployment().gift }, BigInt(id), claimKey);

/** The gift behind a code from a link. Null for a plain number, and for a code that somebody made up. */
export async function findGift(code: string): Promise<GiftView | null> {
  const id = giftIdIn(code);
  const gift = id === null ? null : await readGift(String(id));
  return gift && codeOf(gift) === code ? gift : null;
}

/** Public nodes can lag behind each other, so this reads again until the answer is there. */
async function seen<T>(read: () => Promise<T>, isThere: (value: T) => boolean, late: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const value = await read();
    if (isThere(value)) return value;
    if (attempt >= 20) throw new Error(late);
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
}

const readGas = () => publicClient.getBalance({ address: walletAccount(loadProfile()).address });

/**
 * Gas and demo dollars, once per account. The gas arrives last, so an account that has some got both.
 * The dollar balance cannot tell: opening a gift puts an encrypted zero in it.
 */
export async function ensureFunded(): Promise<void> {
  const to = walletAccount(loadProfile()).address;
  if ((await readGas()) === 0n) {
    await api("/api/faucet", { address: to });
    await seen(readGas, (gas) => gas > 0n, "Your account is not ready yet. Try again in a moment.");
    recordActivity(to, { kind: "faucet", label: "Welcome top-up", amount: `$${DEMO_DOLLARS}` });
  }
  if (!loadProfile().funded) updateProfile({ funded: true });
}

/** Tops up another 500 demo dollars (at most once per day) and refreshes the encrypted balance. */
export async function refillDemoDollars(): Promise<void> {
  const { cusdc } = deployment();
  const to = walletAccount(loadProfile()).address;
  const readHandle = () =>
    publicClient.readContract({
      address: cusdc,
      abi: confidentialAbi,
      functionName: "confidentialBalanceOf",
      args: [to],
    });
  const before = await readHandle();
  await api("/api/faucet", { address: to, mode: "refill" });
  await seen(
    readHandle,
    (now) => now !== before,
    "Your top-up was sent, but the network does not show it yet. Refresh in a moment.",
  );
  recordActivity(to, { kind: "refill", label: "Topped up balance", amount: `$${DEMO_DOLLARS}` });
  // The wallet refresh reads and decrypts this new handle once.
}

export async function lookupHandle(handle: string): Promise<Hex | null> {
  const [x, y] = await publicClient.readContract({
    address: deployment().registry,
    abi: registryAbi,
    functionName: "keyOf",
    args: [handleHash(handle)],
  });
  return x === zeroHash && y === zeroHash ? null : xyToPublicKey(x, y);
}

export async function registerHandle(input: string): Promise<string> {
  const handle = normalizeHandle(input);
  if (!handle) throw new Error("Use 3 to 20 letters, numbers or underscores.");
  const { handleKey } = loadProfile();
  const publicKey = privateKeyToAccount(handleKey).publicKey;
  const existing = await lookupHandle(handle);
  if (existing && existing !== publicKey) throw new Error(`@${handle} is taken.`);
  if (!existing) {
    const [x, y] = publicKeyToXY(publicKey);
    const signature = await signHandle(handleKey, CHAIN_ID, deployment().registry, handleHash(handle));
    // Nobody could send a gift to this handle before it existed, so the search for gifts starts here.
    // Read before registering. A node that is behind only makes the search start a little earlier.
    const before = Number(await publicClient.readContract({ address: deployment().gift, abi: giftAbi, functionName: "giftCount" }));
    await api("/api/handle", { handle, x, y, signature });
    updateProfile({ inbox: { next: before + 1, found: [] } });
  }
  updateProfile({ handle });
  return handle;
}

/** Gives the handle a new key, so an old recovery code cannot open gifts that are sent from now on. */
export async function rotateHandleKey(): Promise<void> {
  const { handle, handleKey, pastHandleKeys = [] } = loadProfile();
  if (!handle) throw new Error("Pick a handle first.");
  const { registry } = deployment();
  const hash = handleHash(handle);
  // An answer can get lost after the change went through, so see which key the handle has now.
  const known = await lookupHandle(handle);
  const current = [handleKey, ...pastHandleKeys].find((key) => privateKeyToAccount(key).publicKey === known);
  if (!current) throw new Error("This browser does not hold the key of your handle anymore.");
  const next = generatePrivateKey();
  const [x, y] = publicKeyToXY(privateKeyToAccount(next).publicKey);
  const turn = await publicClient.readContract({ address: registry, abi: registryAbi, functionName: "rotations", args: [hash] });
  const [signature, newSignature] = await Promise.all(
    [current, next].map((key) => signRotation(key, CHAIN_ID, registry, hash, [x, y], turn)),
  );
  // Kept before it is used, so a lost answer cannot lose the new key.
  const others = pastHandleKeys.filter((key) => key !== handleKey);
  updateProfile({ pastHandleKeys: [next, ...others] });
  await api("/api/handle", { handle, x, y, signature, newSignature });
  updateProfile({ handleKey: next, pastHandleKeys: [handleKey, ...others] });
}

export type Recipient = { kind: "handle"; handle: string } | { kind: "link"; name: string };

export interface CreatedGift {
  id: string;
  code: string;
  forName: string;
  contributePath: string;
  /** Only for gifts by link. Whoever holds it can open the gift. */
  openPath: string | null;
}

export async function createGift(
  input: { stock: number; card: string; deadline: Date; recipient: Recipient; initialAmount?: bigint },
  onStep: (step: string) => void,
): Promise<CreatedGift> {
  const { gift } = deployment();
  const { account, wallet } = getSession();
  const { recipient } = input;

  let claimKey: Address;
  let cardSecret: Hex;
  let ephemeral: Hex;
  let claimSecret: Hex | undefined;
  let linkSecret: Hex | undefined;
  if (recipient.kind === "handle") {
    const publicKey = await lookupHandle(recipient.handle);
    if (!publicKey) throw new Error(`Nobody uses @${recipient.handle} yet. Send a link instead.`);
    ({ claimKey, cardSecret, ephemeral, claimSecret } = sealToHandle(publicKey));
  } else {
    linkSecret = generatePrivateKey();
    claimKey = privateKeyToAccount(linkSecret).address;
    cardSecret = linkGiftKey(linkSecret).cardSecret;
    ephemeral = decoyEphemeral();
  }

  onStep("Getting your account ready");
  // A preflight is still required before creating a funded gift, but do not check gas twice.
  if (input.initialAmount && input.initialAmount > 0n) await requireDollars(input.initialAmount, onStep);
  else await ensureFunded();
  onStep("Sealing your card and stock pick in this browser");
  const [card, pick] = await Promise.all([
    encryptCard(cardSecret, cardContext(CHAIN_ID, gift, claimKey), input.card),
    encrypt("euint8", BigInt(placeOf(input.stock)), gift),
  ]);
  onStep("Putting the gift onchain");
  const call = {
    account,
    address: gift,
    abi: giftAbi,
    functionName: "create",
    args: [
      claimKey,
      BigInt(Math.floor(input.deadline.getTime() / 1000)),
      ...splitEphemeral(ephemeral),
      card,
      shelfOf(input.stock),
      pick.handle,
      pick.inputProof,
    ],
  } as const;
  const gas = withRoom(await publicClient.estimateContractGas(call));
  const receipt = await confirmed(await wallet.writeContract({ ...call, gas }));
  const [created] = parseEventLogs({ abi: giftAbi, eventName: "GiftCreated", logs: receipt.logs });
  const id = String(created.args.id);

  const forName = recipient.kind === "handle" ? `@${recipient.handle}` : recipient.name;
  // Remember the keys before anything else can fail, or the gift could not be opened.
  rememberGift({ id, role: "creator", forName, linkSecret, claimSecret });
  recordActivity(account.address, {
    kind: "wrap",
    label: `Wrapped gift for ${forName}`,
    hash: receipt.transactionHash,
  });
  // A contribution to a gift that the next node does not know yet would be refused. The gift exists either way.
  await seen(() => readGift(id), (found) => found !== null, "Not visible yet").catch(console.error);
  const code = codeOf({ id, claimKey });
  return { id, code, forName, ...giftPaths(code, { forName, linkSecret, claimSecret }) };
}

export function giftPaths(code: string, gift: { forName: string; linkSecret?: Hex; claimSecret?: Hex }) {
  const fragment = new URLSearchParams({ for: gift.forName });
  if (gift.claimSecret) fragment.set("c", gift.claimSecret);
  return {
    contributePath: `/g/${code}#${fragment}`,
    openPath: gift.linkSecret ? `/open/${code}#k=${gift.linkSecret}` : null,
  };
}

/** Always read the current encrypted balance pointer from the chain; only the immutable value is cached. */
const readDollarHandle = (address = getSession().account.address) =>
  publicClient.readContract({
    address: deployment().cusdc,
    abi: confidentialAbi,
    functionName: "confidentialBalanceOf",
    args: [address],
  });

export async function readDollars(): Promise<bigint> {
  const handle = await readDollarHandle();
  return (await decrypt([{ handle, contract: deployment().cusdc }]))[0];
}

/** What this account has put in a gift so far. Nobody else can decrypt it. */
export const readMyContribution = async (id: string): Promise<bigint> => decryptContribution(await myContribution(id));

const decryptContribution = async (handle: Hex): Promise<bigint> =>
  handle === zeroHash ? 0n : (await decrypt([{ handle, contract: deployment().gift }]))[0];

/** What this account can put in a gift. A new account gets its demo dollars when it first needs them. */
export async function readSpendable(): Promise<bigint> {
  if (session() === "out") return BigInt(DEMO_DOLLARS) * UNIT;
  const [dollars, gas] = await Promise.all([readDollars(), readGas()]);
  return gas === 0n ? dollars + BigInt(DEMO_DOLLARS) * UNIT : dollars;
}

/** Stops early when this account cannot pay `amount`, because a confidential transfer would silently move zero. */
export async function requireDollars(amount: bigint, onStep: (step: string) => void): Promise<void> {
  onStep("Getting your account ready");
  await ensureFunded();
  const balance = await readDollars();
  if (amount > balance) throw new Error(`You have $${formatUnits6(balance)} of demo dollars left.`);
}

export async function contribute(
  id: string,
  amount: bigint,
  forName: string,
  onStep: (step: string) => void,
): Promise<{ credited: bigint; hash: Hex }> {
  const { gift, cusdc } = deployment();
  const { account, wallet } = getSession();
  const [{ handle: handleBefore, before }] = await Promise.all([
    myContribution(id).then(async (handle) => ({ handle, before: await decryptContribution(handle) })),
    requireDollars(amount, onStep),
  ]);

  onStep("Encrypting your amount in this browser");
  const encrypted = await encrypt("euint64", amount, cusdc);
  onStep("Slipping it into the gift");
  const call = {
    account,
    address: cusdc,
    abi: [...confidentialAbi, ...giftAbi],
    functionName: "confidentialTransferAndCall",
    args: [gift, encrypted.handle, encrypted.inputProof, encodeAbiParameters([{ type: "uint256" }], [BigInt(id)])],
  } as const;
  const gas = withRoom(await publicClient.estimateContractGas(call));
  const hash = await wallet.writeContract({ ...call, gas });
  await confirmed(hash);
  rememberGift({ id, role: "giver", forName });

  // Confidential transfers move zero instead of failing, so check what really arrived.
  // Every contribution gets a new encrypted value, so the old one means this node is behind. Taking it
  // for an answer would say that nothing arrived, and invite people to pay twice.
  onStep("Checking what arrived");
  const handle = await seen(
    () => myContribution(id),
    (now) => now !== handleBefore,
    "Your part was sent, but the network does not show it yet. Look at your balance before you add more.",
  );
  const credited = (await decryptContribution(handle)) - before;
  if (credited > 0n) {
    recordActivity(account.address, {
      kind: "chip_in",
      label: `Chipped in for ${forName}`,
      amount: `$${formatUnits6(credited)}`,
      hash,
    });
  }
  return { credited, hash };
}

export interface OpenedGift {
  /** Null when the gift paid out dollars, because there was not enough of the stock left. */
  stock: number | null;
  shares: bigint;
  dollars: bigint;
  hash: Hex;
}

/** Reads the gift from the opening transaction. Only the recipient can decrypt these amounts. */
async function readOpened(hash: Hex, shelf: number): Promise<OpenedGift> {
  const { shelves, cusdc } = deployment();
  const me = getSession().account.address;
  const [receipt, tokens] = await Promise.all([
    confirmed(hash),
    publicClient.readContract({ address: shelves, abi: shelvesAbi, functionName: "tokensOf", args: [BigInt(shelf)] }),
  ]);
  const transfers = parseEventLogs({ abi: confidentialAbi, eventName: "ConfidentialTransfer", logs: receipt.logs });
  const findLog = (contract: Address) =>
    transfers.find((t) => isAddressEqual(t.address, contract) && isAddressEqual(t.args.to, me));
  const dollarLog = findLog(cusdc);
  if (!dollarLog) throw new Error("This gift was opened by a different account.");
  const present = tokens
    .map((contract, place) => ({ place, contract, log: findLog(contract) }))
    .filter((entry): entry is { place: number; contract: Address; log: NonNullable<typeof entry.log> } => Boolean(entry.log));
  const amounts = await decrypt([
    ...present.map(({ contract, log }) => ({ handle: log.args.amount, contract })),
    { handle: dollarLog.args.amount, contract: cusdc },
  ]);
  const dollars = amounts.pop()!;
  const found = amounts.findIndex((amount) => amount > 0n);
  const place = found < 0 ? -1 : present[found].place;
  return { stock: place < 0 ? null : stockAt(shelf, place), shares: found < 0 ? 0n : amounts[found], dollars, hash };
}

/** Stored while a claim is on its way, so a lost answer can be asked for again. */
const ASKED = "asked";
const openedKey = (id: string) => `hushare.opened.${deployment().gift}.${id}`;

export async function openGift(
  { id, shelf }: Pick<GiftView, "id" | "shelf">,
  key: GiftKey,
  forName: string,
  onStep: (step: string) => void,
): Promise<OpenedGift> {
  const { account } = getSession();
  const { gift } = deployment();
  let hash = localStorage.getItem(openedKey(id));
  if (!hash || hash === ASKED) {
    onStep("Untying the ribbon");
    const signature = await signClaim(key.privateKey, CHAIN_ID, gift, BigInt(id), account.address);
    localStorage.setItem(openedKey(id), ASKED);
    try {
      ({ hash } = await api<{ hash: Hex }>("/api/claim", { id, to: account.address, signature }));
    } catch (error) {
      if (error instanceof ApiError && error.status !== 502 && error.status !== 504) localStorage.removeItem(openedKey(id));
      throw error;
    }
    localStorage.setItem(openedKey(id), hash);
    rememberGift({ id, role: "recipient", forName });
  }
  onStep("Reading what is inside, for your eyes only");
  const result = await readOpened(hash as Hex, shelf);
  if (!loadActivity(account.address).some((item) => item.kind === "claim" && item.hash === result.hash)) {
    const amount =
      result.stock !== null
        ? `$${formatUnits6(worth(result.shares, STOCKS[result.stock]))}`
        : result.dollars > 0n
          ? `$${formatUnits6(result.dollars)}`
          : undefined;
    const label = result.stock !== null ? `Opened ${STOCKS[result.stock].symbol} gift` : "Opened gift";
    recordActivity(account.address, { kind: "claim", label, amount, hash: result.hash });
  }
  return result;
}

export const wasOpenedHere = (id: string) => localStorage.getItem(openedKey(id)) !== null;

export const readCard = (gift: GiftView, cardSecret: Hex): Promise<Card | null> =>
  decryptCard(cardSecret, cardContext(CHAIN_ID, deployment().gift, gift.claimKey), gift.card).then(unpackCard, () => null);

/** The key to a gift, when it was sent to this browser's handle. */
export function handleKeyFor(gift: Pick<GiftView, "ephemeral" | "claimKey">): GiftKey | null {
  const { handle, handleKey, pastHandleKeys = [] } = loadProfile();
  if (!handle) return null;
  try {
    for (const mine of [handleKey, ...pastHandleKeys]) {
      const key = openSealedGift(mine, gift.ephemeral);
      if (isAddressEqual(gift.claimKey, privateKeyToAccount(key.privateKey).address)) return key;
    }
  } catch {} // Anyone can put a broken key in their own gift.
  return null;
}

const PAGE = 100;
const inboxReads = new SingleFlight<string, string[]>();
const inboxScope = () => {
  if (session() !== "in") return null;
  const profile = loadProfile();
  if (!profile.handle) return null;
  return JSON.stringify([profile.walletKey, profile.handle, profile.handleKey, profile.pastHandleKeys ?? [], profile.contract]);
};

/**
 * Finds gifts locally, without telling a server which ones are for this handle. Concurrent screens
 * share a scan, and up to three pages are read together. Never skip a page when a public RPC lags.
 */
export function findMyGifts(): Promise<string[]> {
  const scope = inboxScope();
  if (!scope) return Promise.resolve([]);
  return inboxReads.run(scope, async () => {
    const address = deployment().gift;
    const count = Number(await publicClient.readContract({ address, abi: giftAbi, functionName: "giftCount" }));
    while (inboxScope() === scope && loadProfile().inbox.next <= count) {
      const { next } = loadProfile().inbox;
      const pages = await readContiguousPages(next, count, PAGE, 3, (first, size) =>
        publicClient.readContract({ address, abi: giftAbi, functionName: "giftsFrom", args: [BigInt(first), BigInt(size)] }),
      );
      // A new account, key rotation or another tab can invalidate a scan while it is in flight.
      if (inboxScope() !== scope || loadProfile().inbox.next !== next) break;
      const mine = pages.items.flatMap((gift, i) => {
        if (gift.status !== GiftStatus.Open) return [];
        return handleKeyFor({ claimKey: gift.claimKey, ephemeral: joinEphemeral(gift.ephemeralPrefix, gift.ephemeralX) })
          ? [String(next + i)]
          : [];
      });
      if (pages.next > next) {
        updateProfile({ inbox: { next: pages.next, found: [...new Set([...loadProfile().inbox.found, ...mine])] } });
      }
      if (pages.error) throw pages.error;
      if (pages.incomplete) break;
      // Yield to the UI between batches during a large first scan.
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return inboxScope() === scope ? loadProfile().inbox.found : [];
  });
}

export async function cancelGift(id: string): Promise<void> {
  const { account, wallet } = getSession();
  const call = {
    account,
    address: deployment().gift,
    abi: giftAbi,
    functionName: "cancel",
    args: [BigInt(id)],
  } as const;
  const gas = withRoom(await publicClient.estimateContractGas(call));
  const hash = await wallet.writeContract({ ...call, gas });
  await confirmed(hash);
  // Everyone gets their money back right away. If this fails, each giver can still ask for theirs.
  await api("/api/refund", { id }).catch(console.error);
  recordActivity(account.address, { kind: "refund", label: "Cancelled gift", hash });
}

/** Takes this account's part back and returns how much it was. Zero means it was already refunded. */
export async function refundMe(id: string, onStep: (step: string) => void): Promise<bigint> {
  onStep("Checking your part");
  const amount = await readMyContribution(id);
  if (amount > 0n) {
    onStep("Sending your money back");
    const me = getSession().account.address;
    await api("/api/refund", { id, giver: me });
    recordActivity(me, { kind: "refund", label: "Refunded gift", amount: `$${formatUnits6(amount)}` });
  }
  return amount;
}

const shortAddress = (value: Address) => `${value.slice(0, 6)}...${value.slice(-4)}`;

/** Sends confidential demo dollars directly to another wallet address via ERC-7984. */
export async function sendDemoDollars(
  to: Address,
  dollars: bigint,
  onStep?: (step: string) => void,
): Promise<Hex> {
  const step = onStep ?? (() => {});
  if (!isAddress(to)) throw new Error("Enter a valid 0x wallet address.");
  if (dollars <= 0n) throw new Error("Enter an amount greater than $0.");
  const { cusdc } = deployment();
  const { account, wallet } = getSession();
  if (isAddressEqual(to, account.address)) {
    throw new Error("Recipient address cannot be your own wallet.");
  }

  await requireDollars(dollars, step);
  const readHandle = () =>
    publicClient.readContract({
      address: cusdc,
      abi: confidentialAbi,
      functionName: "confidentialBalanceOf",
      args: [account.address],
    });
  const before = await readHandle();

  step("Encrypting your transfer in this browser");
  const encrypted = await encrypt("euint64", dollars, cusdc);
  step("Sending demo dollars");
  const call = {
    account,
    address: cusdc,
    abi: confidentialAbi,
    functionName: "confidentialTransfer",
    args: [to, encrypted.handle, encrypted.inputProof],
  } as const;
  const gas = withRoom(await publicClient.estimateContractGas(call));
  const hash = await wallet.writeContract({ ...call, gas });
  step("Confirming onchain");
  await confirmed(hash);
  recordActivity(account.address, {
    kind: "send",
    label: `Sent to ${shortAddress(to)}`,
    amount: `$${formatUnits6(dollars)}`,
    hash,
  });
  await seen(
    readHandle,
    (now) => now !== before,
    "Transfer sent, refreshing balance.",
  ).catch(() => undefined);
  // The wallet refresh reads and decrypts this new handle once.
  return hash;
}

export interface Holding {
  stock: number;
  shares: bigint;
}

const readHoldingHandles = (address = getSession().account.address) =>
  publicClient.readContract({
    address: deployment().shelves,
    abi: shelvesAbi,
    functionName: "balancesOf",
    args: [address],
  });

const holdingsOf = (stocks: readonly bigint[], amounts: readonly bigint[]): Holding[] =>
  stocks
    .map((stock, i) => ({ stock: Number(stock), shares: amounts[i] }))
    .filter((holding) => holding.shares > 0n)
    .sort((a, b) => a.stock - b.stock);

/** The stocks this account owns, in the order of the list. */
export async function readShares(): Promise<Holding[]> {
  const [stocks, tokens, balances] = await readHoldingHandles();
  const shares = await decrypt(balances.map((handle, i) => ({ handle, contract: tokens[i] })));
  return holdingsOf(stocks, shares);
}

/** Read both pointers concurrently and decrypt all missing values together in bounded batches. */
export async function readBalances(): Promise<{ dollars: bigint; shares: Holding[] }> {
  const address = getSession().account.address;
  const [dollarHandle, [stocks, tokens, balances]] = await Promise.all([
    readDollarHandle(address),
    readHoldingHandles(address),
  ]);
  const [dollars, ...amounts] = await decrypt([
    { handle: dollarHandle, contract: deployment().cusdc },
    ...balances.map((handle, i) => ({ handle, contract: tokens[i] })),
  ]);
  return { dollars, shares: holdingsOf(stocks, amounts) };
}

export const formatDeadline = (deadline: Date) =>
  deadline.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? ((error as { shortMessage?: string }).shortMessage ?? error.message) : String(error);
  if (/insufficient funds|exceeds the balance/i.test(message)) return "This account is out of test gas.";
  if (/GiftNotOpen/.test(message)) return "This gift is no longer open.";
  if (/EnforcedPause/.test(message)) return "New gifts are paused for now. Gifts that exist can still be opened or refunded.";
  return message.split("\n")[0].slice(0, 200);
}
