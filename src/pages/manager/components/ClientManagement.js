
import React, { useEffect, useState, useRef } from "react";
import { Box, Heading, Input, Button, Table, Thead, Tbody, Tr, Th, Td, VStack, HStack, useToast, Select, Textarea, Tooltip, Popover, PopoverTrigger, PopoverContent, PopoverArrow, PopoverCloseButton, PopoverHeader, PopoverBody, Text, Progress, Flex, Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton, useDisclosure, IconButton, FormControl, FormLabel, Divider, Tabs, TabList, TabPanels, Tab, TabPanel, Checkbox, Switch } from "@chakra-ui/react";
import { collection, getDocs, deleteDoc, doc, updateDoc, addDoc } from "firebase/firestore";
import { db } from "../../../firebase/config";
import { supabase } from '../../../supabaseClient';
import { useAuth } from '../../../context/AuthContext';
import { CheckIcon, CloseIcon } from '@chakra-ui/icons';
import { Pie, Bar } from 'react-chartjs-2';
import { Chart, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip as ChartTooltip, Legend } from 'chart.js';
Chart.register(ArcElement, BarElement, CategoryScale, LinearScale, ChartTooltip, Legend);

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
const PROCESSING_STATUS_OPTIONS = ['Pending', 'Completed', 'Denied', 'Applying'];

