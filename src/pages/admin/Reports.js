import React, { useEffect, useState } from "react";
import {
  Box,
  Heading,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Spinner,
  Flex,
  Input,
  HStack,
  Button,
} from "@chakra-ui/react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useAuth } from "../../context/AuthContext";

export default function Reports() {
  const { role, loading } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  const [clientCount, setClientCount] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [transactions, setTransactions] = useState([]);

  // Helper: YYYY-MM-DD -> timestamp start of day
  const toTimestamp = (dateStr) => new Date(dateStr + "T00:00:00").getTime();

  const fetchClientCount = async () => {
    const snapshot = await getDocs(collection(db, "clients"));
    setClientCount(snapshot.size);
  };

  const fetchTransactions = async () => {
    setDataLoading(true);
    const coll = collection(db, "transactions");
    let q;

    if (startDate && endDate) {
      const startTs = toTimestamp(startDate);
      const endTs = toTimestamp(endDate) + 86400000 - 1;

      try {
        q = query(
          coll,
          where("createdAtTimestamp", ">=", startTs),
          where("createdAtTimestamp", "<=", endTs)
        );
      } catch {
        // fallback to full fetch
        q = coll;
      }
    } else {
      q = coll;
    }

    const snapshot = await getDocs(q);
    let txs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    // fallback manual filter if query failed
    if (startDate && endDate) {
      txs = txs.filter((tx) => {
        const ts = tx.createdAtTimestamp || new Date(tx.createdAt).getTime();
        return ts >= toTimestamp(startDate) && ts <= toTimestamp(endDate) + 86400000 - 1;
      });
    }

    setTransactions(txs);

    // Calculate totals
    let income = 0,
      expense = 0;
    txs.forEach((tx) => {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense") expense += tx.amount;
    });

    setTotalIncome(income);
    setTotalExpense(expense);
    setDataLoading(false);
  };

  useEffect(() => {
    fetchClientCount();
    fetchTransactions();
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [startDate, endDate]);

  if (loading) return null;
  if (role !== "admin" && role !== "manager") return <Box p={6} color="red.500">Access denied. Admins and Managers only.</Box>;

  // Prepare chart data grouped by date
  const chartData = transactions.reduce((acc, tx) => {
    const date = tx.createdAt
      ? new Date(tx.createdAt).toLocaleDateString()
      : "Unknown";
    const existing = acc.find((d) => d.date === date);
    if (existing) {
      if (tx.type === "income") existing.income += tx.amount;
      else if (tx.type === "expense") existing.expense += tx.amount;
    } else {
      acc.push({
        date,
        income: tx.type === "income" ? tx.amount : 0,
        expense: tx.type === "expense" ? tx.amount : 0,
      });
    }
    return acc;
  }, []);

  if (dataLoading) {
    return (
      <Flex justify="center" align="center" height="60vh">
        <Spinner size="xl" />
      </Flex>
    );
  }

  return (
    <Box p={6}>
      <Heading mb={6}>Reports</Heading>

      <HStack spacing={4} mb={6} maxW="400px">
        <Input
          type="date"
          placeholder="Start Date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <Input
          type="date"
          placeholder="End Date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Button colorScheme="blue" onClick={fetchTransactions}>
          Filter
        </Button>
      </HStack>

      <SimpleGrid columns={[1, 2, 3]} spacing={6} mb={10}>
        <Stat>
          <StatLabel>Total Clients</StatLabel>
          <StatNumber>{clientCount}</StatNumber>
          <StatHelpText>Registered in the system</StatHelpText>
        </Stat>

        <Stat>
          <StatLabel>Total Income</StatLabel>
          <StatNumber>₹{totalIncome.toFixed(2)}</StatNumber>
          <StatHelpText>From financial records</StatHelpText>
        </Stat>

        <Stat>
          <StatLabel>Total Expense</StatLabel>
          <StatNumber>₹{totalExpense.toFixed(2)}</StatNumber>
          <StatHelpText>From financial records</StatHelpText>
        </Stat>

        <Stat>
          <StatLabel>Net Balance</StatLabel>
          <StatNumber>₹{(totalIncome - totalExpense).toFixed(2)}</StatNumber>
          <StatHelpText>Income minus expenses</StatHelpText>
        </Stat>
      </SimpleGrid>

      <Box w="100%" h="400px">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="income"
              stroke="#38A169"
              activeDot={{ r: 8 }}
            />
            <Line
              type="monotone"
              dataKey="expense"
              stroke="#E53E3E"
              activeDot={{ r: 8 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
