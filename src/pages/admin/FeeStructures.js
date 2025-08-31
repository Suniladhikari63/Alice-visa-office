import React, { useEffect, useState } from "react";
import {
  Box,
  Heading,
  Button,
  Input,
  Textarea,
  VStack,
  HStack,
  Text,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  useToast,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Select,
  IconButton,
} from "@chakra-ui/react";
import { db } from "../../firebase/config";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { EditIcon } from "@chakra-ui/icons";

export default function FeeStructures() {
  const { role, loading } = useAuth();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [feeStructures, setFeeStructures] = useState([]);
  const [visaCategory, setVisaCategory] = useState("");
  const [steps, setSteps] = useState([{ label: "", status: "", amount: "" }]);
  const [editingPlan, setEditingPlan] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const toast = useToast();
  const [country, setCountry] = useState("");
  const [visaSubtype, setVisaSubtype] = useState("");

  const VISA_CATEGORIES = ["TITP", "SSW", "GIJINKOKU (Bachelor's pass visa)", "Other"];
  const STATUS_OPTIONS = [
    "Offer Letter Applying",
    "Contract Letter Issued",
    "Visa Applied Applying",
    "COE Received Completed"
  ];
  const COUNTRY_OPTIONS = ["Japan", "Australia", "Canada", "UK", "USA", "Other"];

  const fetchData = async () => {
    const snapshot = await getDocs(collection(db, "feePlans"));
    const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setFeeStructures(data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return null;
  if (role !== "admin") return <Box p={6} color="red.500">Access denied. Admins only.</Box>;

  const handleAddStep = () => setSteps([...steps, { label: "", status: "", amount: "" }]);
  const handleRemoveStep = (idx) => setSteps(steps.filter((_, i) => i !== idx));
  const handleStepChange = (idx, field, value) => setSteps(steps.map((s, i) => i === idx ? { ...s, [field]: value } : s));

  const handleAddPlan = async () => {
    if (!visaCategory || (visaCategory !== "Other" && (!country || !visaSubtype)) || steps.some(s => !s.label || !s.status || !s.amount)) {
      toast({ title: "Missing fields", description: "All fields are required.", status: "error", duration: 3000, isClosable: true });
      return;
    }
    const planData = {
      steps: steps.map(s => ({ ...s, amount: parseFloat(s.amount), state: s.state || "" })),
      description,
      createdAt: Timestamp.now(),
    };
    if (visaCategory !== "Other") {
      planData.visaType = "Working Visa";
      planData.country = country.trim();
      planData.visaSubtype = visaSubtype.trim();
    } else {
      planData.visaCategory = visaCategory.trim();
    }
    await addDoc(collection(db, "feePlans"), planData);
    setVisaCategory("");
    setCountry("");
    setVisaSubtype("");
    setSteps([{ label: "", status: "", amount: "" }]);
    setDescription("");
    toast({ title: "Payment plan added", status: "success", duration: 2000, isClosable: true });
    fetchData();
  };

  const handleDeletePlan = async (id) => {
    await deleteDoc(doc(db, "feePlans", id));
    toast({ title: "Payment plan deleted", status: "info", duration: 2000, isClosable: true });
    fetchData();
  };

  return (
    <Box p="6">
      <Heading size="lg" mb="4">Manage Payment Plans (Working Visa)</Heading>
      <VStack align="start" spacing="3" mb="6">
        <Select placeholder="Select Visa Category" value={visaCategory} onChange={e => setVisaCategory(e.target.value)}>
          {VISA_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
        {visaCategory !== "Other" && (
          <>
            <Select placeholder="Select Country" value={country} onChange={e => setCountry(e.target.value)}>
              {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select placeholder="Select Working Visa Subtype" value={visaSubtype} onChange={e => setVisaSubtype(e.target.value)}>
              {VISA_CATEGORIES.filter(c => c !== "Other").map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </>
        )}
        {steps.map((step, idx) => (
          <HStack key={idx} spacing={2} align="center">
            <Select
              placeholder="Select Step Label"
              value={step.label}
              onChange={e => handleStepChange(idx, "label", e.target.value)}
            >
              <option value="First Plan">First Plan</option>
              <option value="Second Plan">Second Plan</option>
              <option value="Final Plan">Final Plan</option>
            </Select>
            <Select
              placeholder="Select Status"
              value={step.status}
              onChange={e => handleStepChange(idx, "status", e.target.value)}
            >
              <option value="Applying">Applying</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </Select>
            <Select
              placeholder="Select State"
              value={step.state || ""}
              onChange={e => handleStepChange(idx, "state", e.target.value)}
            >
              <option value="Offer Letter Issued">Offer Letter Issued</option>
              <option value="Contract Letter Issued">Contract Letter Issued</option>
              <option value="Visa Applied">Visa Applied</option>
              <option value="COE Received">COE Received</option>
              <option value="VFS Applied">VFS Applied</option>
              <option value="Labour Approval">Labour Approval</option>
              <option value="Ticket Issued">Ticket Issued</option>
            </Select>
            <Input placeholder="Amount" type="number" value={step.amount} onChange={e => handleStepChange(idx, "amount", e.target.value)} />
            <IconButton icon={<EditIcon />} aria-label="Remove Step" size="sm" colorScheme="red" onClick={() => handleRemoveStep(idx)} />
          </HStack>
        ))}
        <Button size="sm" onClick={handleAddStep}>Add Step</Button>
        <Textarea placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
        <Button colorScheme="blue" onClick={handleAddPlan}>Add Payment Plan</Button>
      </VStack>
      <Table variant="striped">
        <Thead>
          <Tr>
            <Th>Visa Type</Th>
            <Th>Country</Th>
            <Th>Visa Subtype</Th>
            <Th>Steps</Th>
            <Th>Description</Th>
            <Th>Action</Th>
          </Tr>
        </Thead>
        <Tbody>
          {feeStructures.map((plan) => (
            <Tr key={plan.id}>
              <Td>{plan.visaType || plan.visaCategory}</Td>
              <Td>{plan.country || '-'}</Td>
              <Td>{plan.visaSubtype || '-'}</Td>
              <Td>
                <VStack align="start" spacing={1}>
                  {plan.steps && plan.steps.map((s, i) => (
                    <Text key={i}>{s.label} ({s.status}): ₹{s.amount}</Text>
                  ))}
                </VStack>
              </Td>
              <Td>{plan.description}</Td>
              <Td>
                <Button size="sm" colorScheme="red" onClick={() => handleDeletePlan(plan.id)}>Delete</Button>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
}
