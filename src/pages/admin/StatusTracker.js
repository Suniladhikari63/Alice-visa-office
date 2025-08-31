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
  useToast,
  VStack,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  Spinner,
  Flex,
} from "@chakra-ui/react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { useAuth } from "../../context/AuthContext";

export default function StatusTracker() {
  const { role, loading } = useAuth();
  const [statusName, setStatusName] = useState("");
  const [statuses, setStatuses] = useState([]);
  const [editingStatus, setEditingStatus] = useState(null);
  const [editingName, setEditingName] = useState("");
  const toast = useToast();
  const [statusCounts, setStatusCounts] = useState({});
  const [countsLoading, setCountsLoading] = useState(true);

  const collectionRef = collection(db, "statuses");

  // Fetch statuses for CRUD and to build progress report
  const fetchStatuses = async () => {
    const snapshot = await getDocs(collectionRef);
    const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setStatuses(data);
  };

  useEffect(() => {
    fetchStatuses();
  }, []);

  // Fetch client counts per status dynamically when statuses change
  useEffect(() => {
    async function fetchClientStatusCounts() {
      setCountsLoading(true);
      try {
        const clientSnapshot = await getDocs(collection(db, "clients"));
        const counts = {};

        statuses.forEach(({ name }) => {
          counts[name] = 0;
        });

        clientSnapshot.forEach((doc) => {
          const clientStatus = doc.data().status || "";
          if (counts[clientStatus] !== undefined) {
            counts[clientStatus] += 1;
          }
        });

        setStatusCounts(counts);
      } catch (error) {
        console.error("Error fetching client status counts:", error);
      } finally {
        setCountsLoading(false);
      }
    }

    if (statuses.length > 0) {
      fetchClientStatusCounts();
    } else {
      setStatusCounts({});
      setCountsLoading(false);
    }
  }, [statuses]);

  // --- CRUD handlers from your code
  const handleAddStatus = async () => {
    if (!statusName.trim()) {
      toast({
        title: "Please enter a status name",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    await addDoc(collectionRef, {
      name: statusName.trim(),
      createdAt: new Date().toISOString(),
    });
    toast({
      title: "Status added",
      status: "success",
      duration: 2000,
      isClosable: true,
    });
    setStatusName("");
    fetchStatuses();
  };

  const startEditing = (status) => {
    setEditingStatus(status.id);
    setEditingName(status.name);
  };

  const cancelEditing = () => {
    setEditingStatus(null);
    setEditingName("");
  };

  const saveEditing = async () => {
    if (!editingName.trim()) {
      toast({
        title: "Status name cannot be empty",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    const docRef = doc(db, "statuses", editingStatus);
    await updateDoc(docRef, { name: editingName.trim() });
    toast({
      title: "Status updated",
      status: "success",
      duration: 2000,
      isClosable: true,
    });
    setEditingStatus(null);
    setEditingName("");
    fetchStatuses();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this status?")) return;
    await deleteDoc(doc(db, "statuses", id));
    toast({
      title: "Status deleted",
      status: "info",
      duration: 2000,
      isClosable: true,
    });
    fetchStatuses();
  };

  // Prepare data for bar chart
  const chartData = statuses.map(({ name }) => ({
    status: name,
    count: statusCounts[name] || 0,
  }));

  // Only after all hooks, do early returns
  if (loading) return null;
  if (role !== "admin") return <Box p={6} color="red.500">Access denied. Admins only.</Box>;

  return (
    <Box p={6}>
      <Heading mb={4}>Status Tracker</Heading>

      {/* --- Status CRUD --- */}
      <VStack spacing={3} mb={6} align="start" maxW="400px">
        <Input
          placeholder="Add new status"
          value={statusName}
          onChange={(e) => setStatusName(e.target.value)}
        />
        <Button colorScheme="blue" onClick={handleAddStatus}>
          Add Status
        </Button>
      </VStack>

      <Table variant="simple" maxW="600px" mb={10}>
        <Thead>
          <Tr>
            <Th>Status Name</Th>
            <Th>Actions</Th>
          </Tr>
        </Thead>
        <Tbody>
          {statuses.map(({ id, name }) => (
            <Tr key={id}>
              <Td>
                {editingStatus === id ? (
                  <Input
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    size="sm"
                    autoFocus
                  />
                ) : (
                  name
                )}
              </Td>
              <Td>
                {editingStatus === id ? (
                  <>
                    <Button
                      size="sm"
                      mr={2}
                      onClick={saveEditing}
                      colorScheme="green"
                    >
                      Save
                    </Button>
                    <Button size="sm" onClick={cancelEditing}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="sm"
                      mr={2}
                      onClick={() => startEditing({ id, name })}
                      colorScheme="orange"
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      colorScheme="red"
                      onClick={() => handleDelete(id)}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>

      {/* --- Client Progress Summary --- */}
      <Heading size="md" mb={4}>
        Client Progress Summary
      </Heading>

      {countsLoading ? (
        <Flex justify="center" align="center" height="100px">
          <Spinner />
        </Flex>
      ) : (
        <SimpleGrid columns={[1, 2, 3, 4]} spacing={4} maxW="600px" mb={10}>
          {statuses.map(({ id, name }) => (
            <Stat
              key={id}
              boxShadow="md"
              p={4}
              borderRadius="md"
              textAlign="center"
            >
              <StatLabel>{name}</StatLabel>
              <StatNumber>{statusCounts[name] || 0}</StatNumber>
            </Stat>
          ))}
        </SimpleGrid>
      )}

      {/* --- Bar Chart --- */}
      <Box maxW="700px" height="350px" mx="auto">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="status" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" fill="#3182CE" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
