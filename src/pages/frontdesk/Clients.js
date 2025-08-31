import React, { useEffect, useState, useRef } from "react";
import { Box, Heading, Input, Button, Table, Thead, Tbody, Tr, Th, Td, VStack, HStack, useToast, Select, Textarea, Tooltip, Popover, PopoverTrigger, PopoverContent, PopoverArrow, PopoverCloseButton, PopoverHeader, PopoverBody, Text, Progress, Flex, Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton, useDisclosure } from "@chakra-ui/react";
import { collection, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/config";
import { supabase } from '../../supabaseClient';
import { useAuth } from '../../context/AuthContext';

const COUNTRY_OPTIONS = ["Japan", "Australia", "Canada", "UK", "USA", "Other"];
const VISA_TYPES = {
  Japan: ["Student Visa", "Working Visa"],
  Default: ["Student Visa", "Working Visa"]
};
const WORKING_VISA_SUBTYPES = ["TITP", "SSW", "GIJINKOKU (Bachelor's pass visa)"];
const LANGUAGE_OPTIONS = ["Japanese", "IELTS", "PTE", "None"];
const STUDY_LANGUAGE_OPTIONS = ["Japanese", "IELTS", "PTE", "Other", "None"];
const JAPANESE_LEVELS = ["N1", "N2", "N3", "N4", "N5"];
const PAYMENT_STATUS = ["Paid", "Partially Paid", "Pending", "Not Needed"];

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "", email: "", phone: "", address: "", country: "", visaType: "", workingVisaSubtype: "",
    languageProficiency: "", japaneseLevel: "", ieltsScores: { listening: "", reading: "", writing: "", speaking: "" },
    pteScores: { listening: "", reading: "", writing: "", speaking: "" }, studyLanguage: "", languageFee: "", paymentStatus: "",
    amountPaid: "", remarks: "",
    clientType: "new",
  });
  const [uploadingId, setUploadingId] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentUploadTask, setCurrentUploadTask] = useState(null);
  const toast = useToast();
  const fileInputs = useRef({});

  // Add state for manual document URL input
  const [manualDocUrl, setManualDocUrl] = useState({});

  // Add state for invoice modal
  const [invoiceClient, setInvoiceClient] = useState(null);
  const invoicePrintRef = useRef();

  // Add state for notes modal
  const [notesModalClient, setNotesModalClient] = useState(null);
  function openNotesModal(client) {
    setNotesModalClient(client);
  }
  function closeNotesModal() {
    setNotesModalClient(null);
  }

  // Add state for remarks editing
  const [remarksEdit, setRemarksEdit] = useState({});
  const [remarksModal, setRemarksModal] = useState({ open: false, client: null });

  const [tasks, setTasks] = useState([]);
  const { currentUser } = useAuth();

  const fetchClients = async () => {
    const snapshot = await getDocs(collection(db, "clients"));
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setClients(data);
  };

  useEffect(() => { fetchClients(); }, []);

  // Fetch tasks for all clients
  useEffect(() => {
    async function fetchTasks() {
      const snap = await getDocs(collection(db, 'tasks'));
      setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }
    fetchTasks();
  }, []);

  const handleDeleteClient = async (id) => {
    await deleteDoc(doc(db, "clients", id));
    toast({ title: "Client deleted", status: "info", duration: 2000, isClosable: true });
    fetchClients();
  };

  const startEditing = (client) => {
    setEditingId(client.id);
    setEditForm({
      name: client.name || "", email: client.email || "", phone: client.phone || "", address: client.address || "", country: client.country || "", visaType: client.visaType || "", workingVisaSubtype: client.workingVisaSubtype || "",
      languageProficiency: client.languageProficiency || "", japaneseLevel: client.japaneseLevel || "", ieltsScores: client.ieltsScores || { listening: "", reading: "", writing: "", speaking: "" },
      pteScores: client.pteScores || { listening: "", reading: "", writing: "", speaking: "" }, studyLanguage: client.studyLanguage || "", languageFee: client.languageFee || "", paymentStatus: client.paymentStatus || "",
      amountPaid: client.amountPaid || "", remarks: client.remarks || "",
      clientType: client.clientType || 'new',
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({
      name: "", email: "", phone: "", address: "", country: "", visaType: "", workingVisaSubtype: "",
      languageProficiency: "", japaneseLevel: "", ieltsScores: { listening: "", reading: "", writing: "", speaking: "" },
      pteScores: { listening: "", reading: "", writing: "", speaking: "" }, studyLanguage: "", languageFee: "", paymentStatus: "",
      amountPaid: "", remarks: "",
      clientType: "new",
    });
  };

  const saveEditing = async () => {
    await updateDoc(doc(db, "clients", editingId), { ...editForm });
    toast({ title: "Client updated", status: "success", duration: 2000, isClosable: true });
    setEditingId(null);
    fetchClients();
  };

  function renderLanguagePopover(client) {
    return (
      <Popover placement="top" trigger="click">
        <PopoverTrigger>
          <Button size="xs" variant="link" colorScheme="blue">
            {client.languageProficiency !== "None" ? client.languageProficiency : client.studyLanguage}
          </Button>
        </PopoverTrigger>
        <PopoverContent minW="220px">
          <PopoverArrow />
          <PopoverCloseButton />
          <PopoverHeader fontWeight="bold">Language Details</PopoverHeader>
          <PopoverBody>
            {client.languageProficiency === "Japanese" && (
              <>
                <b>Level:</b> {client.japaneseLevel || "-"}
              </>
            )}
            {client.languageProficiency === "IELTS" && client.ieltsScores && (
              <>
                <b>IELTS Bands:</b><br />
                L: {client.ieltsScores.listening || "-"}, R: {client.ieltsScores.reading || "-"}, W: {client.ieltsScores.writing || "-"}, S: {client.ieltsScores.speaking || "-"}
              </>
            )}
            {client.languageProficiency === "PTE" && client.pteScores && (
              <>
                <b>PTE Bands:</b><br />
                L: {client.pteScores.listening || "-"}, R: {client.pteScores.reading || "-"}, W: {client.pteScores.writing || "-"}, S: {client.pteScores.speaking || "-"}
              </>
            )}
            {client.languageProficiency === "None" && client.studyLanguage && client.studyLanguage !== "None" && (
              <>
                <b>Wants to Study:</b> {client.studyLanguage}
              </>
            )}
            {(!client.languageProficiency || client.languageProficiency === "None") && (!client.studyLanguage || client.studyLanguage === "None") && (
              <i>No language info</i>
            )}
          </PopoverBody>
        </PopoverContent>
      </Popover>
    );
  }

  function renderProcessingStatusPopover(client) {
    return (
      <Popover placement="top" trigger="click">
        <PopoverTrigger>
          <Button size="xs" colorScheme="blue" variant="outline">View Status</Button>
        </PopoverTrigger>
        <PopoverContent minW="260px">
          <PopoverArrow />
          <PopoverCloseButton />
          <PopoverHeader fontWeight="bold">Processing Status</PopoverHeader>
          <PopoverBody>
            {client.visaType === "Student Visa" ? (
              <VStack align="start" spacing={1} fontSize="xs">
                <Box><b>Offer Letter:</b> {client.offerLetterStatus || "—"}</Box>
                <Box><b>COE/LOA Approved:</b> {client.coeOrLoaApproved || "—"}</Box>
                <Box><b>Visa Approved:</b> {client.visaApproved || "—"}</Box>
                <Box><b>Visa Denied:</b> {client.visaDenied || "—"}</Box>
              </VStack>
            ) : client.visaType === "Working Visa" ? (
              <VStack align="start" spacing={1} fontSize="xs">
                <Box><b>Contract Letter Issued:</b> {client.contractLetterIssued || "—"}</Box>
                <Box><b>Visa Applied:</b> {client.visaApplied || "—"}</Box>
                <Box><b>COE Received:</b> {client.coeReceived || "—"}</Box>
                <Box><b>VFS Applied:</b> {client.vfsApplied || "—"}</Box>
                <Box><b>Labour Approval:</b> {client.labourApproval || "—"}</Box>
                <Box><b>Ticket Issued:</b> {client.ticketIssued || "—"}</Box>
              </VStack>
            ) : (
              <Text fontSize="xs">—</Text>
            )}
          </PopoverBody>
        </PopoverContent>
      </Popover>
    );
  }

  async function handleDocumentUpload(client, file) {
    if (!file || file.type !== "application/pdf") {
      toast({ title: "Please select a PDF file.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    setUploadingId(client.id);
    setUploadProgress(0);
    setCurrentUploadTask(null);
    try {
      // Upload to Supabase Storage
      const filePath = `client_docs/${client.name || "client"}_${Date.now()}.pdf`;
      const { data, error } = await supabase.storage.from('client-docs').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });
      if (error) throw error;
      // Get public URL
      const { data: publicUrlData } = supabase.storage.from('client-docs').getPublicUrl(filePath);
      const publicUrl = publicUrlData.publicUrl;
      // Save public URL to Firestore
      await updateDoc(doc(db, "clients", client.id), { documentUrl: publicUrl });
      toast({ title: "Document uploaded successfully", status: "success", duration: 2000, isClosable: true });
    } catch (err) {
      toast({ title: "PDF upload failed.", description: err.message, status: "error", duration: 3000, isClosable: true });
    }
    setUploadingId(null);
    setUploadProgress(0);
    setCurrentUploadTask(null);
    fetchClients();
    if (fileInputs.current[client.id]) fileInputs.current[client.id].value = "";
  }

  // Handler to save manual document URL
  async function handleManualDocUrlSave(clientId) {
    const url = manualDocUrl[clientId];
    if (!url || !/^https?:\/\//.test(url)) {
      toast({ title: "Please enter a valid URL.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    try {
      await updateDoc(doc(db, "clients", clientId), { documentUrl: url });
      toast({ title: "Document URL saved", status: "success", duration: 2000, isClosable: true });
      setManualDocUrl((prev) => ({ ...prev, [clientId]: "" }));
      fetchClients();
    } catch (err) {
      toast({ title: "Failed to save document URL.", description: err.message, status: "error", duration: 3000, isClosable: true });
    }
  }

  // Function to open invoice modal
  function openInvoiceModal(client) {
    setInvoiceClient(client);
  }
  function closeInvoiceModal() {
    setInvoiceClient(null);
  }
  function handlePrintInvoice() {
    if (invoicePrintRef.current) {
      const printContents = invoicePrintRef.current.innerHTML;
      const win = window.open('', '', 'height=700,width=900');
      win.document.write('<html><head><title>Invoice</title>');
      win.document.write('</head><body >');
      win.document.write(printContents);
      win.document.write('</body></html>');
      win.document.close();
      win.print();
    }
  }

  const handleRemarksChange = (id, value) => {
    setRemarksEdit(prev => ({ ...prev, [id]: value }));
  };
  const handleRemarksSave = async (client) => {
    const newRemarks = remarksEdit[client.id] !== undefined ? remarksEdit[client.id] : client.remarks || '';
    try {
      await updateDoc(doc(db, 'clients', client.id), { remarks: newRemarks });
      setRemarksEdit(prev => ({ ...prev, [client.id]: undefined }));
      fetchClients();
    } catch (err) {
      // Optionally show a toast or error
    }
  };

  return (
    <Box p={2} maxW="100vw">
      <Heading mb={2} fontSize="xl">Clients</Heading>
      <Box overflowX="auto" borderWidth={1} borderRadius="md" bg="white" p={2}>
        <Table variant="striped" colorScheme="gray" size="sm" minWidth="1300px">
          <Thead position="sticky" top={0} bg="gray.100" zIndex={1}>
            <Tr>
              <Th>#</Th>
              <Th>Date</Th>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>Phone</Th>
              <Th>Address</Th>
              <Th>Desired Country</Th>
              <Th>Visa Type</Th>
              <Th>Client Type</Th>
              <Th>Language</Th>
              <Th>Remarks</Th>
              <Th>Processing Status</Th>
              <Th>Document</Th>
              <Th>Tasks</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {clients.map((client, idx) => (
              <Tr key={client.id}>
                <Td>{idx + 1}</Td>
                <Td>{client.createdAt ? new Date(client.createdAt).toLocaleDateString() : "—"}</Td>
                <Td maxW="120px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                  <Tooltip label={client.name} isTruncated>{client.name}</Tooltip>
                </Td>
                <Td maxW="160px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                  <Tooltip label={client.email} isTruncated>{client.email}</Tooltip>
                </Td>
                <Td>{client.phone}</Td>
                <Td>{client.address}</Td>
                <Td>{client.country}</Td>
                <Td>{client.visaType}</Td>
                <Td>{editingId === client.id ? (
                  <Select value={editForm.clientType || 'new'} onChange={e => setEditForm(f => ({ ...f, clientType: e.target.value }))} size="sm">
                    <option value="new">New</option>
                    <option value="old">Old</option>
                    <option value="studying">Studying</option>
                  </Select>
                ) : (
                  client.clientType === 'old' ? 'Old' : client.clientType === 'studying' ? 'Studying' : 'New'
                )}</Td>
                <Td>{renderLanguagePopover(client)}</Td>
                <Td maxW="120px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                  <Button size="xs" colorScheme="blue" onClick={() => setRemarksModal({ open: true, client })}>
                    View Remarks
                  </Button>
                </Td>
                <Td>{renderProcessingStatusPopover(client)}</Td>
                <Td>
                  {client.documentUrl ? (
                    <Button size="xs" colorScheme="green" as="a" href={client.documentUrl} target="_blank" rel="noopener noreferrer">View Upload</Button>
                  ) : (
                    <Box>
                      <Input
                        size="xs"
                        placeholder="Paste Supabase public URL"
                        value={manualDocUrl[client.id] || ""}
                        onChange={e => setManualDocUrl(prev => ({ ...prev, [client.id]: e.target.value }))}
                        width="180px"
                        p={0}
                        m={0}
                      />
                      <Button
                        size="xs"
                        colorScheme="blue"
                        ml={2}
                        onClick={() => handleManualDocUrlSave(client.id)}
                      >
                        Save URL
                      </Button>
                    </Box>
                  )}
                </Td>
                <Td>
                  <Button size="xs" colorScheme="blue" onClick={() => openNotesModal(client)}>View Notes</Button>
                </Td>
                <Td>
                  <HStack>
                    <Button size="xs" colorScheme="orange" onClick={() => startEditing(client)}>Edit</Button>
                    <Button size="xs" colorScheme="red" onClick={() => handleDeleteClient(client.id)}>Delete</Button>
                  </HStack>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
        {/* Edit form as a modal or below the table for clarity (optional, not shown here) */}
        {editingId && (
          <Box mt={4} p={4} borderWidth={1} borderRadius="md" bg="gray.50" maxW="600px" mx="auto">
            <Heading size="md" mb={2}>Edit Client</Heading>
            <VStack spacing={2} align="stretch">
              <Input placeholder="Name" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} size="sm" />
              <Input placeholder="Email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} size="sm" />
              <Input placeholder="Phone" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} size="sm" />
              <Input placeholder="Address" value={editForm.address} onChange={e => setEditForm({ ...editForm, address: e.target.value })} size="sm" />
              <Select value={editForm.country} onChange={e => setEditForm({ ...editForm, country: e.target.value })} size="sm">
                <option value="">Select Desired Country</option>
                {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Select value={editForm.visaType} onChange={e => setEditForm({ ...editForm, visaType: e.target.value })} size="sm">
                <option value="">Select Visa Type</option>
                {VISA_TYPES[editForm.country] ? VISA_TYPES[editForm.country].map(v => <option key={v} value={v}>{v}</option>) : VISA_TYPES.Default.map(v => <option key={v} value={v}>{v}</option>)}
              </Select>
              {editForm.visaType === "Working Visa" && editForm.country === "Japan" && (
                <Select value={editForm.workingVisaSubtype} onChange={e => setEditForm({ ...editForm, workingVisaSubtype: e.target.value })} size="sm">
                  <option value="">Select Subtype</option>
                  {WORKING_VISA_SUBTYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
              )}
              <Select value={editForm.languageProficiency} onChange={e => setEditForm({ ...editForm, languageProficiency: e.target.value })} size="sm">
                <option value="">Select Language Proficiency</option>
                {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </Select>
              {editForm.languageProficiency === "Japanese" && (
                <Select value={editForm.japaneseLevel} onChange={e => setEditForm({ ...editForm, japaneseLevel: e.target.value })} size="sm">
                  <option value="">Select Japanese Level</option>
                  {JAPANESE_LEVELS.map(j => <option key={j} value={j}>{j}</option>)}
                </Select>
              )}
              {editForm.languageProficiency === "IELTS" && (
                <HStack spacing={1}>
                  <Input placeholder="L" value={editForm.ieltsScores.listening} onChange={e => setEditForm({ ...editForm, ieltsScores: { ...editForm.ieltsScores, listening: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="R" value={editForm.ieltsScores.reading} onChange={e => setEditForm({ ...editForm, ieltsScores: { ...editForm.ieltsScores, reading: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="W" value={editForm.ieltsScores.writing} onChange={e => setEditForm({ ...editForm, ieltsScores: { ...editForm.ieltsScores, writing: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="S" value={editForm.ieltsScores.speaking} onChange={e => setEditForm({ ...editForm, ieltsScores: { ...editForm.ieltsScores, speaking: e.target.value } })} size="xs" w="40px" />
                </HStack>
              )}
              {editForm.languageProficiency === "PTE" && (
                <HStack spacing={1}>
                  <Input placeholder="L" value={editForm.pteScores.listening} onChange={e => setEditForm({ ...editForm, pteScores: { ...editForm.pteScores, listening: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="R" value={editForm.pteScores.reading} onChange={e => setEditForm({ ...editForm, pteScores: { ...editForm.pteScores, reading: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="W" value={editForm.pteScores.writing} onChange={e => setEditForm({ ...editForm, pteScores: { ...editForm.pteScores, writing: e.target.value } })} size="xs" w="40px" />
                  <Input placeholder="S" value={editForm.pteScores.speaking} onChange={e => setEditForm({ ...editForm, pteScores: { ...editForm.pteScores, speaking: e.target.value } })} size="xs" w="40px" />
                </HStack>
              )}
              {editForm.languageProficiency === "None" && (
                <Select value={editForm.studyLanguage} onChange={e => setEditForm({ ...editForm, studyLanguage: e.target.value })} size="sm">
                  {STUDY_LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                </Select>
              )}
              <Textarea placeholder="Remarks" value={editForm.remarks} onChange={e => setEditForm({ ...editForm, remarks: e.target.value })} size="sm" />
              <HStack>
                <Button colorScheme="blue" size="sm" onClick={saveEditing}>Save</Button>
                <Button colorScheme="gray" size="sm" onClick={cancelEditing}>Cancel</Button>
              </HStack>
            </VStack>
          </Box>
        )}

        {/* Invoice Modal */}
        <Modal isOpen={!!invoiceClient} onClose={closeInvoiceModal} size="xl">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Invoice</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              {invoiceClient && (
                <Box ref={invoicePrintRef} p={4} fontFamily="'Segoe UI', Arial, sans-serif">
                  <Heading size="md" color="orange.600" mb={2}>Alice International Education Pvt.Ltd</Heading>
                  <Box mb={2}><b>Invoice No:</b> {invoiceClient.id}</Box>
                  <Box mb={2}><b>Date:</b> {invoiceClient.createdAt ? new Date(invoiceClient.createdAt).toLocaleDateString() : "—"}</Box>
                  <Box mb={2}><b>Client Name:</b> {invoiceClient.name}</Box>
                  <Box mb={2}><b>Email:</b> {invoiceClient.email}</Box>
                  <Box mb={2}><b>Phone:</b> {invoiceClient.phone}</Box>
                  <Box mb={2}><b>Address:</b> {invoiceClient.address}</Box>
                  <Box mb={2}><b>Language Class:</b> {invoiceClient.languageProficiency !== "None" ? invoiceClient.languageProficiency : invoiceClient.studyLanguage}</Box>
                  <Box mb={2}><b>Language Fee:</b> ₹{invoiceClient.languageFee}</Box>
                  <Box mb={2}><b>Payment Status:</b> {invoiceClient.paymentStatus}</Box>
                  <Box mb={2}><b>Amount Paid:</b> ₹{invoiceClient.amountPaid}</Box>
                  <Box mb={2}><b>Balance:</b> ₹{invoiceClient.languageFee - (Number(invoiceClient.amountPaid) || 0)}</Box>
                </Box>
              )}
            </ModalBody>
            <ModalFooter>
              <Button colorScheme="orange" mr={3} onClick={handlePrintInvoice}>Print</Button>
              <Button onClick={closeInvoiceModal}>Close</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>

        {/* Notes/Tasks Modal */}
        <Modal isOpen={!!notesModalClient} onClose={closeNotesModal} size="md">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Notes/Tasks from Manager for {notesModalClient?.name}</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <VStack align="stretch" spacing={2}>
                {tasks.filter(task => task.clientEmail === notesModalClient?.email || task.clientId === notesModalClient?.id).length > 0 ? (
                  tasks.filter(task => task.clientEmail === notesModalClient?.email || task.clientId === notesModalClient?.id).slice().reverse().map((task, idx, arr) => (
                    <Box key={arr.length - 1 - idx} p={2} borderWidth={1} borderRadius="md" bg="gray.50">
                      <Text fontSize="sm" color="gray.700"><b>{task.sender || 'Manager'}</b> ({task.createdAt ? new Date(task.createdAt).toLocaleString() : ''}):</Text>
                      <Text fontSize="md">{task.content}</Text>
                    </Box>
                  ))
                ) : (
                  <Text color="gray.500">No notes/tasks from manager for this client.</Text>
                )}
              </VStack>
            </ModalBody>
            <ModalFooter>
              <Button onClick={closeNotesModal}>Close</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>

        {remarksModal.open && (
          <Modal isOpen={remarksModal.open} onClose={() => setRemarksModal({ open: false, client: null })}>
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Remarks for {remarksModal.client?.name}</ModalHeader>
              <ModalCloseButton />
              <ModalBody>
                <Text whiteSpace="pre-wrap">{remarksModal.client?.remarks || 'No remarks.'}</Text>
              </ModalBody>
              <ModalFooter>
                <Button onClick={() => setRemarksModal({ open: false, client: null })}>Close</Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        )}
      </Box>
    </Box>
  );
} 