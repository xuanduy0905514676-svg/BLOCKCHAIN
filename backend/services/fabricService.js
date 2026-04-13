import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { cloneSeedData } from './mockData.js';

const MOCK_MODE = process.env.MOCK_MODE !== 'false';
const mockState = cloneSeedData();

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }

  return JSON.stringify(value);
}

function maskMiddle(value, start = 3, end = 2) {
  if (!value) {
    return '';
  }

  if (value.length <= start + end) {
    return value;
  }

  return `${value.slice(0, start)}${'*'.repeat(Math.max(0, value.length - start - end))}${value.slice(-end)}`;
}

function buildTransactionPayload(transaction) {
  return {
    txId: transaction.txId,
    from: transaction.from,
    to: transaction.to,
    amount: Number(transaction.amount || 0),
    note: transaction.note || '',
    status: transaction.status,
    requestedAt: transaction.requestedAt || '',
    reviewedAt: transaction.reviewedAt || '',
    requestedBy: transaction.requestedBy || '',
    reviewedBy: transaction.reviewedBy || '',
  };
}

function buildLedgerBlocks() {
  const orderedTransactions = [...mockState.transactions]
    .sort((left, right) => new Date(left.requestedAt || 0).getTime() - new Date(right.requestedAt || 0).getTime());

  let previousHash = 'GENESIS';

  return orderedTransactions.map((transaction, index) => {
    const txHash = sha256(stableStringify(buildTransactionPayload(transaction)));
    const merkleRoot = sha256(`${txHash}|${sha256(`${transaction.from}|${transaction.to}|${transaction.amount}`)}`);
    const blockHash = sha256(`${index + 1}|${previousHash}|${merkleRoot}|${transaction.status}|${transaction.requestedAt || ''}|${transaction.reviewedAt || ''}`);

    const block = {
      blockNumber: 1057 + index,
      txId: transaction.txId,
      txHash,
      merkleRoot,
      previousHash,
      blockHash,
      anchorStatus: transaction.status === 'Committed' ? 'Anchored' : transaction.status === 'Rejected' ? 'Rejected off-chain' : 'Waiting approval',
      status: transaction.status,
      requestedAt: transaction.requestedAt || null,
      reviewedAt: transaction.reviewedAt || null,
    };

    previousHash = blockHash;
    return block;
  });
}

function decorateTransaction(transaction) {
  const ledgerBlock = buildLedgerBlocks().find((block) => block.txId === transaction.txId);

  return {
    ...transaction,
    txHash: ledgerBlock?.txHash || sha256(stableStringify(buildTransactionPayload(transaction))),
    blockNumber: ledgerBlock?.blockNumber || null,
    blockHash: ledgerBlock?.blockHash || null,
    previousHash: ledgerBlock?.previousHash || null,
    merkleRoot: ledgerBlock?.merkleRoot || null,
    anchorStatus: ledgerBlock?.anchorStatus || 'Pending',
  };
}

function buildSecurityOverview() {
  const blocks = buildLedgerBlocks();
  const latestBlock = blocks.at(-1) || null;
  const chainIntegrity = blocks.every((block, index) => index === 0 || block.previousHash === blocks[index - 1].blockHash);

  return {
    hashAlgorithm: 'SHA-256',
    recommendedCipher: 'AES-256-GCM',
    signatureScheme: 'ECDSA (de xuat cho production)',
    fieldLevelProtection: ['citizenID', 'phoneNumber', 'homeAddress'],
    chainIntegrity,
    ledgerHeight: blocks.length,
    latestBlockNumber: latestBlock?.blockNumber || 1056,
    latestBlockHash: latestBlock?.blockHash || 'GENESIS',
    pendingAnchors: mockState.transactions.filter((transaction) => transaction.status === 'Pending Approval').length,
    committedTransactions: mockState.transactions.filter((transaction) => transaction.status === 'Committed').length,
  };
}

