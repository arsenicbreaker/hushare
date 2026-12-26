import { encodeAbiParameters, isAddressEqual, parseEventLogs, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { confidentialAbi, giftAbi, GiftStatus, registryAbi } from "@hushare/shared/abi";
import { loadProfile, rememberGift, updateProfile, walletAccount } from "./account";
import { unpackCard, type Card } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/deployment";
import { CHAIN_ID, deployment, withRoom } from "./config";
import { decrypt, encrypt, getSession, publicClient } from "./fhe";
import {
  cardMessage,
  cardContext,
  decryptCard,
  encryptCard,
  handleHash,
  inboxMessage,
  linkGiftKey,
  normalizeHandle,
  openSealedGift,
  publicKeyToXY,
  sealToHandle,
  signClaim,
  signHandle,
  xyToPublicKey,
  type GiftKey,
} from "@hushare/shared/keys";

export const UNIT = 1_000_000n;
const ZERO = `0x${"0".repeat(64)}`;

async function api<T>(path: string, payload?: object): Promise<T> {
  const response = await fetch(path, payload ? { method: "POST", body: JSON.stringify(payload) } : { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "The server did not answer. Try again.");
  return data as T;
}

async function confirmed(hash: Hex) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("The transaction failed. Nothing was moved.");
  return receipt;
}

export interface GiftView {
  id: string;
  creator: Address;
  deadline: Date;
  status: GiftStatus;
  givers: number;
  claimKey: Address;
  pick: Hex;
  total: Hex;
  isOpen: boolean;
  isRefundable: boolean;
}

export async function readGift(id: string): Promise<GiftView | null> {
  if (!/^[1-9]\d{0,17}$/.test(id)) return null;
  const gift = await publicClient.readContract({
    address: deployment().gift,
    abi: giftAbi,
    functionName: "gifts",
    args: [BigInt(id)],
  });
  if (gift.status === GiftStatus.None) return null;
  const deadline = new Date(Number(gift.deadline) * 1000);
  const expired = deadline.getTime() <= Date.now();
  return {
    ...gift,
    id,
    deadline,
    isOpen: gift.status === GiftStatus.Open && !expired,
    isRefundable: gift.status === GiftStatus.Cancelled || (gift.status === GiftStatus.Open && expired),
  };
}

/** Gas and demo dollars, once per account. */
export async function ensureFunded(): Promise<void> {
  const profile = loadProfile();
  if (profile.funded) return;
  const account = walletAccount(profile).address;
  const wrapped = await publicClient.readContract({
    address: deployment().cusdc,
    abi: confidentialAbi,
    functionName: "confidentialBalanceOf",
    args: [account],
  });
  if (wrapped === ZERO) await api("/api/faucet", { address: account });
  updateProfile({ funded: true });
}

export async function lookupHandle(handle: string): Promise<Hex | null> {
  const [x, y] = await publicClient.readContract({
    address: deployment().registry,
    abi: registryAbi,
    functionName: "keyOf",
    args: [handleHash(handle)],
  });
  return x === ZERO && y === ZERO ? null : xyToPublicKey(x, y);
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
    await api("/api/handle", { handle, x, y, signature });
  }
  updateProfile({ handle });
  return handle;
}

export type Recipient = { kind: "handle"; handle: string } | { kind: "link"; name: string };

export interface CreatedGift {
  id: string;
  forName: string;
  contributePath: string;
  /** Only for gifts by link. Whoever holds it can open the gift. */
  openPath: string | null;
  cardSaved: boolean;
}

