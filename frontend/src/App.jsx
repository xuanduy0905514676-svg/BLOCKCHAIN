import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import StatCard from './components/StatCard';
import Panel from './components/Panel';

const money = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(n || 0));

const ekycTemplate = {
  docType: 'kycProfile',
  profileID: 'KYC-07920261234',
  customerName: 'Nguyen Van Manh',
  citizenID: '079099001234',
  homeAddress: '123 Quan 1, TP.HCM',
  phoneNumber: '0901234567',
  owningBank: 'Vietcombank',
  grantedBanks: ['ACB', 'Techcombank', 'Shinhhan Bank', 'Viettinbank', 'VPBank', 'MB Bank'],
  status: 'ACTIVE',
  lastUpdated: '2026-04-09T21:46:00Z',
};

const ekycBankOptions = [
  'ACB',
  'Techcombank',
  'Shinhhan Bank',
  'Viettinbank',
  'VPBank',
  'MB Bank',
  'BIDV',
  'Sacombank',
];

const bankDirectory = ['Vietcombank', ...ekycBankOptions];

const ekycPresetProfiles = [
  {
    label: 'Khach hang ca nhan',
    data: {
      docType: 'kycProfile',
      profileID: 'KYC-079099001234',
      customerName: 'Nguyen Van A',
      citizenID: '079099001234',
      homeAddress: '12 Nguyen Hue, Quan 1, TP.HCM',
      phoneNumber: '0901234567',
      owningBank: 'Vietcombank',
      grantedBanks: ['ACB', 'Techcombank', 'MB Bank'],
      status: 'ACTIVE',
      lastUpdated: '2026-04-11T08:30:00Z',
    },
  },
  {
    label: 'Khach hang uu tien',
    data: {
      docType: 'kycProfile',
      profileID: 'KYC-079188889999',
      customerName: 'Tran Thi B',
      citizenID: '079188889999',
      homeAddress: '88 Vo Van Tan, Quan 3, TP.HCM',
      phoneNumber: '0912345678',
      owningBank: 'Techcombank',
      grantedBanks: ['Vietcombank', 'VPBank', 'BIDV'],
      status: 'ACTIVE',
      lastUpdated: '2026-04-10T13:10:00Z',
    },
  },
  {
    label: 'Ho so dang tham dinh',
    data: {
      docType: 'kycProfile',
      profileID: 'KYC-077700001111',
      customerName: 'Le Van C',
      citizenID: '077700001111',
      homeAddress: '45 Cach Mang Thang 8, Da Nang',
      phoneNumber: '0988887766',
      owningBank: 'BIDV',
      grantedBanks: ['Vietcombank', 'Sacombank'],
      status: 'PENDING',
      lastUpdated: '2026-04-11T02:20:00Z',
    },
  },
];

const transferAmountPresets = ['100000', '300000', '500000', '1000000'];
const notePresets = ['Thanh toan dich vu', 'Chuyen tien gia dinh', 'Tra no', 'Dong hoc phi'];

const isValidDate = (value) => !Number.isNaN(new Date(value).getTime());

const digitsOnly = (value, maxLength) => value.replace(/\D/g, '').slice(0, maxLength);
const generateProfileId = (citizenID) => (citizenID ? `KYC-${citizenID}` : 'KYC-');

const parseArgs = (value) => {
  const parsed = JSON.parse(value);
  return Array.isArray(parsed) ? parsed : [];
};

