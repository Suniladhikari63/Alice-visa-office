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
  HStack,
  useToast,
} from "@chakra-ui/react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase/config";

export default function Clients() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [visaType, setVisaType] = useState("");
  const [clients, setClients] = useState([]);

  const toast = useToast();
  const collectionRef = collection(db, "clients");

  const fetchClients = async () => {
    const snapshot = await getDocs(collectionRef);
    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setClients(data);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleAddClient = async () => {
    if (!name || !email || !phone || !country || !visaType) {
      toast({
        title: "All fields are required.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    await addDoc(collectionRef, {
      name,
      email,
      phone,
      country,
      visaType,
      createdAt: new Date().toISOString(),
    });

    toast({
      title: "Client added successfully",
      status: "success",
      duration: 2000,
      isClosable: true,
    });

    setName("");
    setEmail("");
    setPhone("");
    setCountry("");
    setVisaType("");
    fetchClients();
  };

  const handleDeleteClient = async (id) => {
    await deleteDoc(doc(db, "clients", id));
    toast({
      title: "Client deleted",
      status: "info",
      duration: 2000,
      isClosable: true,
    });
    fetchClients();
  };

  return (
    <Box p={6}>
      <Heading mb={4}>Client Management</Heading>

      <VStack spacing={4} align="start" mb={6}>
        <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Input placeholder="Interested Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        <Input placeholder="Visa Type" value={visaType} onChange={(e) => setVisaType(e.target.value)} />
        <Button colorScheme="blue" onClick={handleAddClient}>
          Add Client
        </Button>
      </VStack>

      <Table variant="simple">
        <Thead>
          <Tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Phone</Th>
            <Th>Country</Th>
            <Th>Visa Type</Th>
            <Th>Action</Th>
          </Tr>
        </Thead>
        <Tbody>
          {clients.map((client) => (
            <Tr key={client.id}>
              <Td>{client.name}</Td>
              <Td>{client.email}</Td>
              <Td>{client.phone}</Td>
              <Td>{client.country}</Td>
              <Td>{client.visaType}</Td>
              <Td>
                <Button
                  size="sm"
                  colorScheme="red"
                  onClick={() => handleDeleteClient(client.id)}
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