function buildEkycProof(profile) {
  const sanitizedProfile = {
    docType: profile.docType,
    profileID: profile.profileID,
    customerName: profile.customerName,
    citizenID: profile.citizenID,
    homeAddress: profile.homeAddress,
    phoneNumber: profile.phoneNumber,
    owningBank: profile.owningBank,
    grantedBanks: [...(profile.grantedBanks || [])],
    status: profile.status,
    lastUpdated: profile.lastUpdated,
  };

  const payloadHash = sha256(stableStringify(sanitizedProfile));
  const consentHash = sha256(`${sanitizedProfile.profileID}|${sanitizedProfile.owningBank}|${(sanitizedProfile.grantedBanks || []).join('|')}|${sanitizedProfile.lastUpdated}`);
  const securityOverview = buildSecurityOverview();

  return {
    hashAlgorithm: 'SHA-256',
    payloadHash,
    consentHash,
    keyLabel: `KEY-${payloadHash.slice(0, 12).toUpperCase()}`,
    maskedProfile: {
      ...sanitizedProfile,
      citizenID: maskMiddle(sanitizedProfile.citizenID, 3, 3),
      phoneNumber: maskMiddle(sanitizedProfile.phoneNumber, 3, 2),
      homeAddress: sanitizedProfile.homeAddress ? `${sanitizedProfile.homeAddress.slice(0, 10)}...` : '',
    },
    anchor: {
      anchorId: `ANCHOR-${payloadHash.slice(0, 10).toUpperCase()}`,
      previousHash: securityOverview.latestBlockHash,
      previewBlockHash: sha256(`${payloadHash}|${consentHash}|${securityOverview.latestBlockHash}`),
      merkleLeaf: sha256(`${payloadHash}|${consentHash}`),
    },
    authorizedBanks: (sanitizedProfile.grantedBanks || []).map((bank) => ({
      bank,
      accessTokenHash: sha256(`${bank}|${sanitizedProfile.profileID}|${sanitizedProfile.lastUpdated}`).slice(0, 20),
      status: 'Authorized',
    })),
  };
}

function nextTxId() {
  return `TX${Math.floor(1000 + Math.random() * 9000)}`;
}

function getCustomerById(customerId) {
  return mockState.customers.find((customer) => customer.id === customerId);
}

function getTransactionById(txId) {
  return mockState.transactions.find((transaction) => transaction.txId === txId);
}

function validateTransferPayload({ from, to, amount }) {
  const sender = getCustomerById(from);
  const receiver = getCustomerById(to);
  const transferAmount = Number(amount);

  if (!sender) {
    throw new Error(`Khong tim thay tai khoan nguon ${from}.`);
  }

  if (!receiver) {
    throw new Error(`Khong tim thay tai khoan nhan ${to}.`);
  }

  if (sender.id === receiver.id) {
    throw new Error('Tai khoan nguon va tai khoan nhan khong duoc trung nhau.');
  }

  if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
    throw new Error('So tien giao dich phai lon hon 0.');
  }

  return {
    sender,
    receiver,
    transferAmount,
  };
}

function createTransferRequest({ from, to, amount, note = '', requestedBy = 'customer' }) {
  validateTransferPayload({ from, to, amount });

  const transferRequest = {
    txId: nextTxId(),
    from,
    to,
    amount: Number(amount),
    note,
    status: 'Pending Approval',
    requestedAt: new Date().toISOString(),
    requestedBy,
  };

  mockState.transactions.unshift(transferRequest);
  return transferRequest;
}

function reviewTransferRequest({ txId, action, reviewer = 'admin', note = '' }) {
  const transferRequest = getTransactionById(txId);

  if (!transferRequest) {
    throw new Error(`Khong tim thay yeu cau giao dich ${txId}.`);
  }

  if (transferRequest.status !== 'Pending Approval') {
    throw new Error(`Giao dich ${txId} da duoc xu ly truoc do.`);
  }

  const { sender, receiver, transferAmount } = validateTransferPayload(transferRequest);
  transferRequest.reviewedAt = new Date().toISOString();
  transferRequest.reviewedBy = reviewer;
  transferRequest.reviewNote = note;

  if (action === 'approve') {
    if (transferAmount > Number(sender.balance || 0)) {
      throw new Error(`Tai khoan ${sender.id} khong du so du de duyet giao dich.`);
    }

    sender.balance -= transferAmount;
    receiver.balance += transferAmount;
    transferRequest.status = 'Committed';

    return {
      message: `Da duyet giao dich ${txId}. So du da duoc cap nhat.`,
      transaction: transferRequest,
      balances: {
        from: { id: sender.id, balance: sender.balance },
        to: { id: receiver.id, balance: receiver.balance },
      },
    };
  }

  if (action === 'reject') {
    transferRequest.status = 'Rejected';

    return {
      message: `Da tu choi giao dich ${txId}.`,
      transaction: transferRequest,
    };
  }

  throw new Error(`Hanh dong ${action} khong hop le.`);
}

