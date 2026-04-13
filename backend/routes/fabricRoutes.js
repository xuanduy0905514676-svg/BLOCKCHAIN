import { Router } from 'express';
import {
  enrollIdentity,
  queryChaincode,
  invokeChaincode,
  requestTransfer,
  getCustomers,
  getTransactions,
  getPendingTransfers,
  reviewPendingTransfer,
  getSecurityOverview,
  getLedgerBlocks,
  createEkycProof,
  getCustomerHistory,
} from '../services/fabricService.js';

const router = Router();

router.post('/ca/enroll', async (req, res, next) => {
  try {
    const data = await enrollIdentity(req.body);
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.post('/query', async (req, res, next) => {
  try {
    const { chaincode, fn, args = [], identity = 'admin' } = req.body;
    const data = await queryChaincode({ chaincode, fn, args, identity });
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.post('/invoke', async (req, res, next) => {
  try {
    const { chaincode, fn, args = [], identity = 'admin' } = req.body;
    const data = await invokeChaincode({ chaincode, fn, args, identity });
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.post('/transfers/request', async (req, res, next) => {
  try {
    const data = await requestTransfer(req.body);
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.post('/ekyc/proof', async (req, res, next) => {
  try {
    const data = await createEkycProof(req.body);
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.get('/customers', async (req, res, next) => {
  try {
    const data = await getCustomers();
    res.json({ ok: true, items: data });
  } catch (error) {
    next(error);
  }
});

router.get('/transactions', async (req, res, next) => {
  try {
    const data = await getTransactions();
    res.json({ ok: true, items: data });
  } catch (error) {
    next(error);
  }
});

router.get('/transfers/pending', async (req, res, next) => {
  try {
    const data = await getPendingTransfers();
    res.json({ ok: true, items: data });
  } catch (error) {
    next(error);
  }
});

router.post('/transfers/:txId/review', async (req, res, next) => {
  try {
    const data = await reviewPendingTransfer({
      txId: req.params.txId,
      ...req.body,
    });
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.get('/security/overview', async (req, res, next) => {
  try {
    const data = await getSecurityOverview();
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
});

router.get('/ledger/blocks', async (req, res, next) => {
  try {
    const data = await getLedgerBlocks();
    res.json({ ok: true, items: data });
  } catch (error) {
    next(error);
  }
});

router.get('/customers/:id/history', async (req, res, next) => {
  try {
    const data = await getCustomerHistory(req.params.id);
    res.json({ ok: true, items: data });
  } catch (error) {
    next(error);
  }
});

export default router;
