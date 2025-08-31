import React, { useState, useRef, useEffect } from 'react';
import { Box, Tabs, TabList, TabPanels, Tab, TabPanel, Input, Button, VStack, Heading, Text, Divider, Flex, Select, Table, Thead, Tbody, Tr, Th, Td, TableCaption } from '@chakra-ui/react';
import html2pdf from 'html2pdf.js';
import { collection, getDocs, addDoc, updateDoc, doc, onSnapshot, deleteDoc } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { useToast } from '@chakra-ui/react';
import { useAuth } from '../../../context/AuthContext';

export default function PaymentsDetail() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    language: '',
    languageFee: '',
    amountPaid: '',
  });
  const [invoice, setInvoice] = useState(null);
  const invoiceRef = useRef();
  const [payments, setPayments] = useState([]);
  const toast = useToast();
  const [editRows, setEditRows] = useState({});
  const [editRemarks, setEditRemarks] = useState({});
  const { currentUser } = useAuth();

  useEffect(() => {
    const q = collection(db, 'payments');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPayments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleGenerateInvoice = e => {
    e.preventDefault();
    const fee = Number(form.languageFee) || 0;
    const paid = Number(form.amountPaid) || 0;
    setInvoice({
      ...form,
      languageFee: fee,
      amountPaid: paid,
      due: fee - paid,
      date: new Date().toLocaleDateString(),
      invoiceNo: Math.random().toString(36).substr(2, 9).toUpperCase(),
    });
  };

  const handleSavePayment = async () => {
    const fee = Number(form.languageFee) || 0;
    const paid = Number(form.amountPaid) || 0;
    const paymentData = {
      name: form.name,
      email: form.email,
      phone: form.phone,
      address: form.address,
      language: form.language,
      languageFee: fee,
      amountPaid: paid,
      due: fee - paid,
      date: new Date().toLocaleDateString(),
      createdAt: new Date().toISOString(),
      type: 'Language Class',
      section: 'Front Desk',
      enteredBy: currentUser?.displayName || currentUser?.email || 'Front Desk',
    };
    if (!paymentData.language) {
      toast({ title: 'Please select a language.', status: 'warning', duration: 2000, isClosable: true });
      return;
    }
    try {
      await addDoc(collection(db, 'payments'), paymentData);
      await addDoc(collection(db, 'languageClassPayments'), paymentData); // Also save to languageClassPayments
      toast({ title: 'Payment saved!', status: 'success', duration: 2000, isClosable: true });
      setForm({ name: '', email: '', phone: '', address: '', language: '', languageFee: '', amountPaid: '' });
      setInvoice(null);
      // Refetch payments is handled by onSnapshot
    } catch (err) {
      toast({ title: 'Failed to save payment.', status: 'error', duration: 2000, isClosable: true });
    }
  };

  const handleEditChange = (id, value) => {
    setEditRows(prev => ({ ...prev, [id]: value }));
  };
  const handleRemarksChange = (id, value) => {
    setEditRemarks(prev => ({ ...prev, [id]: value }));
  };
  const handleSaveEdit = async (payment) => {
    const paid = Number(editRows[payment.id]) || 0;
    const fee = Number(payment.languageFee) || 0;
    const due = fee - paid;
    const editedAt = new Date().toISOString();
    const remarks = editRemarks[payment.id] !== undefined ? editRemarks[payment.id] : payment.remarks || '';
    const editCount = (payment.editCount || 0) + 1;
    if (editCount > 10) return;
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        amountPaid: paid,
        due: due,
        editedAt: editedAt,
        remarks: remarks,
        editCount: editCount,
      });
      toast({ title: 'Payment updated!', status: 'success', duration: 2000, isClosable: true });
      // Refetch payments
      const snap = await getDocs(collection(db, 'payments'));
      setPayments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setEditRows(prev => ({ ...prev, [payment.id]: undefined }));
      setEditRemarks(prev => ({ ...prev, [payment.id]: undefined }));
    } catch (err) {
      toast({ title: 'Failed to update payment.', status: 'error', duration: 2000, isClosable: true });
    }
  };

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;
    const opt = {
      margin: 0.5,
      filename: `invoice-${invoice.invoiceNo}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };
    await html2pdf().set(opt).from(invoiceRef.current).save();
  };

  // Add this function to reset the form and invoice
  const handleRefresh = () => {
    setForm({ name: '', email: '', phone: '', address: '', language: '', languageFee: '', amountPaid: '' });
    setInvoice(null);
  };

  // Add this function to cancel the invoice (if needed, though not explicitly in the edit)
  const handleCancelInvoice = () => {
    setInvoice(null);
  };

  const REMARKS_OPTIONS = ['Paid', 'Partially Paid', 'Not Needed', 'Pending'];

  return (
    <Box p={2} maxW="600px" mx="auto">
      <Tabs variant="enclosed-colored" colorScheme="orange" isFitted>
        <TabList>
          <Tab>Billing</Tab>
          <Tab>Payment Records</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <form onSubmit={handleGenerateInvoice}>
              <VStack spacing={4} align="start">
                <Input name="name" placeholder="Client Name" value={form.name} onChange={handleChange} required />
                <Input name="email" placeholder="Email" value={form.email} onChange={handleChange} required />
                <Input name="phone" placeholder="Phone" value={form.phone} onChange={handleChange} required />
                <Input name="address" placeholder="Address" value={form.address} onChange={handleChange} required />
                <Select name="language" placeholder="Select Language" value={form.language} onChange={handleChange} required>
                  <option value="Japanese">Japanese</option>
                  <option value="IELTS">IELTS</option>
                  <option value="PTE">PTE</option>
                  <option value="Other">Other</option>
                </Select>
                <Input name="languageFee" placeholder="Language Fee" value={form.languageFee} onChange={handleChange} type="number" required />
                <Input name="amountPaid" placeholder="Amount Paid" value={form.amountPaid} onChange={handleChange} type="number" required />
                <Text color="gray.600">Due: ₹{(Number(form.languageFee) || 0) - (Number(form.amountPaid) || 0)}</Text>
                <Button colorScheme="orange" type="submit">Generate Invoice</Button>
                <Button colorScheme="green" type="button" onClick={handleSavePayment}>Save</Button>
              </VStack>
            </form>
            {invoice && (
              <Box ref={invoiceRef} mt={8} p={8} borderWidth={1} borderRadius="md" bg="white" boxShadow="lg" maxW="700px" mx="auto" fontFamily="'Segoe UI', Arial, sans-serif">
                <Flex align="center" mb={4} justify="space-between">
                  <Heading size="lg" textAlign="right" color="orange.600" fontWeight="bold" letterSpacing={1}>
                    Alice International Education Pvt.Ltd
                  </Heading>
                </Flex>
                <Divider mb={4} />
                <Flex justify="space-between" mb={2}>
                  <Text><b>Invoice No:</b> {invoice.invoiceNo}</Text>
                  <Text><b>Date:</b> {invoice.date}</Text>
                </Flex>
                <Box mb={2}>
                  <Text mt={2}><b>Client Name:</b> {invoice.name}</Text>
                  <Text><b>Email:</b> {invoice.email}</Text>
                  <Text><b>Phone:</b> {invoice.phone}</Text>
                  <Text><b>Address:</b> {invoice.address}</Text>
                </Box>
                <Divider my={4} />
                <Box mb={2}>
                  <Text><b>Language Class:</b> {invoice.language}</Text>
                  <Text><b>Fee:</b> ₹{invoice.languageFee}</Text>
                  <Text><b>Amount Paid:</b> ₹{invoice.amountPaid}</Text>
                  <Text><b>Due:</b> ₹{invoice.due}</Text>
                </Box>
                <Divider my={4} />
                <Flex justify="flex-end" align="center" mt={8}>
                  <Box textAlign="center">
                    <Text fontWeight="bold" mb={8}>&nbsp;</Text>
                    <Text fontWeight="bold" borderTop="1px solid #333" pt={2}>Signature</Text>
                  </Box>
                </Flex>
                <Flex justify="flex-end" mt={4} gap={2}>
                  <Button colorScheme="blue" onClick={handleDownloadPDF}>Download PDF</Button>
                  <Button colorScheme="gray" variant="outline" onClick={handleRefresh}>Refresh</Button>
                  <Button colorScheme="red" variant="outline" onClick={handleCancelInvoice}>Cancel</Button>
                </Flex>
              </Box>
            )}
          </TabPanel>
          <TabPanel>
            <Box
              bg="white"
              borderRadius="lg"
              boxShadow="md"
              p={2}
              mt={4}
              w={{ base: '100%', md: '1000px' }}
              maxW="100vw"
              mx="auto"
              overflowX="auto"
              ml={{ base: 0, md: '-144px' }}
            >
              <Table
                variant="striped"
                colorScheme="orange"
                size="sm"
                width="100%"
                minWidth="600px"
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
                  {payments.map((payment, idx) => {
                    const fee = Number(payment.languageFee) || 0;
                    const paid = Number(payment.amount || payment.amountPaid) || 0;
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
                            isDisabled={(payment.editCount || 0) >= 10}
                          />
                          <Button size="xs" colorScheme="green" onClick={() => handleSaveEdit(payment)} disabled={editRows[payment.id] === undefined || editRows[payment.id] === (payment.amountPaid || payment.amount || 0) || (payment.editCount || 0) >= 10}>
                            Save
                          </Button>
                        </Td>
                        <Td fontWeight="bold" color={due > 0 ? "red.500" : "green.600"} fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                          ₹{Number(payment.languageFee) - (editRows[payment.id] !== undefined ? Number(editRows[payment.id]) : Number(payment.amountPaid || payment.amount) || 0) > 0 ? Number(payment.languageFee) - (editRows[payment.id] !== undefined ? Number(editRows[payment.id]) : Number(payment.amountPaid || payment.amount) || 0) : 0}
                        </Td>
                        <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.editedAt ? new Date(payment.editedAt).toLocaleString() : ''}</Td>
                        <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>{payment.remarks || '-'}</Td>
                        <Td fontSize={{ base: 'xs', md: 'md' }} px={{ base: 1, md: 3 }}>
                          <Button size="xs" colorScheme="red" onClick={async () => {
                            await deleteDoc(doc(db, 'payments', payment.id));
                            toast({ title: 'Payment deleted!', status: 'info', duration: 2000, isClosable: true });
                          }}>
                            Delete
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
} 