export async function createGift(
  input: { stock: number; card: string; deadline: Date; recipient: Recipient },
  onStep: (step: string) => void,
): Promise<CreatedGift> {
  const { gift } = deployment();
  const { account, wallet } = getSession();
  const { recipient } = input;

  let claimKey: Address;
  let cardSecret: Hex;
  let ephemeral: Hex | null = null;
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
  }

  onStep("Getting your account ready");
  await ensureFunded();
  onStep("Encrypting your stock pick in this browser");
  const pick = await encrypt("euint8", BigInt(input.stock), gift);
  onStep("Putting the gift onchain");
  const call = {
    account,
    address: gift,
    abi: giftAbi,
    functionName: "create",
    args: [claimKey, BigInt(Math.floor(input.deadline.getTime() / 1000)), pick.handle, pick.inputProof],
  } as const;
  const gas = withRoom(await publicClient.estimateContractGas(call));
  const receipt = await confirmed(await wallet.writeContract({ ...call, gas }));
  const [created] = parseEventLogs({ abi: giftAbi, eventName: "GiftCreated", logs: receipt.logs });
  const id = String(created.args.id);

  const forName = recipient.kind === "handle" ? `@${recipient.handle}` : recipient.name;
  // Remember the keys before anything else can fail, or the gift could not be opened.
  rememberGift({ id, role: "creator", forName, linkSecret, claimSecret });

  onStep("Sealing the card");
  const handle = recipient.kind === "handle" ? recipient.handle : null;
  const payload = { card: await encryptCard(cardSecret, cardContext(CHAIN_ID, gift, id), input.card), handle, ephemeral };
  const signature = await account.signMessage({ message: cardMessage(CHAIN_ID, gift, id, payload) });
  let cardSaved = false;
  for (let attempt = 0; attempt < 3 && !cardSaved; attempt++) {
    cardSaved = await api("/api/card", { id, ...payload, signature }).then(
      () => true,
      () => false,
    );
  }
  return { id, forName, ...giftPaths({ id, forName, linkSecret, claimSecret }), cardSaved };
}

export function giftPaths(gift: { id: string; forName: string; linkSecret?: Hex; claimSecret?: Hex }) {
  const fragment = new URLSearchParams({ for: gift.forName });
  if (gift.claimSecret) fragment.set("c", gift.claimSecret);
  return {
    contributePath: `/g/${gift.id}#${fragment}`,
    openPath: gift.linkSecret ? `/open/${gift.id}#k=${gift.linkSecret}` : null,
  };
}

export async function readDollars(): Promise<bigint> {
  const { cusdc } = deployment();
  const handle = await publicClient.readContract({
    address: cusdc,
    abi: confidentialAbi,
    functionName: "confidentialBalanceOf",
    args: [getSession().account.address],
  });
  return handle === ZERO ? 0n : (await decrypt([{ handle, contract: cusdc }]))[0];
}

/** What this account has put in a gift so far. Nobody else can decrypt it. */
export async function readMyContribution(id: string): Promise<bigint> {
  const { gift } = deployment();
  const handle = await publicClient.readContract({
    address: gift,
    abi: giftAbi,
    functionName: "paidBy",
    args: [BigInt(id), getSession().account.address],
  });
  return handle === ZERO ? 0n : (await decrypt([{ handle, contract: gift }]))[0];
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
  const [before] = await Promise.all([readMyContribution(id), requireDollars(amount, onStep)]);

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
  onStep("Checking what arrived");
  return { credited: (await readMyContribution(id)) - before, hash };
}

export interface OpenedGift {
  stock: number;
  shares: bigint;
  hash: Hex;
}

/** Reads the gift from the opening transaction. Only the recipient can decrypt these amounts. */
async function readOpened(hash: Hex): Promise<OpenedGift> {
  const { stocks } = deployment();
  const me = getSession().account.address;
  const receipt = await confirmed(hash);
  const transfers = parseEventLogs({ abi: confidentialAbi, eventName: "ConfidentialTransfer", logs: receipt.logs });
  const mine = stocks.map((contract) => {
    const log = transfers.find((t) => isAddressEqual(t.address, contract) && isAddressEqual(t.args.to, me));
    if (!log) throw new Error("This gift was opened by a different account.");
    return { handle: log.args.amount, contract };
  });
  const amounts = await decrypt(mine);
  const stock = amounts.findIndex((amount) => amount > 0n);
  return { stock: Math.max(stock, 0), shares: stock < 0 ? 0n : amounts[stock], hash };
}