const formatTimestamp = (value) => {
  if (!value) {
    return '-';
  }

  if (!isValidDate(value)) {
    return value;
  }

  return new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const shortHash = (value, size = 12) => {
  if (!value) {
    return '-';
  }

  if (value.length <= size * 2) {
    return value;
  }

  return `${value.slice(0, size)}...${value.slice(-size)}`;
};

export default function App() {
  const [tab, setTab] = useState('ekyc');
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [pendingTransfers, setPendingTransfers] = useState([]);
  const [securityOverview, setSecurityOverview] = useState(null);
  const [ledgerBlocks, setLedgerBlocks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [uiFeedback, setUiFeedback] = useState({
    tone: 'info',
    title: 'San sang thao tac',
    text: 'Chon mot khu vuc de thao tac. Moi nut bam se mo ra noi dung cu the ngay tren giao dien.',
  });

  const [caForm, setCaForm] = useState({
    enrollId: 'bankadmin',
    enrollSecret: 'adminpw',
    mspId: 'Org1MSP',
    role: 'admin',
    affiliation: 'org1.department1',
  });
  const [caResult, setCaResult] = useState(null);

  const [queryForm, setQueryForm] = useState({ chaincode: 'bankcc', fn: 'GetAllAccounts', args: '[]' });
  const [queryResult, setQueryResult] = useState(null);

  const [invokeForm, setInvokeForm] = useState({ chaincode: 'bankcc', fn: 'TransferMoney', args: '["KH0001","KH0002","500000"]' });
  const [invokeResult, setInvokeResult] = useState(null);

  const [accountId, setAccountId] = useState('KH0001');
  const [history, setHistory] = useState([]);
  const [receiver, setReceiver] = useState('KH0002');
  const [amount, setAmount] = useState('300000');
  const [note, setNote] = useState('Thanh toan dich vu');

  const [ekycForm, setEkycForm] = useState(ekycTemplate);
  const [ekycProof, setEkycProof] = useState(null);
  const [activeCustomerAction, setActiveCustomerAction] = useState('balance');
  const [paymentForm, setPaymentForm] = useState({
    service: 'Tien dien',
    reference: 'HD-2026-001',
    amount: '450000',
    note: 'Thanh toan hoa don thang 4',
  });
  const [paymentResult, setPaymentResult] = useState(null);
  const [selectedPendingTxId, setSelectedPendingTxId] = useState('');
  const [reviewNote, setReviewNote] = useState('Ho so hop le, co the thuc hien.');

  const addLog = (type, text) => {
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setLogs((prev) => [{ type, text, time }, ...prev].slice(0, 20));
  };

  const showFeedback = (title, text, tone = 'info') => {
    setUiFeedback({ title, text, tone });
  };

  const loadData = async () => {
    try {
      const [healthRes, customerRes, txRes, pendingRes, securityRes, ledgerRes] = await Promise.all([
        api.health(),
        api.getCustomers(),
        api.getTransactions(),
        api.getPendingTransfers(),
        api.getSecurityOverview(),
        api.getLedgerBlocks(),
      ]);
      setHealth(healthRes);
      setCustomers(customerRes.items || []);
      setTransactions(txRes.items || []);
      setPendingTransfers(pendingRes.items || []);
      setSecurityOverview(securityRes);
      setLedgerBlocks(ledgerRes.items || []);
      addLog('SYSTEM', 'Tai du lieu thanh cong');
    } catch (error) {
      addLog('ERROR', error.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    api.getCustomerHistory(accountId)
      .then((res) => setHistory(res.items || []))
      .catch((err) => addLog('ERROR', err.message));
  }, [accountId]);

  const totalBalance = useMemo(
    () => customers.reduce((sum, customer) => sum + Number(customer.balance || 0), 0),
    [customers],
  );

  const currentCustomer = customers.find((customer) => customer.id === accountId);
  const latestHistoryItem = history[0];
  const selectedPendingTransfer = pendingTransfers.find((transaction) => transaction.txId === selectedPendingTxId) || pendingTransfers[0] || null;
  const availableReceivers = useMemo(
    () => customers.filter((customer) => customer.id !== accountId),
    [customers, accountId],
  );
  const selectedReceiver = availableReceivers.find((customer) => customer.id === receiver);

  const ekycPreview = useMemo(() => ({
    ...ekycForm,
    grantedBanks: ekycForm.grantedBanks.filter(Boolean),
  }), [ekycForm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      api.createEkycProof(ekycPreview)
        .then((proof) => setEkycProof(proof))
        .catch((error) => addLog('ERROR', error.message));
    }, 180);

    return () => clearTimeout(timeoutId);
  }, [ekycPreview]);

  const ekycValidation = useMemo(() => {
    const issues = [];

    if (!ekycPreview.profileID.trim()) {
      issues.push('Profile ID khong duoc de trong.');
    }

    if (ekycPreview.customerName.trim().split(/\s+/).length < 2) {
      issues.push('Ten khach hang nen co it nhat ho va ten.');
    }

    if (ekycPreview.citizenID.length !== 12) {
      issues.push('CCCD can du 12 chu so.');
    }

    if (!/^0\d{9}$/.test(ekycPreview.phoneNumber)) {
      issues.push('So dien thoai can 10 chu so va bat dau bang 0.');
    }

    if (ekycPreview.homeAddress.trim().length < 12) {
      issues.push('Dia chi nen day du hon de phuc vu doi soat.');
    }

    if (!ekycPreview.owningBank.trim()) {
      issues.push('Can chon ngan hang so huu ho so.');
    }

    if (ekycPreview.grantedBanks.length === 0) {
      issues.push('Can co it nhat mot ngan hang duoc chia se.');
    }

    if (!isValidDate(ekycPreview.lastUpdated)) {
      issues.push('Last updated phai dung dinh dang ngay gio hop le.');
    }

    return {
      issues,
      isValid: issues.length === 0,
    };
  }, [ekycPreview]);

  const statementSummary = useMemo(() => history.reduce((summary, tx) => {
    const amountValue = Number(tx.amount || 0);

    if (tx.from === accountId) {
      summary.outgoingCount += 1;
      summary.outgoingTotal += amountValue;
    }

    if (tx.to === accountId) {
      summary.incomingCount += 1;
      summary.incomingTotal += amountValue;
    }

    return summary;
  }, {
    incomingCount: 0,
    incomingTotal: 0,
    outgoingCount: 0,
    outgoingTotal: 0,
  }), [history, accountId]);

  const currentPendingCount = useMemo(
    () => history.filter((transaction) => transaction.status === 'Pending Approval').length,
    [history],
  );
  const latestLedgerBlock = ledgerBlocks[0] || null;

  const ekycStatusClass = {
    ACTIVE: 'success',
    PENDING: 'warning',
    BLOCKED: 'danger',
  }[ekycPreview.status] || 'neutral';

  const customerStatusClass = {
    Active: 'success',
    Pending: 'warning',
    Blocked: 'danger',
  }[currentCustomer?.status] || 'neutral';

  useEffect(() => {
    if (!availableReceivers.length) {
      return;
    }

    const hasValidReceiver = availableReceivers.some((customer) => customer.id === receiver);
    if (!hasValidReceiver) {
      setReceiver(availableReceivers[0].id);
    }
  }, [availableReceivers, receiver]);

  useEffect(() => {
    if (!pendingTransfers.length) {
      setSelectedPendingTxId('');
      return;
    }

    if (!pendingTransfers.some((transaction) => transaction.txId === selectedPendingTxId)) {
      setSelectedPendingTxId(pendingTransfers[0].txId);
    }
  }, [pendingTransfers, selectedPendingTxId]);

  const handleCA = async () => {
    try {
      const data = await api.enrollCA(caForm);
      setCaResult(data);
      addLog('CA', data.message || 'Enroll thanh cong');
      showFeedback('CA ket noi thanh cong', data.message || `Da enroll danh tinh ${caForm.enrollId}.`, 'success');
    } catch (error) {
      addLog('ERROR', error.message);
      setCaResult({ error: error.message });
      showFeedback('CA gap loi', error.message, 'danger');
    }
  };

  const handleQuery = async () => {
    try {
      const data = await api.query({ ...queryForm, args: parseArgs(queryForm.args) });
      setQueryResult(data);
      addLog('QUERY', `Query ${queryForm.fn} thanh cong`);
      showFeedback('Query da co ket qua', `Ham ${queryForm.fn} da tra du lieu len man hinh.`, 'success');
    } catch (error) {
      addLog('ERROR', error.message);
      setQueryResult({ error: error.message });
      showFeedback('Query gap loi', error.message, 'danger');
    }
  };

  const handleInvoke = async () => {
    try {
      const data = await api.invoke({ ...invokeForm, args: parseArgs(invokeForm.args) });
      setInvokeResult(data);
      addLog('INVOKE', `Invoke ${invokeForm.fn} thanh cong`);
      loadData();
      showFeedback('Invoke thanh cong', `Lenh ${invokeForm.fn} da duoc gui thanh cong.`, 'success');
    } catch (error) {
      addLog('ERROR', error.message);
      setInvokeResult({ error: error.message });
      showFeedback('Invoke gap loi', error.message, 'danger');
    }
  };

  const handleTransfer = async () => {
    const transferValue = Number(amount);

    if (!receiver || receiver === accountId) {
      showFeedback('Can chon tai khoan nhan hop le', 'Tai khoan nhan phai khac tai khoan nguon.', 'warning');
      return;
    }

    if (!Number.isFinite(transferValue) || transferValue <= 0) {
      showFeedback('So tien chua hop le', 'Vui long nhap so tien lon hon 0.', 'warning');
      return;
    }

    if (transferValue > Number(currentCustomer?.balance || 0)) {
      showFeedback('Vuot qua so du hien tai', 'So tien chuyen dang lon hon so du kha dung.', 'warning');
      return;
    }

    if (note.trim().length < 4) {
      showFeedback('Noi dung giao dich qua ngan', 'Vui long bo sung noi dung de de theo doi sau nay.', 'warning');
      return;
    }

    try {
      const data = await api.requestTransfer({
        from: accountId,
        to: receiver,
        amount,
        note,
        requestedBy: currentCustomer?.name || accountId,
      });
      setInvokeResult(data);
      addLog('CUSTOMER', `Khach hang ${accountId} gui lenh ${money(amount)} cho admin duyet`);
      await loadData();
      const historyRes = await api.getCustomerHistory(accountId);
      setHistory(historyRes.items || []);
      setActiveCustomerAction('statement');
      showFeedback('Da gui lenh chuyen tien', `${accountId} da gui lenh ${money(amount)} toi ${receiver} va dang cho admin xac nhan.`, 'success');
    } catch (error) {
      addLog('ERROR', error.message);
      showFeedback('Chuyen khoan gap loi', error.message, 'danger');
    }
  };

  const updateEkycField = (field, value) => {
    const normalizedValue = field === 'citizenID'
      ? digitsOnly(value, 12)
      : field === 'phoneNumber'
        ? digitsOnly(value, 10)
        : value;

    setEkycForm((prev) => {
      const next = { ...prev, [field]: normalizedValue };

      if (field === 'owningBank') {
        next.grantedBanks = prev.grantedBanks.filter((bank) => bank !== normalizedValue);
      }

      return next;
    });
  };

  const updateGrantedBanks = (value) => {
    const banks = [...new Set(value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean))]
      .filter((bank) => bank !== ekycForm.owningBank);

    setEkycForm((prev) => ({ ...prev, grantedBanks: banks }));
  };

  const toggleGrantedBank = (bank) => {
    if (bank === ekycForm.owningBank) {
      showFeedback('Khong nen chia se cho chinh ngan hang so huu', 'Ban hay chon cac ngan hang nhan quyen truy cap khac.', 'warning');
      return;
    }

    setEkycForm((prev) => ({
      ...prev,
      grantedBanks: prev.grantedBanks.includes(bank)
        ? prev.grantedBanks.filter((item) => item !== bank)
        : [...prev.grantedBanks, bank],
    }));
  };

  const loadEkycPreset = (preset) => {
    setEkycForm(preset.data);
    showFeedback('Da nap du lieu mau', `${preset.label} da duoc dien san vao form e-KYC.`, 'success');
  };

  const autoGenerateProfileId = () => {
    if (ekycForm.citizenID.length !== 12) {
      showFeedback('Chua the tao Profile ID', 'Can nhap du 12 chu so CCCD truoc khi tao ma ho so.', 'warning');
      return;
    }

    updateEkycField('profileID', generateProfileId(ekycForm.citizenID));
    showFeedback('Da tao Profile ID', `Ma ho so moi la ${generateProfileId(ekycForm.citizenID)}.`, 'success');
  };

  const stampEkycTime = () => {
    updateEkycField('lastUpdated', new Date().toISOString());
    showFeedback('Da cap nhat thoi gian', 'Truong lastUpdated da duoc gan theo thoi gian hien tai.', 'success');
  };

  const resetEkyc = () => {
    setEkycForm(ekycTemplate);
    showFeedback('Da khoi phuc mau e-KYC', 'Toan bo o nhap da quay lai theo file JSON goc.', 'info');
  };

  const activateCustomerAction = (action) => {
    setActiveCustomerAction(action);

    const actionMessages = {
      balance: {
        title: 'Dang xem so du',
        text: 'Khu vuc ben phai da chuyen sang thong tin so du va trang thai tai khoan.',
      },
      transfer: {
        title: 'Dang chuyen khoan',
        text: 'Form chuyen khoan rut gon da mo de ban thao tac ngay.',
      },
      statement: {
        title: 'Dang xem sao ke',
        text: 'Man hinh dang hien tong hop giao dich vao ra va lich su gan nhat.',
      },
      payment: {
        title: 'Dang tao lenh thanh toan',
        text: 'Form thanh toan hoa don demo da mo ra trong khu quick actions.',
      },
    };

    const message = actionMessages[action];
    if (message) {
      showFeedback(message.title, message.text, 'info');
    }
  };

  const handleRefreshAccountSnapshot = async () => {
    try {
      await loadData();
      const historyRes = await api.getCustomerHistory(accountId);
      setHistory(historyRes.items || []);
      showFeedback('Da lam moi du lieu', `Thong tin tai khoan ${accountId} da duoc cap nhat moi nhat.`, 'success');
    } catch (error) {
      showFeedback('Khong the lam moi du lieu', error.message, 'danger');
    }
  };

  const handleReviewTransfer = async (action) => {
    if (!selectedPendingTransfer) {
      showFeedback('Khong co lenh cho duyet', 'Danh sach giao dich cho duyet hien dang trong.', 'warning');
      return;
    }

    try {
      const data = await api.reviewTransfer(selectedPendingTransfer.txId, {
        action,
        reviewer: 'bankadmin',
        note: reviewNote,
      });

      addLog('ADMIN', `${action === 'approve' ? 'Duyet' : 'Tu choi'} ${selectedPendingTransfer.txId}`);
      setReviewNote(action === 'approve' ? 'Da duyet giao dich.' : 'Giao dich chua du dieu kien thuc hien.');
      await loadData();
      const historyRes = await api.getCustomerHistory(accountId);
      setHistory(historyRes.items || []);
      showFeedback(
        action === 'approve' ? 'Admin da duyet lenh' : 'Admin da tu choi lenh',
        data.message,
        action === 'approve' ? 'success' : 'warning',
      );
    } catch (error) {
      addLog('ERROR', error.message);
      showFeedback('Khong the xu ly lenh cho duyet', error.message, 'danger');
    }
  };

  const handleMockPayment = () => {
    const amountValue = Number(paymentForm.amount);

    if (!paymentForm.reference.trim()) {
      showFeedback('Thieu ma hoa don', 'Vui long nhap ma tham chieu cho lenh thanh toan.', 'warning');
      return;
    }

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      showFeedback('So tien thanh toan chua hop le', 'Vui long nhap so tien lon hon 0.', 'warning');
      return;
    }

    const paymentRecord = {
      ...paymentForm,
      accountId,
      createdAt: new Date().toISOString(),
      status: health?.mockMode ? 'Queued in mock mode' : 'Pending confirmation',
    };

    setPaymentResult(paymentRecord);
    addLog('PAYMENT', `Tao lenh thanh toan ${money(paymentForm.amount)} cho ${paymentForm.service}`);
    showFeedback('Da tao lenh thanh toan', `${paymentForm.service} - ${money(paymentForm.amount)} cho tai khoan ${accountId}.`, 'success');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Digital onboarding workspace</p>
          <h1>Banking Control Center</h1>
          <p className="muted">Dashboard van hanh, customer app va bo form e-KYC theo dung cau truc ho so.</p>
        </div>
        <div className="status-group">
          <div className="status-pill">{health?.mockMode ? 'Mock mode' : 'Fabric live mode'}</div>
          <div className={`status-pill soft ${ekycStatusClass}`}>{ekycPreview.status}</div>
        </div>
      </header>

      <div className="tabbar">
        <button className={tab === 'ekyc' ? 'active' : ''} onClick={() => setTab('ekyc')}>e-KYC</button>
        <button className={tab === 'bank' ? 'active' : ''} onClick={() => setTab('bank')}>Bank</button>
        <button className={tab === 'customer' ? 'active' : ''} onClick={() => setTab('customer')}>Customer</button>
      </div>

      {uiFeedback && (
        <div className={`feedback-banner ${uiFeedback.tone}`}>
          <div>
            <p className="tiny caps">Action feedback</p>
            <strong>{uiFeedback.title}</strong>
            <p>{uiFeedback.text}</p>
          </div>
        </div>
      )}

      {tab === 'ekyc' && (
        <>
          <div className="stats-grid">
            <StatCard title="Profile ID" value={ekycPreview.profileID} hint="Ho so dinh danh dang duoc bien tap" />
            <StatCard title="Owner bank" value={ekycPreview.owningBank} hint="Ngan hang dang quan ly ho so" />
            <StatCard title="Shared banks" value={ekycPreview.grantedBanks.length} hint="So don vi duoc cap quyen truy cap" />
            <StatCard title="Payload hash" value={shortHash(ekycProof?.payloadHash)} hint="Dau van tay SHA-256 cua bo ho so" />
          </div>

          <div className="main-grid ekyc-layout">
            <div className="left-col">
              <Panel title="Ho so e-KYC" subtitle="Nhap thong tin khach hang theo cau truc JSON ban cung cap">
                <div className="preset-toolbar">
                  <p className="tiny caps">Ho so mau de demo nhanh</p>
                  <div className="preset-chip-row">
                    {ekycPresetProfiles.map((preset) => (
                      <button key={preset.label} type="button" className="preset-chip" onClick={() => loadEkycPreset(preset)}>
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hero-strip">
                  <div>
                    <p className="tiny caps">Profile type</p>
                    <strong>{ekycPreview.docType}</strong>
                  </div>
                  <div>
                    <p className="tiny caps">Citizen ID</p>
                    <strong>{ekycPreview.citizenID}</strong>
                  </div>
                  <div>
                    <p className="tiny caps">Sharing scope</p>
                    <strong>{ekycPreview.grantedBanks.length} banks</strong>
                  </div>
                </div>

                <div className="ekyc-form">
                  <label className="field">
                    <span className="field-label">Document type</span>
                    <span className="field-hint">Loai tai lieu duoc luu tren he thong</span>
                    <input value={ekycForm.docType} onChange={(e) => updateEkycField('docType', e.target.value)} placeholder="kycProfile" />
                  </label>

                  <label className="field">
                    <span className="field-label">Profile ID</span>
                    <span className="field-hint">Ma ho so e-KYC duy nhat</span>
                    <input value={ekycForm.profileID} onChange={(e) => updateEkycField('profileID', e.target.value)} placeholder="KYC-07920261234" />
                    <button type="button" className="ghost-button field-action-button" onClick={autoGenerateProfileId}>
                      Tu sinh tu CCCD
                    </button>
                  </label>

                  <label className="field">
                    <span className="field-label">Customer name</span>
                    <span className="field-hint">Ho va ten theo giay to tuy than</span>
                    <input value={ekycForm.customerName} onChange={(e) => updateEkycField('customerName', e.target.value)} placeholder="Nguyen Van Manh" />
                  </label>

                  <label className="field">
                    <span className="field-label">Citizen ID</span>
                    <span className="field-hint">So CCCD / dinh danh quoc gia</span>
                    <input value={ekycForm.citizenID} onChange={(e) => updateEkycField('citizenID', e.target.value)} placeholder="079099001234" />
                  </label>

                  <label className="field field-full">
                    <span className="field-label">Home address</span>
                    <span className="field-hint">Dia chi thuong tru hoac dia chi lien he</span>
                    <textarea value={ekycForm.homeAddress} onChange={(e) => updateEkycField('homeAddress', e.target.value)} rows="3" placeholder="123 Quan 1, TP.HCM" />
                  </label>

                  <label className="field">
                    <span className="field-label">Phone number</span>
                    <span className="field-hint">So dien thoai dang ky giao dich</span>
                    <input value={ekycForm.phoneNumber} onChange={(e) => updateEkycField('phoneNumber', e.target.value)} placeholder="0901234567" />
                  </label>

                  <label className="field">
                    <span className="field-label">Owning bank</span>
                    <span className="field-hint">Ngan hang dang so huu ho so</span>
                    <select value={ekycForm.owningBank} onChange={(e) => updateEkycField('owningBank', e.target.value)}>
                      {bankDirectory.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </label>

                  <label className="field field-full">
                    <span className="field-label">Granted banks</span>
                    <span className="field-hint">Nhap danh sach ngan hang duoc chia se, cach nhau bang dau phay</span>
                    <textarea value={ekycForm.grantedBanks.join(', ')} onChange={(e) => updateGrantedBanks(e.target.value)} rows="3" placeholder="ACB, Techcombank, VPBank" />
                    <div className="bank-chip-grid">
                      {ekycBankOptions.map((bank) => (
                        <button
                          type="button"
                          key={bank}
                          className={ekycPreview.grantedBanks.includes(bank) ? 'bank-chip active' : 'bank-chip'}
                          onClick={() => toggleGrantedBank(bank)}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                  </label>

                  <label className="field">
                    <span className="field-label">Status</span>
                    <span className="field-hint">Trang thai xac thuc va su dung ho so</span>
                    <select value={ekycForm.status} onChange={(e) => updateEkycField('status', e.target.value)}>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PENDING">PENDING</option>
                      <option value="BLOCKED">BLOCKED</option>
                    </select>
                  </label>

                  <label className="field">
                    <span className="field-label">Last updated</span>
                    <span className="field-hint">Thoi gian cap nhat theo dinh dang ISO</span>
                    <input value={ekycForm.lastUpdated} onChange={(e) => updateEkycField('lastUpdated', e.target.value)} placeholder="2026-04-09T21:46:00Z" />
                  </label>
                </div>

                <div className="action-row">
                  <button onClick={stampEkycTime}>Cap nhat thoi gian hien tai</button>
                  <button className="ghost-button" onClick={resetEkyc}>Khoi phuc mau JSON</button>
                </div>
              </Panel>
            </div>

            <div className="right-col">
              <Panel title="Preview ho so" subtitle="Kiem tra nhanh truoc khi gui len backend hoac blockchain">
                <div className="profile-card">
                  <div className="profile-head">
                    <div>
                      <p className="tiny caps">Customer</p>
                      <h3>{ekycPreview.customerName}</h3>
                    </div>
                    <span className={`badge ${ekycStatusClass}`}>{ekycPreview.status}</span>
                  </div>

                  <div className="detail-list">
                    <div>
                      <span>Citizen ID</span>
                      <strong>{ekycPreview.citizenID}</strong>
                    </div>
                    <div>
                      <span>Phone</span>
                      <strong>{ekycPreview.phoneNumber}</strong>
                    </div>
                    <div>
                      <span>Owner bank</span>
                      <strong>{ekycPreview.owningBank}</strong>
                    </div>
                    <div>
                      <span>Updated</span>
                      <strong>{formatTimestamp(ekycPreview.lastUpdated)}</strong>
                    </div>
                  </div>

                  <div className="shared-bank-stack">
                    {ekycPreview.grantedBanks.map((bank) => (
                      <span key={bank} className="mini-tag">{bank}</span>
                    ))}
                  </div>
                </div>

                <pre className="json-preview">{JSON.stringify(ekycPreview, null, 2)}</pre>
              </Panel>

              <Panel title="Proof ma hoa" subtitle="Mo phong lop bao mat truoc khi dua du lieu len chuoi khoi">
                <div className="proof-grid">
                  <div className="highlight-box">
                    <span>SHA-256 payload</span>
                    <strong>{shortHash(ekycProof?.payloadHash, 10)}</strong>
                    <small>Toan ven bo e-KYC record</small>
                  </div>
                  <div className="highlight-box">
                    <span>Consent hash</span>
                    <strong>{shortHash(ekycProof?.consentHash, 10)}</strong>
                    <small>Rang buoc quyen chia se lien ngan hang</small>
                  </div>
                  <div className="highlight-box">
                    <span>Key label</span>
                    <strong>{ekycProof?.keyLabel || 'Dang tao'}</strong>
                    <small>Nhac den lop ma hoa du lieu doi xung</small>
                  </div>
                  <div className="highlight-box">
                    <span>Anchor preview</span>
                    <strong>{shortHash(ekycProof?.anchor?.previewBlockHash, 10)}</strong>
                    <small>Hash du kien ghi len block tiep theo</small>
                  </div>
                </div>

                <div className="detail-list light compact">
                  <div>
                    <span>Masked CCCD</span>
                    <strong>{ekycProof?.maskedProfile?.citizenID || '-'}</strong>
                  </div>
                  <div>
                    <span>Masked phone</span>
                    <strong>{ekycProof?.maskedProfile?.phoneNumber || '-'}</strong>
                  </div>
                  <div>
                    <span>Previous hash</span>
                    <strong>{shortHash(ekycProof?.anchor?.previousHash, 10)}</strong>
                  </div>
                  <div>
                    <span>Merkle leaf</span>
                    <strong>{shortHash(ekycProof?.anchor?.merkleLeaf, 10)}</strong>
                  </div>
                </div>

                <div className="token-list">
                  {(ekycProof?.authorizedBanks || []).map((bank) => (
                    <div key={bank.bank} className="token-item">
                      <strong>{bank.bank}</strong>
                      <span>{shortHash(bank.accessTokenHash, 8)}</span>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="Chat luong du lieu" subtitle="Kiem tra tinh hop le truoc khi luu ho so">
                <div className={ekycValidation.isValid ? 'validation-card success' : 'validation-card warning'}>
                  <strong>{ekycValidation.isValid ? 'Ho so da san sang' : `Can bo sung ${ekycValidation.issues.length} muc`}</strong>
                  <p>
                    {ekycValidation.isValid
                      ? 'Tat ca truong quan trong da hop le. Ban co the dung ho so nay de demo tiep.'
                      : 'Form hien da chi ra cac truong can sua de du lieu vao he thong hop ly hon.'}
                  </p>
                </div>

                {!ekycValidation.isValid && (
                  <div className="validation-list">
                    {ekycValidation.issues.map((issue) => (
                      <div key={issue} className="validation-item">
                        {issue}
                      </div>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel title="Huong dan mapping" subtitle="Cac o nhap lieu da duoc dat ten theo truong e-KYC">
                <ul className="notes">
                  <li>`docType` danh dau loai ban ghi duoc luu.</li>
                  <li>`profileID` la ma ho so e-KYC duy nhat cho moi khach hang.</li>
                  <li>`grantedBanks` la mang ngan hang duoc phep tra cuu thong tin.</li>
                  <li>`lastUpdated` nen luu theo ISO de de dong bo giua web, API va blockchain.</li>
                </ul>
              </Panel>
            </div>
          </div>
        </>
      )}

      {tab === 'bank' && (
        <>
          <div className="stats-grid">
            <StatCard title="Customers" value={customers.length} hint="Tong so tai khoan dang hien thi" />
            <StatCard title="Total balance" value={money(totalBalance)} hint="Tong gia tri dang duoc theo doi" />
            <StatCard title="Latest block" value={securityOverview?.latestBlockNumber || 1056} hint={securityOverview?.chainIntegrity ? 'Ledger hash chain hop le' : 'Can kiem tra chuoi hash'} />
            <StatCard title="Pending approvals" value={pendingTransfers.length} hint="Lenh chuyen tien dang cho admin xu ly" />
          </div>

          <div className="main-grid">
            <div className="left-col">
              <Panel title="Fabric CA connection" subtitle="Enroll danh tinh admin hoac nhan vien ngan hang">
                <div className="form-grid">
                  <input value={caForm.enrollId} onChange={(e) => setCaForm({ ...caForm, enrollId: e.target.value })} placeholder="Enroll ID" />
                  <input value={caForm.enrollSecret} onChange={(e) => setCaForm({ ...caForm, enrollSecret: e.target.value })} placeholder="Enroll Secret" />
                  <input value={caForm.mspId} onChange={(e) => setCaForm({ ...caForm, mspId: e.target.value })} placeholder="MSP ID" />
                  <input value={caForm.affiliation} onChange={(e) => setCaForm({ ...caForm, affiliation: e.target.value })} placeholder="Affiliation" />
                  <input value={caForm.role} onChange={(e) => setCaForm({ ...caForm, role: e.target.value })} placeholder="Role" />
                </div>
                <button onClick={handleCA}>Connect CA</button>
                <pre>{JSON.stringify(caResult, null, 2)}</pre>
              </Panel>

              <div className="split-grid">
                <Panel title="Query chaincode" subtitle="Goi ham doc du lieu tu dashboard">
                  <input value={queryForm.chaincode} onChange={(e) => setQueryForm({ ...queryForm, chaincode: e.target.value })} placeholder="Chaincode" />
                  <input value={queryForm.fn} onChange={(e) => setQueryForm({ ...queryForm, fn: e.target.value })} placeholder="Function" />
                  <textarea value={queryForm.args} onChange={(e) => setQueryForm({ ...queryForm, args: e.target.value })} rows="4" />
                  <button onClick={handleQuery}>Run query</button>
                  <pre>{JSON.stringify(queryResult, null, 2)}</pre>
                </Panel>

                <Panel title="Invoke chaincode" subtitle="Goi ham ghi du lieu va tao giao dich">
                  <input value={invokeForm.chaincode} onChange={(e) => setInvokeForm({ ...invokeForm, chaincode: e.target.value })} placeholder="Chaincode" />
                  <input value={invokeForm.fn} onChange={(e) => setInvokeForm({ ...invokeForm, fn: e.target.value })} placeholder="Function" />
                  <textarea value={invokeForm.args} onChange={(e) => setInvokeForm({ ...invokeForm, args: e.target.value })} rows="4" />
                  <button onClick={handleInvoke}>Run invoke</button>
                  <pre>{JSON.stringify(invokeResult, null, 2)}</pre>
                </Panel>
              </div>

              <Panel title="Transaction list" subtitle="Theo doi trang thai giao dich">
                <table>
                  <thead>
                    <tr>
                      <th>TX ID</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.txId}>
                        <td>{tx.txId}</td>
                        <td>{tx.from}</td>
                        <td>{tx.to}</td>
                        <td>{money(tx.amount)}</td>
                        <td>{tx.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            </div>

            <div className="right-col">
              <Panel title="Admin approval desk" subtitle="Xac nhan lenh chuyen tien do khach hang vua gui">
                <div className="approval-summary">
                  <div className="mini-box">
                    <p className="muted">Dang cho duyet</p>
                    <strong>{pendingTransfers.length}</strong>
                  </div>
                  <div className="mini-box">
                    <p className="muted">Lenh dang chon</p>
                    <strong>{selectedPendingTransfer?.txId || 'Khong co'}</strong>
                  </div>
                </div>

                <div className="approval-list">
                  {pendingTransfers.map((transaction) => (
                    <button
                      key={transaction.txId}
                      type="button"
                      className={selectedPendingTransfer?.txId === transaction.txId ? 'approval-item active' : 'approval-item'}
                      onClick={() => setSelectedPendingTxId(transaction.txId)}
                    >
                      <div>
                        <strong>{transaction.txId}</strong>
                        <span>{transaction.from} {'->'} {transaction.to}</span>
                      </div>
                      <div className="approval-item-meta">
                        <strong>{money(transaction.amount)}</strong>
                        <span>{formatTimestamp(transaction.requestedAt)}</span>
                      </div>
                    </button>
                  ))}
                  {pendingTransfers.length === 0 && <p className="muted">Chua co lenh nao dang cho admin xac nhan.</p>}
                </div>

                {selectedPendingTransfer && (
                  <div className="approval-detail">
                    <div className="approval-header">
                      <div>
                        <p className="tiny caps">Pending transfer</p>
                        <h3>{selectedPendingTransfer.txId}</h3>
                      </div>
                      <span className="status-pill soft warning">{selectedPendingTransfer.status}</span>
                    </div>

                    <div className="detail-list light">
                      <div>
                        <span>Tai khoan nguon</span>
                        <strong>{selectedPendingTransfer.from}</strong>
                      </div>
                      <div>
                        <span>Tai khoan nhan</span>
                        <strong>{selectedPendingTransfer.to}</strong>
                      </div>
                      <div>
                        <span>So tien</span>
                        <strong>{money(selectedPendingTransfer.amount)}</strong>
                      </div>
                      <div>
                        <span>Nguoi gui lenh</span>
                        <strong>{selectedPendingTransfer.requestedBy || 'customer'}</strong>
                      </div>
                      <div>
                        <span>TX hash</span>
                        <strong>{shortHash(selectedPendingTransfer.txHash, 10)}</strong>
                      </div>
                      <div>
                        <span>Merkle root</span>
                        <strong>{shortHash(selectedPendingTransfer.merkleRoot, 10)}</strong>
                      </div>
                    </div>

                    <label className="field field-full">
                      <span className="field-label">Ghi chu xac nhan</span>
                      <span className="field-hint">Admin co the ghi ly do duyet hoac tu choi</span>
                      <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} rows="3" placeholder="Nhap ghi chu xu ly" />
                    </label>

                    <div className="action-row">
                      <button onClick={() => handleReviewTransfer('approve')}>Duyet lenh</button>
                      <button className="ghost-button" onClick={() => handleReviewTransfer('reject')}>Tu choi</button>
                    </div>
                  </div>
                )}
              </Panel>

              <Panel title="Blockchain integrity" subtitle="Giam sat hash chain, block anchor va dau vet giao dich">
                <div className="approval-summary">
                  <div className="mini-box">
                    <p className="muted">Ledger height</p>
                    <strong>{securityOverview?.ledgerHeight || 0}</strong>
                  </div>
                  <div className="mini-box">
                    <p className="muted">Chain integrity</p>
                    <strong>{securityOverview?.chainIntegrity ? 'Valid' : 'Check required'}</strong>
                  </div>
                </div>

                <div className="detail-list light compact">
                  <div>
                    <span>Hash algorithm</span>
                    <strong>{securityOverview?.hashAlgorithm || 'SHA-256'}</strong>
                  </div>
                  <div>
                    <span>Recommended cipher</span>
                    <strong>{securityOverview?.recommendedCipher || 'AES-256-GCM'}</strong>
                  </div>
                  <div>
                    <span>Latest block hash</span>
                    <strong>{shortHash(securityOverview?.latestBlockHash, 10)}</strong>
                  </div>
                  <div>
                    <span>Field protection</span>
                    <strong>{securityOverview?.fieldLevelProtection?.join(', ') || '-'}</strong>
                  </div>
                </div>

                <div className="block-list">
                  {ledgerBlocks.slice(0, 4).map((block) => (
                    <div key={block.txId} className="block-item">
                      <div>
                        <p className="tiny caps">Block {block.blockNumber}</p>
                        <strong>{block.txId}</strong>
                        <span>{block.status} · {block.anchorStatus}</span>
                      </div>
                      <div className="block-hash-stack">
                        <code>{shortHash(block.blockHash, 8)}</code>
                        <code>{shortHash(block.previousHash, 8)}</code>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="Customers" subtitle="Du lieu tai khoan hien co">
                {customers.map((customer) => (
                  <div className="list-card" key={customer.id}>
                    <strong>{customer.name}</strong>
                    <span>{customer.id}</span>
                    <span>{money(customer.balance)}</span>
                    <span>{customer.status}</span>
                  </div>
                ))}
              </Panel>

              <Panel title="Activity logs" subtitle="Theo doi CA, Query va Invoke">
                <div className="logs">
                  {logs.map((log, index) => (
                    <div key={index} className="log-item">
                      <strong>{log.type}</strong>
                      <span>{log.time}</span>
                      <p>{log.text}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </div>
        </>
      )}

      {tab === 'customer' && (
        <>
          <div className="customer-hero">
            <div className="customer-focus-card">
              <p className="tiny caps">Tai khoan dang thao tac</p>
              <h2>{currentCustomer?.name || 'Dang tai du lieu'}</h2>
              <div className="customer-focus-meta">
                <span>{accountId}</span>
                <span className={`status-pill soft ${customerStatusClass}`}>{currentCustomer?.status || 'Active'}</span>
              </div>
              <p className="muted">Chon tai khoan, nhap lenh giao dich, xem ket qua ngay trong mot man hinh ro rang.</p>
            </div>

            <div className="customer-kpi-grid">
              <div className="kpi-card">
                <span>So du kha dung</span>
                <strong>{money(currentCustomer?.balance || 0)}</strong>
              </div>
              <div className="kpi-card">
                <span>Thu huong goi y</span>
                <strong>{selectedReceiver?.name || 'Dang cap nhat'}</strong>
              </div>
              <div className="kpi-card">
                <span>Giao dich gan nhat</span>
                <strong>{latestHistoryItem?.txId || 'Chua co'}</strong>
              </div>
              <div className="kpi-card">
                <span>Lenh dang cho duyet</span>
                <strong>{currentPendingCount}</strong>
              </div>
            </div>
          </div>

          <div className="main-grid customer-only">
            <div className="left-col">
              <Panel title="B1. Chon tai khoan" subtitle="Buoc dau tien la chon dung khach hang can thao tac">
                <label className="field">
                  <span className="field-label">Tai khoan khach hang</span>
                  <span className="field-hint">Danh sach duoc lay tu mock data hien tai</span>
                  <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.id} - {customer.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="customer-step-grid">
                  <div className="step-box active">
                    <strong>1. Chon tai khoan</strong>
                    <span>Dang thao tac voi {accountId}</span>
                  </div>
                  <div className="step-box">
                    <strong>2. Chon tac vu</strong>
                    <span>Su dung cac nut nhanh ben phai</span>
                  </div>
                  <div className="step-box">
                    <strong>3. Xem ket qua</strong>
                    <span>Ket qua hien ngay tren cung man hinh</span>
                  </div>
                </div>

                <div className="account-boxes">
                  <div className="mini-box">
                    <p className="muted">Chu tai khoan</p>
                    <strong>{currentCustomer?.name || '-'}</strong>
                  </div>
                  <div className="mini-box">
                    <p className="muted">So du</p>
                    <strong>{money(currentCustomer?.balance || 0)}</strong>
                  </div>
                  <div className="mini-box">
                    <p className="muted">Trang thai</p>
                    <strong>{currentCustomer?.status || '-'}</strong>
                  </div>
                  <div className="mini-box">
                    <p className="muted">Thu huong goi y</p>
                    <strong>{selectedReceiver ? `${selectedReceiver.id} - ${selectedReceiver.name}` : '-'}</strong>
                  </div>
                </div>
              </Panel>

              <Panel title="B2. Tao giao dich" subtitle="Cac truong nhap duoc gioi han cho hop ly va de thao tac nhanh">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Tai khoan nguon</span>
                    <span className="field-hint">Lay theo tai khoan da chon o buoc 1</span>
                    <input value={`${accountId} - ${currentCustomer?.name || ''}`} readOnly />
                  </label>

                  <label className="field">
                    <span className="field-label">Tai khoan nhan</span>
                    <span className="field-hint">Chi hien cac tai khoan hop le</span>
                    <select value={receiver} onChange={(e) => setReceiver(e.target.value)}>
                      {availableReceivers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.id} - {customer.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="field field-full">
                  <span className="field-label">So tien</span>
                  <span className="field-hint">Goi y nhanh cac muc thanh toan pho bien</span>
                  <input value={amount} onChange={(e) => setAmount(digitsOnly(e.target.value, 9))} inputMode="numeric" placeholder="300000" />
                  <div className="preset-chip-row">
                    {transferAmountPresets.map((preset) => (
                      <button key={preset} type="button" className="preset-chip" onClick={() => setAmount(preset)}>
                        {money(preset)}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="field field-full">
                  <span className="field-label">Noi dung giao dich</span>
                  <span className="field-hint">Nen dat ro rang de de doi soat</span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows="3" placeholder="Noi dung" />
                  <div className="preset-chip-row">
                    {notePresets.map((preset) => (
                      <button key={preset} type="button" className="preset-chip" onClick={() => setNote(preset)}>
                        {preset}
                      </button>
                    ))}
                  </div>
                </label>

                <button onClick={handleTransfer}>Xac nhan chuyen khoan</button>
              </Panel>

              <Panel title="B3. Lich su giao dich" subtitle="Bang sao ke ngan gon cho tai khoan dang chon">
                <table>
                  <thead>
                    <tr>
                      <th>TX ID</th>
                      <th>Direction</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((tx) => (
                      <tr key={tx.txId}>
                        <td>{tx.txId}</td>
                        <td>{tx.from === accountId ? `Gui toi ${tx.to}` : `Nhan tu ${tx.from}`}</td>
                        <td>{money(tx.amount)}</td>
                        <td>{tx.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            </div>

            <div className="right-col">
              <Panel title="B4. Tac vu nhanh" subtitle="Bam vao tung nut de mo ra man hinh thao tac cu the">
              <div className="quick-grid">
                <button
                  className={activeCustomerAction === 'balance' ? 'quick-action-button active' : 'quick-action-button'}
                  onClick={() => activateCustomerAction('balance')}
                >
                  Xem so du
                </button>
                <button
                  className={activeCustomerAction === 'transfer' ? 'quick-action-button active' : 'quick-action-button'}
                  onClick={() => activateCustomerAction('transfer')}
                >
                  Chuyen tien
                </button>
                <button
                  className={activeCustomerAction === 'statement' ? 'quick-action-button active' : 'quick-action-button'}
                  onClick={() => activateCustomerAction('statement')}
                >
                  Sao ke
                </button>
                <button
                  className={activeCustomerAction === 'payment' ? 'quick-action-button active' : 'quick-action-button'}
                  onClick={() => activateCustomerAction('payment')}
                >
                  Thanh toan
                </button>
              </div>

              <div className="action-workspace">
                <p className="tiny caps">Interactive workspace</p>
                {activeCustomerAction === 'balance' && (
                  <>
                    <h3>Thong tin so du hien tai</h3>
                    <p className="muted">Khi bam vao nut, khu vuc nay se doi noi dung theo tac vu ban chon.</p>
                    <div className="action-highlight-grid">
                      <div className="highlight-box">
                        <span>Chu tai khoan</span>
                        <strong>{currentCustomer?.name || '-'}</strong>
                      </div>
                      <div className="highlight-box">
                        <span>So du kha dung</span>
                        <strong>{money(currentCustomer?.balance || 0)}</strong>
                      </div>
                      <div className="highlight-box">
                        <span>Trang thai</span>
                        <strong>{currentCustomer?.status || 'ACTIVE'}</strong>
                      </div>
                      <div className="highlight-box">
                        <span>Giao dich cuoi</span>
                        <strong>{latestHistoryItem ? latestHistoryItem.txId : 'Chua co'}</strong>
                      </div>
                    </div>
                    <div className="action-row">
                      <button onClick={handleRefreshAccountSnapshot}>Lam moi thong tin</button>
                    </div>
                  </>
                )}

                {activeCustomerAction === 'transfer' && (
                  <>
                    <h3>Form chuyen khoan rut gon</h3>
                    <p className="muted">Ban co the thao tac ngay tai day, khong can tim lai form ben trai.</p>
                    <div className="form-grid">
                      <select value={receiver} onChange={(e) => setReceiver(e.target.value)}>
                        {availableReceivers.map((customer) => (
                          <option key={customer.id} value={customer.id}>
                            {customer.id} - {customer.name}
                          </option>
                        ))}
                      </select>
                      <input value={amount} onChange={(e) => setAmount(digitsOnly(e.target.value, 9))} inputMode="numeric" placeholder="So tien" />
                    </div>
                    <div className="preset-chip-row">
                      {transferAmountPresets.map((preset) => (
                        <button key={preset} type="button" className="preset-chip" onClick={() => setAmount(preset)}>
                          {money(preset)}
                        </button>
                      ))}
                    </div>
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} rows="3" placeholder="Noi dung giao dich" />
                    <div className="action-row">
                      <button onClick={handleTransfer}>Gui lenh chuyen khoan</button>
                      <button
                        className="ghost-button"
                        onClick={() => {
                          setReceiver('KH0002');
                          setAmount('300000');
                          setNote('Thanh toan dich vu');
                          showFeedback('Da nap du lieu demo', 'Form chuyen khoan da duoc dien san mot bo du lieu mau.', 'info');
                        }}
                      >
                        Nap du lieu demo
                      </button>
                    </div>
                  </>
                )}

                {activeCustomerAction === 'statement' && (
                  <>
                    <h3>Sao ke giao dich</h3>
                    <p className="muted">Tong hop nhanh giao dich vao ra va 4 giao dich gan nhat cua tai khoan dang chon.</p>
                    <div className="action-highlight-grid">
                      <div className="highlight-box">
                        <span>So giao dich vao</span>
                        <strong>{statementSummary.incomingCount}</strong>
                        <small>{money(statementSummary.incomingTotal)}</small>
                      </div>
                      <div className="highlight-box">
                        <span>So giao dich ra</span>
                        <strong>{statementSummary.outgoingCount}</strong>
                        <small>{money(statementSummary.outgoingTotal)}</small>
                      </div>
                    </div>
                    <div className="statement-list">
                      {history.slice(0, 4).map((tx) => (
                        <div key={tx.txId} className="statement-row">
                          <div>
                            <strong>{tx.txId}</strong>
                            <p>{tx.from === accountId ? `Gui toi ${tx.to}` : `Nhan tu ${tx.from}`}</p>
                            <p>{shortHash(tx.txHash, 8)}</p>
                          </div>
                          <div className="statement-meta">
                            <strong>{money(tx.amount)}</strong>
                            <span>{tx.status}</span>
                            <span>{tx.anchorStatus || '-'}</span>
                          </div>
                        </div>
                      ))}
                      {history.length === 0 && <p className="muted">Chua co du lieu sao ke cho tai khoan nay.</p>}
                    </div>
                  </>
                )}

                {activeCustomerAction === 'payment' && (
                  <>
                    <h3>Thanh toan hoa don demo</h3>
                    <p className="muted">Tao mot lenh thanh toan mo phong de giao dien co luong thao tac ro rang.</p>
                    <div className="form-grid">
                      <select value={paymentForm.service} onChange={(e) => setPaymentForm({ ...paymentForm, service: e.target.value })}>
                        <option value="Tien dien">Tien dien</option>
                        <option value="Tien nuoc">Tien nuoc</option>
                        <option value="Internet">Internet</option>
                        <option value="Hoc phi">Hoc phi</option>
                      </select>
                      <input value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} placeholder="Ma hoa don" />
                      <input value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: digitsOnly(e.target.value, 9) })} inputMode="numeric" placeholder="So tien" />
                    </div>
                    <textarea value={paymentForm.note} onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })} rows="3" placeholder="Ghi chu thanh toan" />
                    <div className="action-row">
                      <button onClick={handleMockPayment}>Tao lenh thanh toan</button>
                    </div>
                    {paymentResult && (
                      <div className="result-card">
                        <p className="tiny caps">Payment result</p>
                        <strong>{paymentResult.service}</strong>
                        <span>Ma hoa don: {paymentResult.reference}</span>
                        <span>So tien: {money(paymentResult.amount)}</span>
                        <span>Trang thai: {paymentResult.status}</span>
                        <span>Thoi gian: {formatTimestamp(paymentResult.createdAt)}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Panel>

            <Panel title="Integration notes" subtitle="Huong ket noi voi Hyperledger Fabric">
              <ul className="notes">
                <li>Frontend chi goi API backend.</li>
                <li>Backend giu wallet, identity va CA secret.</li>
                <li>Query dung evaluateTransaction.</li>
                <li>Invoke dung submitTransaction.</li>
                <li>Co the them JWT login theo vai tro admin, staff va customer.</li>
              </ul>
            </Panel>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