export default function ClientManagement() {
  const [clients, setClients] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "", email: "", phone: "", address: "", country: "", visaType: "", workingVisaSubtype: "",
    languageProficiency: "", japaneseLevel: "", ieltsScores: { listening: "", reading: "", writing: "", speaking: "" },
    pteScores: { listening: "", reading: "", writing: "", speaking: "" }, studyLanguage: "", languageFee: "", paymentStatus: "",
    amountPaid: "", remarks: "",
    clientType: "new",
    appliedWithUs: false,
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

  // Add state for remarks editing
  const [remarksEdit, setRemarksEdit] = useState({});
  const [remarksModal, setRemarksModal] = useState({ open: false, client: null });

  const { currentUser } = useAuth();

  // Add state for Add Client modal (replace previous newClient state)
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    country: "",
    visaType: "",
    workingVisaSubtype: "",
    languageProficiency: "",
    japaneseLevel: "",
    ieltsScores: { listening: "", reading: "", writing: "", speaking: "" },
    pteScores: { listening: "", reading: "", writing: "", speaking: "" },
    studyLanguage: "",
    remarks: "",
    clientType: "new",
    appliedWithUs: false,
  });
  const [addingClient, setAddingClient] = useState(false);

  // Add state for reportFilter
  const [reportFilter, setReportFilter] = useState('all');

  const openAddClient = () => setIsAddClientOpen(true);
  const closeAddClient = () => {
    setIsAddClientOpen(false);
    setAddForm({
      name: "",
      email: "",
      phone: "",
      address: "",
      country: "",
      visaType: "",
      workingVisaSubtype: "",
      languageProficiency: "",
      japaneseLevel: "",
      ieltsScores: { listening: "", reading: "", writing: "", speaking: "" },
      pteScores: { listening: "", reading: "", writing: "", speaking: "" },
      studyLanguage: "",
      remarks: "",
      clientType: "new",
      appliedWithUs: false,
    });
  };

  const getVisaTypeOptions = () => {
    if (addForm.country === "Japan") return VISA_TYPES.Japan;
    if (addForm.country) return VISA_TYPES.Default;
    return [];
  };

  const handleAddClient = async () => {
    const {
      name, email, phone, address, country, visaType, workingVisaSubtype,
      languageProficiency, japaneseLevel, ieltsScores, pteScores, studyLanguage, remarks
    } = addForm;
    if (!name || !email || !phone || !address || !country || !visaType || !languageProficiency) {
      toast({ title: "All required fields must be filled.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    if (languageProficiency === "Japanese" && !japaneseLevel) {
      toast({ title: "Select Japanese level.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    if (languageProficiency === "IELTS" && Object.values(ieltsScores).some(v => !v)) {
      toast({ title: "Fill all IELTS band scores.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    if (languageProficiency === "PTE" && Object.values(pteScores).some(v => !v)) {
      toast({ title: "Fill all PTE band scores.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    if (languageProficiency === "None" && !studyLanguage) {
      toast({ title: "Select which language to study.", status: "warning", duration: 3000, isClosable: true });
      return;
    }
    setAddingClient(true);
    try {
      await addDoc(collection(db, "clients"), {
        name,
        email,
        phone,
        address,
        country,
        visaType,
        workingVisaSubtype: visaType === "Working Visa" && country === "Japan" ? workingVisaSubtype : "",
        languageProficiency,
        japaneseLevel: languageProficiency === "Japanese" ? japaneseLevel : "",
        ieltsScores: languageProficiency === "IELTS" ? ieltsScores : {},
        pteScores: languageProficiency === "PTE" ? pteScores : {},
        studyLanguage: languageProficiency === "None" ? studyLanguage : "",
        remarks,
        createdAt: new Date().toISOString(),
        clientType: addForm.clientType,
        appliedWithUs: addForm.appliedWithUs,
      });
      toast({ title: "Client added successfully", status: "success", duration: 2000, isClosable: true });
      closeAddClient();
      fetchClients();
    } catch (e) {
      toast({ title: "Error adding client", status: "error", duration: 3000, isClosable: true });
    }
    setAddingClient(false);
  };

  const fetchClients = async () => {
    const snapshot = await getDocs(collection(db, "clients"));
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setClients(data);
  };

  useEffect(() => { fetchClients(); }, []);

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
      appliedWithUs: client.appliedWithUs || false,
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
      appliedWithUs: false,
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

  // Manager-specific processing status editor
  function ProcessingStatusEditor({ client }) {
    const [statusForm, setStatusForm] = useState({ ...client });
    const [savingStatus, setSavingStatus] = useState(false);
    const toast = useToast();

    const handleStatusChange = async (field, value) => {
      setStatusForm(f => ({ ...f, [field]: value }));
      setSavingStatus(true);
      try {
        await updateDoc(doc(db, 'clients', client.id), { [field]: value });
        toast({ title: 'Status updated', status: 'success' });
      } catch {
        toast({ title: 'Error updating status', status: 'error' });
      }
      setSavingStatus(false);
    };

    return (
      <Popover placement="top" trigger="click">
        <PopoverTrigger>
          <Button size="xs" colorScheme="orange" variant="outline">Edit Status</Button>
        </PopoverTrigger>
        <PopoverContent minW="260px">
          <PopoverArrow />
          <PopoverCloseButton />
          <PopoverHeader fontWeight="bold">Processing Status</PopoverHeader>
          <PopoverBody>
            {client.visaType === "Student Visa" ? (
              <VStack align="start" spacing={1} fontSize="xs">
                {["offerLetterStatus", "coeOrLoaApproved", "visaApproved", "visaDenied"].map(field => (
                  <FormControl key={field} mb={1}>
                    <FormLabel mb={0} fontSize="xs">{field === 'offerLetterStatus' ? 'Offer Letter' : field === 'coeOrLoaApproved' ? 'COE/LOA Approved' : field === 'visaApproved' ? 'Visa Approved' : 'Visa Denied'}</FormLabel>
                    <HStack>
                      <Select size="xs" value={statusForm[field] || ''} onChange={e => handleStatusChange(field, e.target.value)} isDisabled={savingStatus}>
                        <option value="">—</option>
                        {PROCESSING_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </Select>
                      <IconButton
                        aria-label="Mark as Completed"
                        icon={<CheckIcon />}
                        colorScheme={statusForm[field] === 'Completed' ? 'green' : 'gray'}
                        onClick={() => handleStatusChange(field, 'Completed')}
                        size="xs"
                        isRound
                        isDisabled={savingStatus}
                      />
                      <IconButton
                        aria-label="Reset Status"
                        icon={<CloseIcon />}
                        colorScheme={statusForm[field] ? 'red' : 'gray'}
                        onClick={() => handleStatusChange(field, '')}
                        size="xs"
                        isRound
                        isDisabled={savingStatus}
                      />
                    </HStack>
                  </FormControl>
                ))}
              </VStack>
            ) : client.visaType === "Working Visa" ? (
              <VStack align="start" spacing={1} fontSize="xs">
                {["contractLetterIssued", "visaApplied", "coeReceived", "vfsApplied", "labourApproval", "ticketIssued"].map(field => (
                  <FormControl key={field} mb={1}>
                    <FormLabel mb={0} fontSize="xs">{
                      field === 'contractLetterIssued' ? 'Contract Letter Issued' :
                      field === 'visaApplied' ? 'Visa Applied' :
                      field === 'coeReceived' ? 'COE Received' :
                      field === 'vfsApplied' ? 'VFS Applied' :
                      field === 'labourApproval' ? 'Labour Approval' :
                      'Ticket Issued'
                    }</FormLabel>
                    <HStack>
                      <Select size="xs" value={statusForm[field] || ''} onChange={e => handleStatusChange(field, e.target.value)} isDisabled={savingStatus}>
                        <option value="">—</option>
                        {PROCESSING_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </Select>
                      <IconButton
                        aria-label="Mark as Completed"
                        icon={<CheckIcon />}
                        colorScheme={statusForm[field] === 'Completed' ? 'green' : 'gray'}
                        onClick={() => handleStatusChange(field, 'Completed')}
                        size="xs"
                        isRound
                        isDisabled={savingStatus}
                      />
                      <IconButton
                        aria-label="Reset Status"
                        icon={<CloseIcon />}
                        colorScheme={statusForm[field] ? 'red' : 'gray'}
                        onClick={() => handleStatusChange(field, '')}
                        size="xs"
                        isRound
                        isDisabled={savingStatus}
                      />
                    </HStack>
                  </FormControl>
                ))}
              </VStack>
            ) : null}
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
      <HStack mb={4} justify="space-between">
        <Heading size="md">Client Management</Heading>
        <Button colorScheme="blue" onClick={openAddClient}>Add Client</Button>
      </HStack>
      <Tabs variant="enclosed-colored" colorScheme="orange" isFitted>
        <TabList>
          <Tab>Overview</Tab>
          <Tab>All Clients</Tab>
          <Tab>Visa Applicant</Tab>
          <Tab>Clients Report</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            {/* Overview Tab with Charts */}
            <Box mb={6}>
              <Heading size="md" mb={4}>Clients Overview</Heading>
              <HStack spacing={8} mb={8} align="start">
                <Box w="350px" p={4} borderWidth={1} borderRadius="md" bg="gray.50">
                  <Text fontWeight="bold" mb={2}>Client Type Distribution</Text>
                  <Pie
                    data={{
                      labels: ['New', 'Old', 'Studying'],
                      datasets: [{
                        data: [
                          clients.filter(c => c.clientType === 'new').length,
                          clients.filter(c => c.clientType === 'old').length,
                          clients.filter(c => c.clientType === 'studying').length
                        ],
                        backgroundColor: ['#3182ce', '#38a169', '#ed8936'],
                      }],
                    }}
                  />
                </Box>
                <Box w="350px" p={4} borderWidth={1} borderRadius="md" bg="gray.50">
                  <Text fontWeight="bold" mb={2}>Visa Status</Text>
                  <Bar
                    data={{
                      labels: ['Applicants', 'Granted', 'Rejected'],
                      datasets: [{
                        label: 'Count',
                        data: [
                          clients.filter(c => c.appliedWithUs).length,
                          clients.filter(c => c.appliedWithUs && c.visaDecision === 'granted').length,
                          clients.filter(c => c.appliedWithUs && c.visaDecision === 'rejected').length
                        ],
                        backgroundColor: ['#3182ce', '#38a169', '#e53e3e'],
                      }],
                    }}
                    options={{
                      responsive: true,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true } }
                    }}
                  />
                </Box>
                <Box w="350px" p={4} borderWidth={1} borderRadius="md" bg="gray.50">
                  <Text fontWeight="bold" mb={2}>Apply with us</Text>
                  <Pie
                    data={{
                      labels: ['Yes', 'No'],
                      datasets: [{
                        data: [
                          clients.filter(c => c.appliedWithUs).length,
                          clients.filter(c => !c.appliedWithUs).length
                        ],
                        backgroundColor: ['#38a169', '#e53e3e'],
                      }],
                    }}
                  />
                </Box>
              </HStack>
              {/* Add summary table below charts */}
              <Box mt={8}>
                <Heading size="sm" mb={2}>Summary Table</Heading>
                <Table variant="simple" size="md" maxW="600px" bg="white" borderRadius="md" boxShadow="sm">
                  <Thead>
                    <Tr>
                      <Th>#</Th>
                      <Th>Section</Th>
                      <Th isNumeric>Count</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    <Tr><Td>1</Td><Td>New Clients</Td><Td isNumeric>{clients.filter(c => c.clientType === 'new').length}</Td></Tr>
                    <Tr><Td>2</Td><Td>Old Clients</Td><Td isNumeric>{clients.filter(c => c.clientType === 'old').length}</Td></Tr>
                    <Tr><Td>3</Td><Td>Studying Clients</Td><Td isNumeric>{clients.filter(c => c.clientType === 'studying').length}</Td></Tr>
                    <Tr><Td>4</Td><Td>Visa Applicants</Td><Td isNumeric>{clients.filter(c => c.appliedWithUs).length}</Td></Tr>
                    <Tr><Td>5</Td><Td>Visa Granted</Td><Td isNumeric>{clients.filter(c => c.appliedWithUs && c.visaDecision === 'granted').length}</Td></Tr>
                    <Tr><Td>6</Td><Td>Visa Rejected</Td><Td isNumeric>{clients.filter(c => c.appliedWithUs && c.visaDecision === 'rejected').length}</Td></Tr>
                    <Tr><Td>7</Td><Td>Apply with us: Yes</Td><Td isNumeric>{clients.filter(c => c.appliedWithUs).length}</Td></Tr>
                    <Tr><Td>8</Td><Td>Apply with us: No</Td><Td isNumeric>{clients.filter(c => !c.appliedWithUs).length}</Td></Tr>
                  </Tbody>
                </Table>
              </Box>
            </Box>
          </TabPanel>
          <TabPanel>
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
                    <Th>Visa Subtype</Th>
                    <Th>Language</Th>
                    <Th>Remarks</Th>
                    <Th>Processing Status</Th>
                    <Th>Document</Th>
                    <Th>Apply with us?</Th>
                    <Th>Client Type</Th>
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
                      <Td>{client.workingVisaSubtype}</Td>
                      <Td>{renderLanguagePopover(client)}</Td>
                      <Td maxW="120px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                        <Button size="xs" colorScheme="blue" onClick={() => setRemarksModal({ open: true, client })}>
                          View Remarks
                        </Button>
                      </Td>
                      <Td>
                        <ProcessingStatusEditor client={client} />
                      </Td>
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
                        <HStack spacing={2}>
                          <Switch
                            isChecked={client.appliedWithUs || false}
                            onChange={async e => {
                              await updateDoc(doc(db, 'clients', client.id), { appliedWithUs: e.target.checked });
                              fetchClients();
                            }}
                            colorScheme="green"
                            size="md"
                          />
                          <Text fontWeight="bold" color={client.appliedWithUs ? 'green.600' : 'gray.500'}>
                            {client.appliedWithUs ? 'Yes' : 'No'}
                          </Text>
                        </HStack>
                      </Td>
                      <Td>
                        {editingId === client.id ? (
                          <Select value={editForm.clientType || 'new'} onChange={e => setEditForm(f => ({ ...f, clientType: e.target.value }))} size="sm">
                            <option value="new">New</option>
                            <option value="old">Old</option>
                            <option value="studying">Studying</option>
                          </Select>
                        ) : (
                          client.clientType === 'old' ? 'Old' : client.clientType === 'studying' ? 'Studying' : 'New'
                        )}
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
                    <Select value={editForm.clientType || 'new'} onChange={e => setEditForm(f => ({ ...f, clientType: e.target.value }))} size="sm">
                      <option value="new">New</option>
                      <option value="old">Old</option>
                      <option value="studying">Studying</option>
                    </Select>
                    <Checkbox isChecked={editForm.appliedWithUs} onChange={e => setEditForm(f => ({ ...f, appliedWithUs: e.target.checked }))}>
                      Apply with us?
                    </Checkbox>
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

              {/* Add Client Modal */}
              <Modal isOpen={isAddClientOpen} onClose={closeAddClient}>
                <ModalOverlay />
                <ModalContent>
                  <ModalHeader>Add Client</ModalHeader>
                  <ModalCloseButton />
                  <ModalBody>
                    <VStack spacing={3} align="stretch">
                      <Input placeholder="Name" value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} />
                      <Input placeholder="Email" value={addForm.email} onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))} />
                      <Input placeholder="Phone" value={addForm.phone} onChange={e => setAddForm(f => ({ ...f, phone: e.target.value }))} />
                      <Input placeholder="Address" value={addForm.address} onChange={e => setAddForm(f => ({ ...f, address: e.target.value }))} />
                      <Select placeholder="Select Country" value={addForm.country} onChange={e => setAddForm(f => ({ ...f, country: e.target.value, visaType: "", workingVisaSubtype: "" }))}>
                        {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                      </Select>
                      {addForm.country && (
                        <Select placeholder="Select Visa Type" value={addForm.visaType} onChange={e => setAddForm(f => ({ ...f, visaType: e.target.value, workingVisaSubtype: "" }))}>
                          {getVisaTypeOptions().map(v => <option key={v} value={v}>{v}</option>)}
                        </Select>
                      )}
                      {addForm.country === "Japan" && addForm.visaType === "Working Visa" && (
                        <Select placeholder="Select Working Visa Subtype" value={addForm.workingVisaSubtype} onChange={e => setAddForm(f => ({ ...f, workingVisaSubtype: e.target.value }))}>
                          {WORKING_VISA_SUBTYPES.map(s => <option key={s} value={s}>{s}</option>)}
                        </Select>
                      )}
                      <Select placeholder="Language Proficiency" value={addForm.languageProficiency} onChange={e => setAddForm(f => ({ ...f, languageProficiency: e.target.value, japaneseLevel: "", ieltsScores: { listening: "", reading: "", writing: "", speaking: "" }, pteScores: { listening: "", reading: "", writing: "", speaking: "" }, studyLanguage: "" }))}>
                        {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                      </Select>
                      {addForm.languageProficiency === "Japanese" && (
                        <Select placeholder="Select Japanese Level" value={addForm.japaneseLevel} onChange={e => setAddForm(f => ({ ...f, japaneseLevel: e.target.value }))}>
                          {JAPANESE_LEVELS.map(j => <option key={j} value={j}>{j}</option>)}
                        </Select>
                      )}
                      {addForm.languageProficiency === "IELTS" && (
                        <HStack spacing={2} w="100%">
                          <Input placeholder="Listening" value={addForm.ieltsScores.listening} onChange={e => setAddForm(f => ({ ...f, ieltsScores: { ...f.ieltsScores, listening: e.target.value } }))} type="number" min="0" max="9" step="0.5" />
                          <Input placeholder="Reading" value={addForm.ieltsScores.reading} onChange={e => setAddForm(f => ({ ...f, ieltsScores: { ...f.ieltsScores, reading: e.target.value } }))} type="number" min="0" max="9" step="0.5" />
                          <Input placeholder="Writing" value={addForm.ieltsScores.writing} onChange={e => setAddForm(f => ({ ...f, ieltsScores: { ...f.ieltsScores, writing: e.target.value } }))} type="number" min="0" max="9" step="0.5" />
                          <Input placeholder="Speaking" value={addForm.ieltsScores.speaking} onChange={e => setAddForm(f => ({ ...f, ieltsScores: { ...f.ieltsScores, speaking: e.target.value } }))} type="number" min="0" max="9" step="0.5" />
                        </HStack>
                      )}
                      {addForm.languageProficiency === "PTE" && (
                        <HStack spacing={2} w="100%">
                          <Input placeholder="Listening" value={addForm.pteScores.listening} onChange={e => setAddForm(f => ({ ...f, pteScores: { ...f.pteScores, listening: e.target.value } }))} type="number" min="0" max="90" step="1" />
                          <Input placeholder="Reading" value={addForm.pteScores.reading} onChange={e => setAddForm(f => ({ ...f, pteScores: { ...f.pteScores, reading: e.target.value } }))} type="number" min="0" max="90" step="1" />
                          <Input placeholder="Writing" value={addForm.pteScores.writing} onChange={e => setAddForm(f => ({ ...f, pteScores: { ...f.pteScores, writing: e.target.value } }))} type="number" min="0" max="90" step="1" />
                          <Input placeholder="Speaking" value={addForm.pteScores.speaking} onChange={e => setAddForm(f => ({ ...f, pteScores: { ...f.pteScores, speaking: e.target.value } }))} type="number" min="0" max="90" step="1" />
                        </HStack>
                      )}
                      {addForm.languageProficiency === "None" && (
                        <Box w="100%" p={4} borderWidth={1} borderRadius="md" bg="gray.50">
                          <Divider mb={2} />
                          <Text fontWeight="bold" mb={2}>Do you want to study a language?</Text>
                          <Select
                            placeholder="Select Language to Study"
                            value={addForm.studyLanguage}
                            onChange={e => setAddForm(f => ({ ...f, studyLanguage: e.target.value }))}
                          >
                            <option value="IELTS">IELTS</option>
                            <option value="Japanese">Japanese</option>
                            <option value="PTE">PTE</option>
                          </Select>
                        </Box>
                      )}
                      <Select placeholder="Select Client Type" value={addForm.clientType} onChange={e => setAddForm(f => ({ ...f, clientType: e.target.value }))}>
                        <option value="new">New</option>
                        <option value="old">Old</option>
                        <option value="studying">Studying</option>
                      </Select>
                      <Checkbox isChecked={addForm.appliedWithUs} onChange={e => setAddForm(f => ({ ...f, appliedWithUs: e.target.checked }))}>
                        Apply with us?
                      </Checkbox>
                      <Textarea placeholder="Remarks (Manager only)" value={addForm.remarks} onChange={e => setAddForm(f => ({ ...f, remarks: e.target.value }))} />
                    </VStack>
                  </ModalBody>
                  <ModalFooter>
                    <Button colorScheme="blue" mr={3} onClick={handleAddClient} isLoading={addingClient}>Add</Button>
                    <Button onClick={closeAddClient}>Cancel</Button>
                  </ModalFooter>
                </ModalContent>
              </Modal>
            </Box>
          </TabPanel>
          <TabPanel>
            {/* Visa Applicant Table */}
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
                    <Th>Visa Subtype</Th>
                    <Th>Language</Th>
                    <Th>Remarks</Th>
                    <Th>Processing Status</Th>
                    <Th>Document</Th>
                    <Th>Apply with us?</Th>
                    <Th>Client Type</Th>
                    <Th>Visa Granted</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {clients.filter(c => c.appliedWithUs).map((client, idx) => (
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
                      <Td>{client.workingVisaSubtype}</Td>
                      <Td>{renderLanguagePopover(client)}</Td>
                      <Td maxW="120px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                        <Button size="xs" colorScheme="blue" onClick={() => setRemarksModal({ open: true, client })}>
                          View Remarks
                        </Button>
                      </Td>
                      <Td>
                        <ProcessingStatusEditor client={client} />
                      </Td>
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
                        <HStack spacing={2}>
                          <Switch
                            isChecked={client.appliedWithUs || false}
                            onChange={async e => {
                              await updateDoc(doc(db, 'clients', client.id), { appliedWithUs: e.target.checked });
                              fetchClients();
                            }}
                            colorScheme="green"
                            size="md"
                          />
                          <Text fontWeight="bold" color={client.appliedWithUs ? 'green.600' : 'gray.500'}>
                            {client.appliedWithUs ? 'Yes' : 'No'}
                          </Text>
                        </HStack>
                      </Td>
                      <Td>
                        {editingId === client.id ? (
                          <Select value={editForm.clientType || 'new'} onChange={e => setEditForm(f => ({ ...f, clientType: e.target.value }))} size="sm">
                            <option value="new">New</option>
                            <option value="old">Old</option>
                            <option value="studying">Studying</option>
                          </Select>
                        ) : (
                          client.clientType === 'old' ? 'Old' : client.clientType === 'studying' ? 'Studying' : 'New'
                        )}
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Switch
                            isChecked={client.visaDecision === 'granted'}
                            onChange={async e => {
                              await updateDoc(doc(db, 'clients', client.id), { visaDecision: e.target.checked ? 'granted' : null });
                              fetchClients();
                            }}
                            colorScheme="green"
                            size="md"
                          />
                          <Text fontWeight="bold" color={client.visaDecision === 'granted' ? 'green.600' : 'gray.500'}>
                            {client.visaDecision === 'granted' ? 'Yes' : 'No'}
                          </Text>
                        </HStack>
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
            </Box>
          </TabPanel>
          <TabPanel>
            {/* Clients Report Tab */}
            <Box mb={4}>
              <HStack spacing={2}>
                <Button size="sm" colorScheme={reportFilter === 'all' ? 'orange' : 'gray'} onClick={() => setReportFilter('all')}>All Clients</Button>
                <Button size="sm" colorScheme={reportFilter === 'new' ? 'orange' : 'gray'} onClick={() => setReportFilter('new')}>New Clients</Button>
                <Button size="sm" colorScheme={reportFilter === 'old' ? 'orange' : 'gray'} onClick={() => setReportFilter('old')}>Old Clients</Button>
                <Button size="sm" colorScheme={reportFilter === 'studying' ? 'orange' : 'gray'} onClick={() => setReportFilter('studying')}>Studying Clients</Button>
                <Button size="sm" colorScheme={reportFilter === 'yes' ? 'orange' : 'gray'} onClick={() => setReportFilter('yes')}>Apply with us: Yes</Button>
                <Button size="sm" colorScheme={reportFilter === 'no' ? 'orange' : 'gray'} onClick={() => setReportFilter('no')}>Apply with us: No</Button>
                <Button size="sm" colorScheme={reportFilter === 'visaGrantedYes' ? 'green' : 'gray'} onClick={() => setReportFilter('visaGrantedYes')}>Visa Granted: Yes</Button>
                <Button size="sm" colorScheme={reportFilter === 'visaGrantedNo' ? 'red' : 'gray'} onClick={() => setReportFilter('visaGrantedNo')}>Visa Granted: No</Button>
              </HStack>
            </Box>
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
                    <Th>Visa Subtype</Th>
                    <Th>Language</Th>
                    <Th>Remarks</Th>
                    <Th>Processing Status</Th>
                    <Th>Document</Th>
                    <Th>Apply with us?</Th>
                    <Th>Client Type</Th>
                    <Th>Visa Granted</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {clients.filter(client => {
                    if (reportFilter === 'all') return true;
                    if (reportFilter === 'new') return client.clientType === 'new';
                    if (reportFilter === 'old') return client.clientType === 'old';
                    if (reportFilter === 'studying') return client.clientType === 'studying';
                    if (reportFilter === 'yes') return client.appliedWithUs === true;
                    if (reportFilter === 'no') return client.appliedWithUs === false;
                    if (reportFilter === 'visaGrantedYes') return client.appliedWithUs === true && client.visaDecision === 'granted';
                    if (reportFilter === 'visaGrantedNo') return client.appliedWithUs === true && client.visaDecision !== 'granted';
                    return true;
                  }).map((client, idx) => (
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
                      <Td>{client.workingVisaSubtype}</Td>
                      <Td>{renderLanguagePopover(client)}</Td>
                      <Td maxW="120px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                        <Button size="xs" colorScheme="blue" onClick={() => setRemarksModal({ open: true, client })}>
                          View Remarks
                        </Button>
                      </Td>
                      <Td>
                        <ProcessingStatusEditor client={client} />
                      </Td>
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
                        <HStack spacing={2}>
                          <Switch
                            isChecked={client.appliedWithUs || false}
                            onChange={async e => {
                              await updateDoc(doc(db, 'clients', client.id), { appliedWithUs: e.target.checked });
                              fetchClients();
                            }}
                            colorScheme="green"
                            size="md"
                          />
                          <Text fontWeight="bold" color={client.appliedWithUs ? 'green.600' : 'gray.500'}>
                            {client.appliedWithUs ? 'Yes' : 'No'}
                          </Text>
                        </HStack>
                      </Td>
                      <Td>
                        {editingId === client.id ? (
                          <Select value={editForm.clientType || 'new'} onChange={e => setEditForm(f => ({ ...f, clientType: e.target.value }))} size="sm">
                            <option value="new">New</option>
                            <option value="old">Old</option>
                            <option value="studying">Studying</option>
                          </Select>
                        ) : (
                          client.clientType === 'old' ? 'Old' : client.clientType === 'studying' ? 'Studying' : 'New'
                        )}
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Switch
                            isChecked={client.visaDecision === 'granted'}
                            onChange={async e => {
                              await updateDoc(doc(db, 'clients', client.id), { visaDecision: e.target.checked ? 'granted' : null });
                              fetchClients();
                            }}
                            colorScheme="green"
                            size="md"
                          />
                          <Text fontWeight="bold" color={client.visaDecision === 'granted' ? 'green.600' : 'gray.500'}>
                            {client.visaDecision === 'granted' ? 'Yes' : 'No'}
                          </Text>
                        </HStack>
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
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
} 