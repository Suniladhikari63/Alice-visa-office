import React, { useState, useEffect, useRef } from "react";
import { Box, Heading, Input, Button, VStack, useToast, Select, HStack, Text, Divider, Flex, Image } from "@chakra-ui/react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../../firebase/config";
import html2pdf from 'html2pdf.js';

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
const LANGUAGE_FEES = {
  Japanese: 20000,
  IELTS: 15000,
  PTE: 18000,
  Other: 10000
};

export default function AddClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [visaType, setVisaType] = useState("");
  const [workingVisaSubtype, setWorkingVisaSubtype] = useState("");
  const [languageProficiency, setLanguageProficiency] = useState("");
  const [japaneseLevel, setJapaneseLevel] = useState("");
  const [ieltsScores, setIeltsScores] = useState({ listening: "", reading: "", writing: "", speaking: "" });
  const [pteScores, setPteScores] = useState({ listening: "", reading: "", writing: "", speaking: "" });
  const [studyLanguage, setStudyLanguage] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const toast = useToast();
  const [showFee, setShowFee] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const invoiceRef = useRef();
  // Add state to track PDF generation
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  // Add state to control showing the Submit button after download
  const [showSubmitAfterDownload, setShowSubmitAfterDownload] = useState(false);
  // Add a new state: const [pendingClientData, setPendingClientData] = useState(null);
  // When generating the bill, set pendingClientData to the client data object, but do not add to Firestore yet.
  // On final submit (after bill is shown), add pendingClientData to Firestore, show a toast, and reset state.
  const [pendingClientData, setPendingClientData] = useState(null);
  const [clientType, setClientType] = useState('new');

  // When languageProficiency changes, if it's 'None', show the fee structure immediately
  useEffect(() => {
    if (languageProficiency === 'None') {
      setShowFee(true);
    }
  }, [languageProficiency]);

  const getVisaTypeOptions = () => {
    if (country === "Japan") return VISA_TYPES.Japan;
    if (country) return VISA_TYPES.Default;
    return [];
  };
  const getFee = () => {
    if (languageProficiency === "None" && studyLanguage) return 20000;
    if (languageProficiency !== "None") return LANGUAGE_FEES[languageProficiency] || 0;
    return 0;
  };

  const handleShowFee = (e) => {
    e.preventDefault();
    setShowFee(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!name || !email || !phone || !address || !country || !visaType || !languageProficiency) {
        toast({ title: "All required fields must be filled.", status: "warning", duration: 3000, isClosable: true });
        setSubmitting(false);
        return;
      }
      if (languageProficiency === "Japanese" && !japaneseLevel) {
        toast({ title: "Select Japanese level.", status: "warning", duration: 3000, isClosable: true });
        setSubmitting(false);
        return;
      }
      if (languageProficiency === "IELTS" && Object.values(ieltsScores).some(v => !v)) {
        toast({ title: "Fill all IELTS band scores.", status: "warning", duration: 3000, isClosable: true });
        setSubmitting(false);
        return;
      }
      if (languageProficiency === "PTE" && Object.values(pteScores).some(v => !v)) {
        toast({ title: "Fill all PTE band scores.", status: "warning", duration: 3000, isClosable: true });
        setSubmitting(false);
        return;
      }
      if (languageProficiency === "None" && !studyLanguage) {
        toast({ title: "Select which language to study.", status: "warning", duration: 3000, isClosable: true });
        setSubmitting(false);
        return;
      }
      if (languageProficiency === "None" && studyLanguage === "None") {
        // No fee/payment needed
      } else {
        // Remove amountPaid requirement
      }
      const fee = getFee();
      const paid = Number(amountPaid);
      const data = {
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
        fee,
        amountPaid: paid,
        createdAt: new Date().toISOString(),
        clientType,
      };
      await addDoc(collection(db, "clients"), data);
      toast({ title: "Client added successfully", status: "success", duration: 2000, isClosable: true });
      setName(""); setEmail(""); setPhone(""); setAddress(""); setCountry(""); setVisaType(""); setWorkingVisaSubtype(""); setLanguageProficiency(""); setJapaneseLevel(""); setIeltsScores({ listening: "", reading: "", writing: "", speaking: "" }); setPteScores({ listening: "", reading: "", writing: "", speaking: "" }); setStudyLanguage(""); setAmountPaid(""); setShowFee(false); setClientType('new');
    } catch (err) {
      toast({ title: "Submission failed. Please try again.", status: "error", duration: 3000, isClosable: true });
    }
    setSubmitting(false);
  };

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;
    setIsGeneratingPDF(true);
    await new Promise(resolve => setTimeout(resolve, 100)); // allow re-render
    const opt = {
      margin:       0.5,
      filename:     `invoice-${invoice?.invoiceNo || 'client'}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'a4', orientation: 'portrait' }
    };
    await html2pdf().set(opt).from(invoiceRef.current).save();
    setIsGeneratingPDF(false);
    toast({ title: 'Download completed!', status: 'success', duration: 2000, isClosable: true });
    setShowSubmitAfterDownload(true);
  };

  const handleCancelInvoice = () => {
    setInvoice(null);
    setShowSubmitAfterDownload(false); // Reset state when cancelling
  };

  return (
    <Box p={6} maxW="600px" mx="auto">
      {/* Print-only CSS */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #invoice-print { visibility: visible !important; position: absolute; left: 0; top: 0; width: 100vw; background: white; z-index: 9999; }
        }
        .no-pdf { display: none !important; }
      `}</style>
      <Heading mb={4}>Add New Client</Heading>
      <form onSubmit={handleSubmit} style={{ display: invoice ? 'none' : undefined }}>
        <VStack spacing={4} align="start">
          <Input placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
          <Input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          <Input placeholder="Phone" value={phone} onChange={e => setPhone(e.target.value)} required />
          <Input placeholder="Address" value={address} onChange={e => setAddress(e.target.value)} required />
          <Select placeholder="Select Country" value={country} onChange={e => { setCountry(e.target.value); setVisaType(""); setWorkingVisaSubtype(""); }} required>
            {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
          {country && (
            <Select placeholder="Select Visa Type" value={visaType} onChange={e => { setVisaType(e.target.value); setWorkingVisaSubtype(""); }} required>
              {getVisaTypeOptions().map(v => <option key={v} value={v}>{v}</option>)}
            </Select>
          )}
          {country === "Japan" && visaType === "Working Visa" && (
            <Select placeholder="Select Working Visa Subtype" value={workingVisaSubtype} onChange={e => setWorkingVisaSubtype(e.target.value)} required>
              {WORKING_VISA_SUBTYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          )}
          <Select placeholder="Language Proficiency" value={languageProficiency} onChange={e => { setLanguageProficiency(e.target.value); setJapaneseLevel(""); setIeltsScores({ listening: "", reading: "", writing: "", speaking: "" }); setPteScores({ listening: "", reading: "", writing: "", speaking: "" }); setStudyLanguage(""); }} required>
            {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </Select>
          {languageProficiency === "Japanese" && (
            <Select placeholder="Select Japanese Level" value={japaneseLevel} onChange={e => setJapaneseLevel(e.target.value)} required>
              {JAPANESE_LEVELS.map(j => <option key={j} value={j}>{j}</option>)}
            </Select>
          )}
          {languageProficiency === "IELTS" && (
            <HStack spacing={2} w="100%">
              <Input placeholder="Listening" value={ieltsScores.listening} onChange={e => setIeltsScores({ ...ieltsScores, listening: e.target.value })} required type="number" min="0" max="9" step="0.5" />
              <Input placeholder="Reading" value={ieltsScores.reading} onChange={e => setIeltsScores({ ...ieltsScores, reading: e.target.value })} required type="number" min="0" max="9" step="0.5" />
              <Input placeholder="Writing" value={ieltsScores.writing} onChange={e => setIeltsScores({ ...ieltsScores, writing: e.target.value })} required type="number" min="0" max="9" step="0.5" />
              <Input placeholder="Speaking" value={ieltsScores.speaking} onChange={e => setIeltsScores({ ...ieltsScores, speaking: e.target.value })} required type="number" min="0" max="9" step="0.5" />
            </HStack>
          )}
          {languageProficiency === "PTE" && (
            <HStack spacing={2} w="100%">
              <Input placeholder="Listening" value={pteScores.listening} onChange={e => setPteScores({ ...pteScores, listening: e.target.value })} required type="number" min="0" max="90" step="1" />
              <Input placeholder="Reading" value={pteScores.reading} onChange={e => setPteScores({ ...pteScores, reading: e.target.value })} required type="number" min="0" max="90" step="1" />
              <Input placeholder="Writing" value={pteScores.writing} onChange={e => setPteScores({ ...pteScores, writing: e.target.value })} required type="number" min="0" max="90" step="1" />
              <Input placeholder="Speaking" value={pteScores.speaking} onChange={e => setPteScores({ ...pteScores, speaking: e.target.value })} required type="number" min="0" max="90" step="1" />
            </HStack>
          )}
          {/* If language proficiency is None, show the fee structure section */}
          {languageProficiency === "None" && (
            <Box w="100%" p={4} borderWidth={1} borderRadius="md" bg="gray.50">
              <Divider mb={2} />
              <Text fontWeight="bold" mb={2}>Do you want to study a language?</Text>
              <Select
                placeholder="Select Language to Study"
                value={studyLanguage}
                onChange={e => setStudyLanguage(e.target.value)}
                required
              >
                <option value="IELTS">IELTS</option>
                <option value="Japanese">Japanese</option>
                <option value="PTE">PTE</option>
              </Select>
            </Box>
          )}
          {/* If language proficiency is not None, do not show fee structure, just submit */}
          <Select placeholder="Select Client Type" value={clientType} onChange={e => setClientType(e.target.value)} required>
            <option value="new">New</option>
            <option value="old">Old</option>
            <option value="studying">Studying</option>
          </Select>
          <Button colorScheme="blue" type="submit" isLoading={submitting} isDisabled={submitting}>
            Submit
          </Button>
        </VStack>
      </form>
      {invoice && (
        <Box id="invoice-print" ref={invoiceRef} mt={8} p={8} borderWidth={1} borderRadius="md" bg="white" boxShadow="lg" maxW="700px" mx="auto" fontFamily="'Segoe UI', Arial, sans-serif">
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
            <Text mt={2}><b>Client Name:</b> {invoice.client.name}</Text>
            <Text><b>Email:</b> {invoice.client.email}</Text>
            <Text><b>Phone:</b> {invoice.client.phone}</Text>
            <Text><b>Address:</b> {invoice.client.address}</Text>
          </Box>
          <Divider my={4} />
          <Box mb={2}>
            <Text><b>Language Class:</b> {invoice.language}</Text>
            <Text><b>Fee:</b> ₹{invoice.fee}</Text>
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
          <Flex justify="flex-end" mt={4} gap={2} className={isGeneratingPDF ? 'no-pdf' : ''}>
            <Button colorScheme="blue" onClick={handleDownloadPDF}>Download PDF</Button>
            <Button colorScheme="gray" variant="outline" onClick={handleCancelInvoice}>Cancel</Button>
          </Flex>
        </Box>
      )}
    </Box>
  );
} 