/** Stored while a claim is on its way, so a lost answer can be asked for again. */
const ASKED = "asked";
const openedKey = (id: string) => `hushare.opened.${deployment().gift}.${id}`;

export async function openGift(
  id: string,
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
    ({ hash } = await api<{ hash: Hex }>("/api/claim", { id, to: account.address, signature }));
    localStorage.setItem(openedKey(id), hash);
    rememberGift({ id, role: "recipient", forName });
  }
  onStep("Reading what is inside, for your eyes only");
  return readOpened(hash as Hex);
}

export const wasOpenedHere = (id: string) => localStorage.getItem(openedKey(id)) !== null;

export async function readCard(id: string, cardSecret: Hex): Promise<Card | null> {
  const { card } = await api<{ card: Hex | null }>(`/api/card?id=${id}`);
  return card ? decryptCard(cardSecret, cardContext(CHAIN_ID, deployment().gift, id), card).then(unpackCard, () => null) : null;
}

export interface InboxGift {
  id: string;
  key: GiftKey;
}

/** Gifts sent to this handle, keeping only those our key can really open. */
export async function readInbox(): Promise<InboxGift[]> {
  const { handle, handleKey } = loadProfile();
  if (!handle) return [];
  const issuedAt = Date.now();
  const signature = await privateKeyToAccount(handleKey).signMessage({
    message: inboxMessage(CHAIN_ID, deployment().registry, handle, issuedAt),
  });
  const { gifts } = await api<{ gifts: { id: string; ephemeral: Hex }[] }>("/api/inbox", { handle, issuedAt, signature });
  const checked = await Promise.all(
    gifts.map(async ({ id, ephemeral }) => {
      const key = openSealedGift(handleKey, ephemeral);
      const gift = await readGift(id);
      return gift && isAddressEqual(gift.claimKey, privateKeyToAccount(key.privateKey).address) ? { id, key } : null;
    }),
  );
  return checked.filter((g) => g !== null);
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
  await confirmed(await wallet.writeContract({ ...call, gas }));
}

/** Takes this account's part back and returns how much it was. Zero means it was already refunded. */
export async function refundMe(id: string, forName: string, onStep: (step: string) => void): Promise<bigint> {
  onStep("Checking your part");
  const amount = await readMyContribution(id);
  if (amount > 0n) {
    onStep("Sending your money back");
    await api("/api/refund", { id, giver: getSession().account.address });
  }
  rememberGift({ id, role: "giver", forName, refunded: true });
  return amount;
}

export async function readShares(): Promise<bigint[]> {
  const { stocks } = deployment();
  const me = getSession().account.address;
  const handles = await Promise.all(
    stocks.map((contract) =>
      publicClient.readContract({ address: contract, abi: confidentialAbi, functionName: "confidentialBalanceOf", args: [me] }),
    ),
  );
  const known = handles.flatMap((handle, i) => (handle === ZERO ? [] : [{ handle, contract: stocks[i] }]));
  if (known.length === 0) return STOCKS.map(() => 0n);
  const values = await decrypt(known);
  return handles.map((handle) => (handle === ZERO ? 0n : values[known.findIndex((k) => k.handle === handle)]));
}

export function formatUnits6(value: bigint, digits = 2): string {
  return (Number(value) / 1e6).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

export const formatDeadline = (deadline: Date) =>
  deadline.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** "12.50" to 6-decimal units, or null when it is not a positive amount with at most two decimals. */
export function parseDollars(input: string): bigint | null {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const amount = BigInt(match[1]) * UNIT + BigInt((match[2] ?? "").padEnd(6, "0"));
  return amount > 0n ? amount : null;
}

export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? ((error as { shortMessage?: string }).shortMessage ?? error.message) : String(error);
  if (/insufficient funds|exceeds the balance/i.test(message)) return "This account is out of test gas.";
  if (/GiftNotOpen/.test(message)) return "This gift is no longer open.";
  return message.split("\n")[0].slice(0, 200);
}
