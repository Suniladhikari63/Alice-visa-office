import React, { useEffect, useState, useRef } from 'react';
import { Box, Heading, Table, Thead, Tbody, Tr, Th, Td, Input, Spinner, Select, Tabs, TabList, TabPanels, Tab, TabPanel, useToast, Button, Modal, ModalOverlay, ModalContent, ModalHeader, ModalCloseButton, ModalBody, ModalFooter, Text, Textarea, Badge, TableCaption, HStack, Tooltip } from '@chakra-ui/react';
import { DeleteIcon } from '@chakra-ui/icons';
import { collection, getDocs, query, where, updateDoc, doc, onSnapshot, addDoc, arrayUnion, arrayRemove, deleteDoc } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { useAuth } from '../../../context/AuthContext';

export default function ClientsPayment() {
  const [languagePayments, setLanguagePayments] = useState([]);
  const [clients, setClients] = useState([]);
  const [visaPayments, setVisaPayments] = useState([]);
  const [feePlans, setFeePlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const toast = useToast();
  const [notifiedClients, setNotifiedClients] = useState([]);
  const [isVisaModalOpen, setVisaModalOpen] = useState(false);
  const [selectedVisaClient, setSelectedVisaClient] = useState(null);
  const [visaForm, setVisaForm] = useState({ amount: '', date: '', planStep: '', total: 0 });
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [newPlanType, setNewPlanType] = useState('');
  const [viewPaymentsClient, setViewPaymentsClient] = useState(null);
  const [isViewPaymentsModalOpen, setIsViewPaymentsModalOpen] = useState(false);
  const [editVisaRows, setEditVisaRows] = useState({});
  const [editVisaDueRows, setEditVisaDueRows] = useState({});

  const REMARKS_OPTIONS = ['Paid', 'Partially Paid', 'Not Needed', 'Pending'];
  const PAYMENT_STATUS_OPTIONS = ['Paid', 'Partially Paid', 'Not Needed', 'Pending'];
  const PROCESSING_STATUS_OPTIONS = ['Pending', 'Completed', 'Denied', 'Applying'];
  const [editRows, setEditRows] = useState({});
  const [editRemarks, setEditRemarks] = useState({});
  const [statusEdit, setStatusEdit] = useState({});
  const { role } = useAuth();

  useEffect(() => {
    setLoading(true);
    try {
      // Real-time sync for language class payments
      const qLang = query(collection(db, 'payments'), where('type', '==', 'Language Class'));
      const unsubscribeLang = onSnapshot(qLang, (snap) => {
        setLanguagePayments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      }, () => setLoading(false));
      // Fetch all clients and their visaPayments
      getDocs(collection(db, 'clients')).then((snap) => {
        const loadedClients = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        console.log('[Add Visa Payment] Loaded clients:', loadedClients);
        setClients(loadedClients);
      });
      // Real-time sync for visa payments
      const qVisa = query(collection(db, 'payments'), where('type', '==', 'Visa'));
      const unsubscribeVisa = onSnapshot(qVisa, (snap) => {
        setVisaPayments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      // Fetch payment plans from admin (one-time fetch)
      getDocs(collection(db, 'feePlans')).then((plansSnap) => {
        setFeePlans(plansSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => {
        unsubscribeLang();
        unsubscribeVisa();
      };
    } catch {
      setError('Failed to fetch payments or plans');
      setLoading(false);
    }
  }, []);

  const handleEditChange = (id, value) => {
    setEditRows(prev => ({ ...prev, [id]: value }));
  };
  const handleRemarksChange = (id, value) => {
    setEditRemarks(prev => ({ ...prev, [id]: value }));
  };
  const handleStatusChange = (id, value) => {
    setStatusEdit(prev => ({ ...prev, [id]: value }));
  };
  const handleSaveEdit = async (payment, newRemarks) => {
    const paid = Number(editRows[payment.id]) || 0;
    const fee = Number(payment.languageFee) || 0;
    const due = fee - paid;
    const editedAt = new Date().toISOString();
    const remarks = newRemarks !== undefined ? newRemarks : payment.remarks || '';
    const editedBy = role || 'Manager';
    const paymentStatus = statusEdit[payment.id] !== undefined ? statusEdit[payment.id] : payment.paymentStatus || '';
    const editCount = (payment.editCount || 0) + 1;
    if (editCount > 10) return;
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        amountPaid: paid,
        due: due,
        editedAt: editedAt,
        remarks: remarks,
        editedBy: editedBy,
        paymentStatus: paymentStatus,
        editCount: editCount,
      });
      toast({ title: 'Payment updated!', status: 'success', duration: 2000, isClosable: true });
      // Refetch payments
      const langSnap = await getDocs(query(collection(db, 'payments'), where('type', '==', 'Language Class')));
      setLanguagePayments(langSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setEditRows(prev => ({ ...prev, [payment.id]: undefined }));
      setStatusEdit(prev => ({ ...prev, [payment.id]: undefined }));
    } catch (err) {
      toast({ title: 'Failed to update payment.', status: 'error', duration: 2000, isClosable: true });
    }
  };

  // Handler to save edits for a visa payment (both in payments collection and client doc)
  async function handleSaveVisaEdit(client, payment, idx, newRemarks) {
    const newAmount = editVisaRows[payment.id || idx] !== undefined ? Number(editVisaRows[payment.id || idx]) : payment.amount;
    const newDue = editVisaDueRows[payment.id || idx] !== undefined ? Number(editVisaDueRows[payment.id || idx]) : payment.due;
    // Update in payments collection if id exists
    if (payment.id) {
      await updateDoc(doc(db, 'payments', payment.id), {
        amount: newAmount,
        due: newDue,
        remarks: newRemarks !== undefined ? newRemarks : payment.remarks || '',
      });
    }
    // Update in client doc visaPayments array
    const clientRef = doc(db, 'clients', client.id);
    // Remove old payment and add updated one
    const updatedPayment = { ...payment, amount: newAmount, due: newDue, remarks: newRemarks !== undefined ? newRemarks : payment.remarks || '' };
    await updateDoc(clientRef, {
      visaPayments: arrayRemove(payment)
    });
    await updateDoc(clientRef, {
      visaPayments: arrayUnion(updatedPayment)
    });
    setEditVisaRows(prev => ({ ...prev, [payment.id || idx]: undefined }));
    setEditVisaDueRows(prev => ({ ...prev, [payment.id || idx]: undefined }));
    setEditRemarks(prev => ({ ...prev, [payment.id]: undefined }));
  }

  // Handler to delete a visa payment (both in payments collection and client doc)
  async function handleDeleteVisaPayment(client, payment, idx) {
    // Remove from payments collection if id exists
    if (payment.id) {
      await deleteDoc(doc(db, 'payments', payment.id));
    }
    // Remove from client doc visaPayments array
    const clientRef = doc(db, 'clients', client.id);
    await updateDoc(clientRef, {
      visaPayments: arrayRemove(payment)
    });
    // Refresh clients and visa payments
    const snap = await getDocs(collection(db, 'clients'));
    setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    const qVisa = query(collection(db, 'payments'), where('type', '==', 'Visa'));
    const visaSnap = await getDocs(qVisa);
    setVisaPayments(visaSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    toast({ title: 'Visa payment deleted!', status: 'success', duration: 2000, isClosable: true });
  }

  // Handler to delete a client
  async function handleDeleteClient(clientId) {
    await deleteDoc(doc(db, 'clients', clientId));
    // Refetch clients to update the table
    getDocs(collection(db, 'clients')).then((snap) => {
      setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    toast({ title: 'Client deleted!', status: 'success', duration: 2000, isClosable: true });
  }

  // Helper: find if client is studying a language
  function isStudyingLanguage(client) {
    return (
      (client.languageProficiency && client.languageProficiency !== 'None') ||
      (client.studyLanguage && client.studyLanguage !== 'None')
    );
  }

  // Combine: for each client studying a language, find their payment(s)
  const clientsStudyingLanguage = clients.filter(isStudyingLanguage);

  function normalize(str) {
    return (str || '').toString().trim().toLowerCase();
  }
  function getClientFeePlan(client) {
    if (!client || !feePlans.length) return null;
    // 1. Exact match: visaType + country + visaSubtype
    let plan = feePlans.find(plan =>
      normalize(plan.visaType) === normalize(client.visaType) &&
      normalize(plan.country) === normalize(client.country) &&
      normalize(plan.visaSubtype) === normalize(client.workingVisaSubtype)
    );
    if (plan) return plan;
    // 2. Fallback: visaType + country
    plan = feePlans.find(plan =>
      normalize(plan.visaType) === normalize(client.visaType) &&
      normalize(plan.country) === normalize(client.country)
    );
    if (plan) return plan;
    // 3. Fallback: visaType only
    plan = feePlans.find(plan =>
      normalize(plan.visaType) === normalize(client.visaType)
    );
    if (plan) return plan;
    // 4. Fallback: country only
    plan = feePlans.find(plan =>
      normalize(plan.country) === normalize(client.country)
    );
    if (plan) return plan;
    return null;
  }

  // Helper: get all visa payments for a client (from both payments collection and client doc)
  function getAllClientVisaPayments(client) {
    const fromPayments = visaPayments.filter(p => p.email === client.email);
    const fromClientDoc = Array.isArray(client.visaPayments) ? client.visaPayments : [];
    // Merge and sort by date (newest first)
    const all = [...fromPayments, ...fromClientDoc];
    return all.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  }

  // Handler: open modal for a client
  function openVisaModal(client) {
    setSelectedVisaClient(client);
    setVisaForm({ amount: '', date: '', planStep: '', total: 0 });
    setVisaModalOpen(true);
  }

  // Handler: save visa payment
  async function handleSaveVisaPayment() {
    if (!selectedVisaClient) return;
    const due = Math.max(0, Number(visaForm.total) - Number(visaForm.amount || 0));
    const paymentData = {
      name: selectedVisaClient.name,
      email: selectedVisaClient.email,
      address: selectedVisaClient.address,
      phone: selectedVisaClient.phone,
      processingStatus: visaForm.processingStatus,
      amount: Number(visaForm.amount),
      date: visaForm.date,
      planStep: visaForm.planStep,
      total: visaForm.total,
      due: due,
      visaType: selectedVisaClient.visaType,
      visaSubtype: selectedVisaClient.workingVisaSubtype || '',
      type: 'Visa',
      enteredBy: role || 'Manager',
      createdAt: new Date().toISOString(),
    };
    try {
      await addDoc(collection(db, 'payments'), paymentData);
      // Only add to the payments collection.
      toast({ title: 'Visa payment added!', status: 'success', duration: 2000, isClosable: true });
      setVisaModalOpen(false);
      setSelectedVisaClient(null);
      setVisaForm({ amount: '', date: '', planStep: '', total: 0 });
    } catch (err) {
      toast({ title: 'Failed to add visa payment.', status: 'error', duration: 2000, isClosable: true });
    }
  }

  // Filter logic for search
  const filteredLang = languagePayments.filter(p =>
    (!search ||
      (p.client && p.client.toLowerCase().includes(search.toLowerCase())) ||
      (p.email && p.email.toLowerCase().includes(search.toLowerCase()))
    )
  );
  const filteredVisa = visaPayments.filter(p =>
    (!search ||
      (p.client && p.client.toLowerCase().includes(search.toLowerCase())) ||
      (p.email && p.email.toLowerCase().includes(search.toLowerCase()))
    )
  );

  const LANGUAGE_FEES = {
    Japanese: 20000,
    IELTS: 15000,
    PTE: 18000,
    Other: 10000
  };

  const STUDENT_STATUS_FIELDS = [
    'Offer Letter',
    'COE/LOA Approved',
    'Visa Approved',
    'Visa Denied',
  ];
  const WORKING_STATUS_FIELDS = [
    'Contract Letter Issued',
    'Visa Applied',
    'COE Received',
    'VFS Applied',
    'Labour Approval',
    'Ticket Issued',
  ];

  function openViewPaymentsModal(client) {
    setViewPaymentsClient(client);
    setIsViewPaymentsModalOpen(true);
  }
  function closeViewPaymentsModal() {
    setViewPaymentsClient(null);
    setIsViewPaymentsModalOpen(false);
  }

  function getAllClientPlanSteps(client) {
    if (!client || !feePlans.length) return [];
    // Find all plans that match visaType, country, and visaSubtype
    const matchingPlans = feePlans.filter(plan =>
      normalize(plan.visaType) === normalize(client.visaType) &&
      normalize(plan.country) === normalize(client.country) &&
      normalize(plan.visaSubtype) === normalize(client.workingVisaSubtype)
    );
    // Aggregate all steps from all matching plans
    return matchingPlans.flatMap(plan => plan.steps || []);
  }

  return (
    <Box mb={8} p={4} bg="white" borderRadius="md" boxShadow="sm">
      <Tabs variant="enclosed-colored" colorScheme="orange" isFitted>
        <TabList>
          <Tab>Language Class Payments</Tab>
          <Tab>Client Visa Payments</Tab>
          <Tab>Add Payment</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <Box display="flex" justifyContent="center" alignItems="center" width="100%" py={6}>
              <Box
                bg="white"
                borderRadius="lg"
                boxShadow="md"
                p={2}
                mt={4}
                width="100%"
                maxW="1400px"
                minWidth="1000px"
                overflowX="auto"
              >
                <Table
                  variant="striped"
                  colorScheme="orange"
                  size="sm"
                  width="100%"
                  minWidth="1000px"
                  boxShadow="sm"
                  borderRadius="md"
                >
                  <TableCaption placement="top" fontWeight="bold" fontSize={{ base: 'md', md: 'lg' }} color="orange.600">
                    Payment Records
                  </TableCaption>
                  <Thead bg="orange.100">
                    <Tr>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>S.N.</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Date</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Name</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Email</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Language Class</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Language Fee</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Amount Paid</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Due</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Edited Date</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Remarks</Th>
                      <Th fontWeight="bold" fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {languagePayments.map((payment, idx) => {
                      const fee = Number(payment.languageFee) || 0;
                      const paid = editRows[payment.id] !== undefined ? Number(editRows[payment.id]) : Number(payment.amountPaid) || 0;
                      const due = fee - paid;
                      return (
                        <Tr key={payment.id} _hover={{ bg: "orange.50" }}>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{idx + 1}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.date || (payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : '')}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.name || payment.client}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.email}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.language || payment.languageProficiency || payment.studyLanguage}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>₹{fee}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                            <Input
                              size="sm"
                              type="number"
                              value={editRows[payment.id] !== undefined ? editRows[payment.id] : (payment.amountPaid || payment.amount || 0)}
                              onChange={e => handleEditChange(payment.id, e.target.value)}
                              width="90px"
                              mr={2}
                            />
                            <Button size="xs" colorScheme="green" onClick={() => handleSaveEdit(payment, editRemarks[payment.id])} disabled={editRows[payment.id] === undefined || editRows[payment.id] === (payment.amountPaid || payment.amount || 0)}>
                              Save
                            </Button>
                          </Td>
                          <Td fontWeight="bold" color={due > 0 ? "red.500" : "green.600"} fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                            ₹{due > 0 ? due : 0}
                          </Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.editedAt ? new Date(payment.editedAt).toLocaleString() : ''}</Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                            <Input
                              size="sm"
                              value={editRemarks[payment.id] !== undefined ? editRemarks[payment.id] : payment.remarks || ''}
                              onChange={e => handleRemarksChange(payment.id, e.target.value)}
                              width="120px"
                              mr={2}
                            />
                            <Button
                              size="xs"
                              colorScheme="green"
                              onClick={() => handleSaveEdit(payment, editRemarks[payment.id])}
                              disabled={editRemarks[payment.id] === (payment.remarks || '')}
                              mr={1}
                            >
                              Save
                            </Button>
                            <Button
                              size="xs"
                              colorScheme="red"
                              onClick={async () => {
                                await updateDoc(doc(db, 'payments', payment.id), { remarks: '' });
                                setEditRemarks(prev => ({ ...prev, [payment.id]: '' }));
                                toast({ title: 'Remarks deleted!', status: 'info', duration: 2000, isClosable: true });
                              }}
                              isDisabled={!payment.remarks && !editRemarks[payment.id]}
                            >
                              Delete
                            </Button>
                          </Td>
                          <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                            <Button size="xs" colorScheme="red" onClick={async () => {
                              await deleteDoc(doc(db, 'payments', payment.id));
                              toast({ title: 'Payment deleted!', status: 'info', duration: 2000, isClosable: true });
                              // Refresh payments
                              const langSnap = await getDocs(query(collection(db, 'payments'), where('type', '==', 'Language Class')));
                              setLanguagePayments(langSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                            }} leftIcon={<DeleteIcon />}>
                              Delete
                            </Button>
                          </Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
              </Box>
            </Box>
          </TabPanel>
          <TabPanel>
            <Input placeholder="Search by client name or email..." value={search} onChange={e => setSearch(e.target.value)} mb={4} w="300px" />
            {loading ? <Spinner /> : error ? <Box color="red.500">{error}</Box> : (
              <Box display="flex" justifyContent="center" alignItems="center" width="100%" py={6}>
                <Table size="sm" variant="striped" colorScheme="gray" width="auto" minWidth="1200px">
                  <Thead>
                    <Tr>
                      <Th minW="40px" px={3} textAlign="center">S.N.</Th>
                      <Th minW="120px" px={3} textAlign="center">NAME</Th>
                      <Th minW="180px" px={3} textAlign="center">EMAIL</Th>
                      <Th minW="100px" px={3} textAlign="center">DATE</Th>
                      <Th minW="110px" px={3} textAlign="center">VISA TYPE</Th>
                      <Th minW="180px" px={3} textAlign="center">VISA SUBTYPE</Th>
                      <Th minW="110px" px={3} textAlign="center">PLAN STEP</Th>
                      <Th minW="150px" px={3} textAlign="center">PROCESSING STATUS</Th>
                      <Th minW="100px" px={3} textAlign="center">AMOUNT PAID</Th>
                      <Th minW="120px" px={3} textAlign="center">TOTAL FOR STEP</Th>
                      <Th minW="100px" px={3} textAlign="center">DUES LEFT</Th>
                      <Th minW="110px" px={3} textAlign="center">ENTERED BY</Th>
                      <Th minW="120px" px={3} textAlign="center">ACTIONS</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {clients.map((client, idx) => {
                      const allVisaPayments = getAllClientVisaPayments(client);
                      if (allVisaPayments.length === 0) return null;
                      return allVisaPayments.map((payment, i) => (
                        <Tr key={payment.id || i}>
                          <Td minW="40px" px={3} py={3} textAlign="center">{idx + 1}</Td>
                          <Td minW="120px" px={3} py={3} textAlign="center">{payment.name}</Td>
                          <Td minW="180px" px={3} py={3} textAlign="center" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                            <Tooltip label={client.email} hasArrow>{client.email}</Tooltip>
                          </Td>
                          <Td minW="100px" px={3} py={3} textAlign="center">{payment.date}</Td>
                          <Td minW="110px" px={3} py={3} textAlign="center">{payment.visaType}</Td>
                          <Td minW="180px" px={3} py={3} textAlign="center" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                            <Tooltip label={payment.visaSubtype || '-'} hasArrow>{payment.visaSubtype || '-'}</Tooltip>
                          </Td>
                          <Td minW="110px" px={3} py={3} textAlign="center" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                            <Tooltip label={['First Plan', 'Second Plan', 'Third Plan'].find(label => (payment.planStep || '').includes(label)) || payment.planStep} hasArrow>
                              {['First Plan', 'Second Plan', 'Third Plan'].find(label => (payment.planStep || '').includes(label)) || payment.planStep}
                            </Tooltip>
                          </Td>
                          <Td minW="150px" px={3} py={3} textAlign="center" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                            <Tooltip label={payment.processingStatus || '-'} hasArrow>{payment.processingStatus || '-'}</Tooltip>
                          </Td>
                          <Td minW="100px" px={3} py={3} textAlign="center">{payment.amount}</Td>
                          <Td minW="120px" px={3} py={3} textAlign="center">{payment.total}</Td>
                          <Td minW="100px" px={3} py={3} textAlign="center">{payment.due}</Td>
                          <Td minW="110px" px={3} py={3} textAlign="center">{payment.enteredBy}</Td>
                          <Td minW="120px" px={3} py={3} textAlign="center"><HStack justify="center">
                            <Button
                              size="xs"
                              colorScheme="green"
                              onClick={() => handleSaveVisaEdit(client, payment, i, editRemarks[payment.id])}
                              disabled={(
                                (editVisaRows[payment.id || i] === undefined || Number(editVisaRows[payment.id || i]) === Number(payment.amount)) &&
                                (editVisaDueRows[payment.id || i] === undefined || Number(editVisaDueRows[payment.id || i]) === Number(payment.due))
                              )}
                            >
                              Save
                            </Button>
                            <Button
                              size="xs"
                              colorScheme="red"
                              ml={2}
                              onClick={() => handleDeleteVisaPayment(client, payment, i)}
                            >
                              Delete
                            </Button>
                          </HStack></Td>
                        </Tr>
                      ));
                    })}
                  </Tbody>
                </Table>
              </Box>
            )}
            <Modal isOpen={isVisaModalOpen && !!selectedVisaClient} onClose={() => setVisaModalOpen(false)}>
              <ModalOverlay />
              <ModalContent>
                <ModalHeader>Add Visa Payment</ModalHeader>
                <ModalCloseButton />
                <ModalBody>
                  {selectedVisaClient && (
                    <Box>
                      <Text mb={2}><b>Name:</b> {selectedVisaClient.name}</Text>
                      <Text mb={2}><b>Email:</b> {selectedVisaClient.email}</Text>
                      <Text mb={2}><b>Address:</b> {selectedVisaClient.address}</Text>
                      <Text mb={2}><b>Phone:</b> {selectedVisaClient.phone}</Text>
                      <Text mb={2}><b>Processing Status:</b> {selectedVisaClient.processingStatus}</Text>
                      {getAllClientPlanSteps(selectedVisaClient).length > 0 ? (
                        <Select
                          placeholder="Select Payment Plan Step"
                          value={visaForm.planStep}
                          onChange={e => {
                            const step = getAllClientPlanSteps(selectedVisaClient).find(
                              s => (s.label + s.amount + s.state + s.status) === e.target.value
                            );
                            setVisaForm(f => ({
                              ...f,
                              planStep: e.target.value,
                              total: step ? step.amount : 0
                            }));
                          }}
                          mb={2}
                        >
                          {getAllClientPlanSteps(selectedVisaClient).map(step => {
                            const stepValue = step.label + step.amount + step.state + step.status;
                            return (
                              <option key={stepValue} value={stepValue}>
                                {step.label} ({step.status}): ₹{step.amount}
                              </option>
                            );
                          })}
                        </Select>
                      ) : (
                        <Text color="red.500" mb={2}>No payment plan steps found for this client.</Text>
                      )}
                      <Input
                        placeholder="Amount Paid"
                        type="number"
                        value={visaForm.amount}
                        onChange={e => setVisaForm(f => ({ ...f, amount: e.target.value }))}
                        mb={2}
                      />
                      <Input
                        placeholder="Payment Date"
                        type="date"
                        value={visaForm.date}
                        onChange={e => setVisaForm(f => ({ ...f, date: e.target.value }))}
                        mb={2}
                      />
                      <Text mb={2}><b>Total for Step:</b> ₹{visaForm.total}</Text>
                      <Text mb={2}><b>Dues Left:</b> ₹{Math.max(0, visaForm.total - Number(visaForm.amount || 0))}</Text>
                    </Box>
                  )}
                </ModalBody>
                <ModalFooter>
                  <Button colorScheme="green" mr={3} onClick={handleSaveVisaPayment} isDisabled={!visaForm.amount || !visaForm.date || !visaForm.planStep}>
                    Save
                  </Button>
                  <Button onClick={() => {
                    setVisaModalOpen(false);
                    setSelectedVisaClient(null);
                    setVisaForm({ amount: '', date: '', planStep: '', total: 0 });
                  }}>
                    Cancel
                  </Button>
                </ModalFooter>
              </ModalContent>
            </Modal>
          </TabPanel>
          <TabPanel>
            {/* Add Payment Tab */}
            <Box maxW="500px" mx="auto" mt={4} p={4} bg="white" borderRadius="md" boxShadow="sm">
              <Heading size="md" mb={4}>Add Visa Payment</Heading>
              <Box mb={3} position="relative">
                <Input
                  placeholder="Search Client by name or email"
                  value={clientSearch}
                  onChange={e => {
                    setClientSearch(e.target.value);
                    setShowClientDropdown(true);
                  }}
                  onFocus={() => setShowClientDropdown(true)}
                  onBlur={() => setTimeout(() => setShowClientDropdown(false), 150)}
                />
                {showClientDropdown && (
                  <Box position="absolute" zIndex={10} bg="white" borderWidth={1} borderRadius="md" w="100%" maxH="200px" overflowY="auto" boxShadow="md">
                    {clients.filter(client => client.appliedWithUs).filter(client => {
                      const name = (client.name || '').toLowerCase().trim();
                      const email = (client.email || '').toLowerCase().trim();
                      const search = (clientSearch || '').toLowerCase().trim();
                      if (!search) return true; // Show all if search is empty
                      return name.includes(search) || email.includes(search);
                    }).map(client => (
                      <Box
                        key={client.id}
                        px={3} py={2}
                        _hover={{ bg: 'orange.100', cursor: 'pointer' }}
                        onMouseDown={() => {
                          setSelectedVisaClient(client);
                          setClientSearch(client.name + ' (' + client.email + ')');
                          setShowClientDropdown(false);
                          setVisaForm({ amount: '', date: '', planStep: '', total: 0 });
                        }}
                      >
                        {client.name} ({client.email})
                      </Box>
                    ))}
                    {clients.filter(client => client.appliedWithUs).filter(client => {
                      const name = (client.name || '').toLowerCase().trim();
                      const email = (client.email || '').toLowerCase().trim();
                      const search = (clientSearch || '').toLowerCase().trim();
                      if (!search) return false; // Only show 'no clients found' if search is not empty
                      return name.includes(search) || email.includes(search);
                    }).length === 0 && clientSearch && (
                      <Box px={3} py={2} color="gray.500">No clients found</Box>
                    )}
                  </Box>
                )}
              </Box>
              {selectedVisaClient && (
                <Box>
                  <Text mb={2}><b>Name:</b> {selectedVisaClient.name}</Text>
                  <Text mb={2}><b>Email:</b> {selectedVisaClient.email}</Text>
                  <Text mb={2}><b>Address:</b> {selectedVisaClient.address}</Text>
                  <Text mb={2}><b>Phone:</b> {selectedVisaClient.phone}</Text>
                  <Text mb={2}><b>Visa Type:</b> {selectedVisaClient.visaType}</Text>
                  {selectedVisaClient.workingVisaSubtype && (
                    <Text mb={2}><b>Visa Subtype:</b> {selectedVisaClient.workingVisaSubtype}</Text>
                  )}
                  <Select
                    placeholder="Select Processing Status (Step)"
                    value={visaForm.processingStatus || ''}
                    onChange={e => setVisaForm(f => ({ ...f, processingStatus: e.target.value }))}
                    mb={2}
                  >
                    {(selectedVisaClient.visaType === 'Working Visa' ? WORKING_STATUS_FIELDS : STUDENT_STATUS_FIELDS).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </Select>
                  {getAllClientPlanSteps(selectedVisaClient).length > 0 ? (
                    <Select
                      placeholder="Select Payment Plan Step"
                      value={visaForm.planStep}
                      onChange={e => {
                        const step = getAllClientPlanSteps(selectedVisaClient).find(
                          s => (s.label + s.amount + s.state + s.status) === e.target.value
                        );
                        setVisaForm(f => ({
                          ...f,
                          planStep: e.target.value,
                          total: step ? step.amount : 0
                        }));
                      }}
                      mb={2}
                    >
                      {getAllClientPlanSteps(selectedVisaClient).map(step => {
                        const stepValue = step.label + step.amount + step.state + step.status;
                        return (
                          <option key={stepValue} value={stepValue}>
                            {step.label} ({step.status}): ₹{step.amount}
                          </option>
                        );
                      })}
                    </Select>
                  ) : (
                    <Text color="red.500" mb={2}>No payment plan steps found for this client.</Text>
                  )}
                  <Input
                    placeholder="Amount Paid"
                    type="number"
                    value={visaForm.amount}
                    onChange={e => setVisaForm(f => ({ ...f, amount: e.target.value }))}
                    mb={2}
                  />
                  <Input
                    placeholder="Payment Date"
                    type="date"
                    value={visaForm.date}
                    onChange={e => setVisaForm(f => ({ ...f, date: e.target.value }))}
                    mb={2}
                  />
                  <Text mb={2}><b>Total for Step:</b> ₹{visaForm.total}</Text>
                  <Text mb={2}><b>Dues Left:</b> ₹{Math.max(0, visaForm.total - Number(visaForm.amount || 0))}</Text>
                  <Button colorScheme="green" mt={2} onClick={handleSaveVisaPayment} isDisabled={!visaForm.amount || !visaForm.date || !visaForm.planStep || !visaForm.processingStatus}>
                    Save Payment
                  </Button>
                  <Button ml={2} mt={2} onClick={() => {
                    setSelectedVisaClient(null);
                    setClientSearch('');
                    setVisaForm({ amount: '', date: '', planStep: '', total: 0 });
                  }}>
                    Cancel
                  </Button>
                </Box>
              )}
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>

      {/* Visa Payments Modal */}
      <Modal isOpen={isViewPaymentsModalOpen && !!viewPaymentsClient} onClose={closeViewPaymentsModal} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Visa Payments for {viewPaymentsClient?.name}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Table size="sm" variant="simple">
              <Thead>
                <Tr>
                  <Th>Date</Th>
                  <Th>Plan Step</Th>
                  <Th>Amount</Th>
                  <Th>Entered By</Th>
                </Tr>
              </Thead>
              <Tbody>
                {viewPaymentsClient && getAllClientVisaPayments(viewPaymentsClient).length > 0 ? (
                  getAllClientVisaPayments(viewPaymentsClient).map(payment => (
                    <Tr key={payment.id}>
                      <Td>{payment.date}</Td>
                      <Td>{payment.planStep}</Td>
                      <Td>{payment.amount}</Td>
                      <Td>{payment.enteredBy}</Td>
                    </Tr>
                  ))
                ) : (
                  <Tr><Td colSpan={4} style={{ textAlign: 'center' }}>No visa payments found for this client.</Td></Tr>
                )}
              </Tbody>
            </Table>
          </ModalBody>
          <ModalFooter>
            <Button onClick={closeViewPaymentsModal}>Close</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
} 