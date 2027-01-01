import { parseAbi } from "viem";

export const giftAbi = parseAbi([
  "struct Gift { address creator; uint64 deadline; uint8 status; uint24 givers; address claimKey; uint8 ephemeralPrefix; uint16 shelf; bytes32 ephemeralX; bytes32 pick; bytes32 total; bytes card; }",
  "function create(address claimKey, uint64 deadline, uint8 ephemeralPrefix, bytes32 ephemeralX, bytes card, uint16 shelf, bytes32 pick, bytes inputProof) returns (uint256 id)",
  "function claim(uint256 id, address to, bytes signature)",
  "function cancel(uint256 id)",
  "function refund(uint256 id, address giver)",
  "function refundMany(uint256 id, uint256 max)",
  "function refundsLeft(uint256 id) view returns (uint256)",
  "function gifts(uint256 id) view returns (Gift)",
  "function giftsFrom(uint256 first, uint256 count) view returns (Gift[])",
  "function paidBy(uint256 id, address giver) view returns (bytes32)",
  "function giftCount() view returns (uint256)",
  "function maxPriceAge() view returns (uint256)",
  "event GiftCreated(uint256 indexed id, address indexed creator, address claimKey, uint64 deadline)",
  "event GiftContributed(uint256 indexed id, address indexed giver)",
  "error InvalidShelf()",
  "error InvalidClaimKey()",
  "error InvalidEphemeral()",
  "error InvalidAmount()",
  "error CardTooLong()",
  "error InvalidDeadline()",
  "error InvalidRecipient()",
  "error InvalidSignature()",
  "error GiftNotOpen()",
  "error GiftEmpty()",
  "error NotCreator()",
  "error NotRefundable()",
  "error NothingToRefund()",
  "error PriceUnavailable(uint256 stock)",
  "error EnforcedPause()",
]);

export const shelvesAbi = parseAbi([
  "function tokensOf(uint256 shelf) view returns (address[4])",
  "function pricesOf(uint256 shelf) view returns (int256[4] answers, uint256[4] updatedAt)",
  "function preparedCount() view returns (uint256)",
  "function balancesOf(address account) view returns (uint256[] stocks, address[] tokens, bytes32[] balances)",
  "function balancesOfPage(address account, uint256 shelfOffset, uint256 shelfLimit) view returns (uint256[] stocks, address[] tokens, bytes32[] balances)",
]);

export const registryAbi = parseAbi([
  "function keyOf(bytes32 handleHash) view returns (bytes32 x, bytes32 y)",
  "function rotations(bytes32 handleHash) view returns (uint256)",
  "function REVEAL_DELAY() view returns (uint256)",
  "function committedAt(bytes32 commitment) view returns (uint256)",
  "function commit(bytes32 commitment)",
  "function register(bytes32 handleHash, bytes32 x, bytes32 y, bytes32 salt, bytes signature)",
  "function rotate(bytes32 handleHash, bytes32 x, bytes32 y, bytes signature, bytes newSignature)",
  "error AlreadyCommitted()",
  "error CommitFirst()",
  "error HandleTaken()",
  "error NotRegistered()",
  "error InvalidSignature()",
]);

export const confidentialAbi = parseAbi([
  "function confidentialTransfer(address to, bytes32 encryptedAmount, bytes inputProof) returns (bytes32)",
  "function confidentialTransferAndCall(address to, bytes32 encryptedAmount, bytes inputProof, bytes data) returns (bytes32)",
  "function confidentialBalanceOf(address account) view returns (bytes32)",
  "function wrap(address to, uint256 amount) returns (bytes32)",
  "event ConfidentialTransfer(address indexed from, address indexed to, bytes32 indexed amount)",
]);

export const erc20Abi = parseAbi([
  "function mint(address to, uint256 amount)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
]);

export enum GiftStatus {
  None,
  Open,
  Claimed,
  Cancelled,
}