export async function enrollIdentity(payload) {
  if (MOCK_MODE) {
    await wait(400);
    return {
      message: `Enroll thanh cong cho ${payload.enrollId}`,
      identity: {
        enrollId: payload.enrollId,
        mspId: payload.mspId,
        role: payload.role,
        affiliation: payload.affiliation,
      },
    };
  }

  throw new Error('Chua tich hop Fabric CA that. Hay mo MOCK_MODE=true hoac bo sung fabric-ca-client.');
}

export async function queryChaincode({ chaincode, fn, args, identity }) {
  if (MOCK_MODE) {
    await wait(400);
    const securityOverview = buildSecurityOverview();
    return {
      chaincode,
      fn,
      args,
      identity,
      result: {
        latestBlock: securityOverview.latestBlockNumber,
        txCount: mockState.transactions.length,
        pendingTransfers: mockState.transactions.filter((transaction) => transaction.status === 'Pending Approval').length,
        customerCount: mockState.customers.length,
      },
    };
  }

  throw new Error('Chua tich hop Query that. Hay mo MOCK_MODE=true hoac bo sung fabric-network.');
}

export async function invokeChaincode({ chaincode, fn, args, identity }) {
  if (MOCK_MODE) {
    await wait(500);

    if (fn === 'TransferMoney') {
      const [from, to, amount, note = ''] = args;
      const transaction = createTransferRequest({
        from,
        to,
        amount,
        note,
        requestedBy: identity || 'customer',
      });

      return {
        txId: transaction.txId,
        message: 'Yeu cau chuyen tien da duoc gui cho admin xac nhan',
        chaincode,
        fn,
        args,
        identity,
        transaction: decorateTransaction(transaction),
      };
    }

    return {
      txId: nextTxId(),
      message: `Invoke ${fn} thanh cong`,
      chaincode,
      fn,
      args,
      identity,
    };
  }

  throw new Error('Chua tich hop Invoke that. Hay mo MOCK_MODE=true hoac bo sung fabric-network.');
}

export async function requestTransfer(payload) {
  if (MOCK_MODE) {
    await wait(400);
    const transaction = createTransferRequest({
      ...payload,
      requestedBy: payload.requestedBy || 'customer',
    });

    return {
      message: 'Khach hang da gui lenh chuyen tien. Dang cho admin xac nhan.',
      transaction: decorateTransaction(transaction),
    };
  }

  throw new Error('Chua tich hop request transfer that.');
}

export async function getCustomers() {
  return mockState.customers;
}

export async function getTransactions() {
  return mockState.transactions.map((transaction) => decorateTransaction(transaction));
}

export async function getPendingTransfers() {
  return mockState.transactions
    .filter((transaction) => transaction.status === 'Pending Approval')
    .map((transaction) => decorateTransaction(transaction));
}

export async function reviewPendingTransfer(payload) {
  if (MOCK_MODE) {
    await wait(300);
    const result = reviewTransferRequest(payload);

    return {
      ...result,
      transaction: decorateTransaction(result.transaction),
    };
  }

  throw new Error('Chua tich hop review transfer that.');
}

export async function getCustomerHistory(customerId) {
  return mockState.transactions
    .filter((transaction) => transaction.from === customerId || transaction.to === customerId)
    .map((transaction) => decorateTransaction(transaction));
}

export async function getSecurityOverview() {
  return buildSecurityOverview();
}

export async function getLedgerBlocks() {
  return buildLedgerBlocks().reverse();
}

export async function createEkycProof(payload) {
  if (MOCK_MODE) {
    await wait(200);
    return buildEkycProof(payload);
  }

  throw new Error('Chua tich hop e-KYC proof that.');
}

export function ensureWalletPath() {
  const walletPath = path.resolve(process.env.WALLET_PATH || './wallet');
  if (!fs.existsSync(walletPath)) {
    fs.mkdirSync(walletPath, { recursive: true });
  }
  return walletPath;
}
