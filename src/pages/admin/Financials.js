import React, { useEffect, useState } from "react";
import {
  Box,
  Heading,
  Input,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  VStack,
  useToast,
} from "@chakra-ui/react";
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";

export default function Financials() {
  const { role, loading } = useAuth();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("income"); // income or expense
  const [records, setRecords] = useState([]);
  const toast = useToast();
  const collectionRef = collection(db, "transactions");

  const fetchRecords = async () => {
    const snapshot = await getDocs(collectionRef);
    const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setRecords(data);
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  if (loading) return null;
  if (role !== "admin") return <Box p={6} color="red.500">Access denied. Admins only.</Box>;

  const handleAdd = async () => {
    if (!description || !amount || isNaN(amount)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid description and amount.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    await addDoc(collectionRef, {
      description,
      amount: parseFloat(amount),
      type,
      createdAt: new Date().toISOString(),
    });

    toast({
      title: "Record added",
      status: "success",
      duration: 2000,
      isClosable: true,
    });

    setDescription("");
    setAmount("");
    fetchRecords();
  };

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "transactions", id));
    toast({
      title: "Record deleted",
      status: "info",
      duration: 2000,
      isClosable: true,
    });
    fetchRecords();
  };

  // Calculate totals
  const totalIncome = records
    .filter((r) => r.type === "income")
    .reduce((sum, r) => sum + r.amount, 0);
  const totalExpense = records
    .filter((r) => r.type === "expense")
    .reduce((sum, r) => sum + r.amount, 0);
  const net = totalIncome - totalExpense;

  return (
    <Box p={6}>
      <Heading mb={4}>Financial Tracker</Heading>

      <VStack spacing={3} align="start" mb={6}>
        <Input
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Input
          placeholder="Amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #CBD5E0", // Chakra gray-300
            width: "100%",
            maxWidth: "200px",
          }}
        >
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <Button colorScheme="blue" onClick={handleAdd}>
          Add Record
        </Button>
      </VStack>

      <Box mb={4}>
        <strong>Total Income:</strong> ₹{totalIncome.toFixed(2)} <br />
        <strong>Total Expense:</strong> ₹{totalExpense.toFixed(2)} <br />
        <strong>Net Balance:</strong> ₹{net.toFixed(2)}
      </Box>

      <Table variant="simple">
        <Thead>
          <Tr>
            <Th>Description</Th>
            <Th>Amount</Th>
            <Th>Type</Th>
            <Th>Action</Th>
          </Tr>
        </Thead>
        <Tbody>
          {records.map((r) => (
            <Tr key={r.id}>
              <Td>{r.description}</Td>
              <Td>₹{r.amount.toFixed(2)}</Td>
              <Td style={{ color: r.type === "income" ? "green" : "red" }}>
                {r.type}
              </Td>
              <Td>
                <Button
                  size="sm"
                  colorScheme="red"
                  onClick={() => handleDelete(r.id)}
                >
                  Delete
                </Button>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
}
