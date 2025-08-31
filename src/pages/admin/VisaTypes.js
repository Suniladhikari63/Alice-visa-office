// src/pages/admin/VisaTypes.js
import React, { useEffect, useState } from "react";
import {
  Box,
  Heading,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Input,
  Textarea,
  useToast,
  Spinner,
  Flex,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useDisclosure,
} from "@chakra-ui/react";

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";

export default function VisaTypes() {
  const { role, loading } = useAuth();
  const [visaTypes, setVisaTypes] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [currentEdit, setCurrentEdit] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();

  // Fetch visa types from Firestore
  const fetchVisaTypes = async () => {
    setDataLoading(true);
    const snapshot = await getDocs(collection(db, "visa_types"));
    const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setVisaTypes(data);
    setDataLoading(false);
  };

  useEffect(() => {
    fetchVisaTypes();
  }, []);

  if (loading) return null;
  if (role !== "admin") return <Box p={6} color="red.500">Access denied. Admins only.</Box>;

  // Open modal and set form for edit or clear for new
  const openEditModal = (visaType = null) => {
    if (visaType) {
      setCurrentEdit(visaType);
      setForm({ name: visaType.name, description: visaType.description });
    } else {
      setCurrentEdit(null);
      setForm({ name: "", description: "" });
    }
    onOpen();
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Add or update visa type
  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast({ title: "Name is required", status: "error", duration: 3000 });
      return;
    }

    try {
      if (currentEdit) {
        // update
        const docRef = doc(db, "visa_types", currentEdit.id);
        await updateDoc(docRef, {
          name: form.name,
          description: form.description,
          updatedAt: serverTimestamp(),
        });
        toast({ title: "Visa Type updated", status: "success", duration: 3000 });
      } else {
        // add new
        await addDoc(collection(db, "visa_types"), {
          name: form.name,
          description: form.description,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        toast({ title: "Visa Type added", status: "success", duration: 3000 });
      }
      fetchVisaTypes();
      onClose();
    } catch (error) {
      toast({ title: "Error saving data", status: "error", duration: 3000 });
      console.error(error);
    }
  };

  // Delete visa type
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this visa type?")) return;
    try {
      await deleteDoc(doc(db, "visa_types", id));
      toast({ title: "Visa Type deleted", status: "info", duration: 3000 });
      fetchVisaTypes();
    } catch (error) {
      toast({ title: "Error deleting data", status: "error", duration: 3000 });
      console.error(error);
    }
  };

  return (
    <Box>
      <Heading mb="6">Visa Type Management</Heading>
      <Button mb="4" colorScheme="orange" onClick={() => openEditModal()}>
        + Add Visa Type
      </Button>

      {dataLoading ? (
        <Flex justify="center" mt="20">
          <Spinner size="xl" />
        </Flex>
      ) : visaTypes.length === 0 ? (
        <Box>No visa types found.</Box>
      ) : (
        <Table variant="simple" size="md">
          <Thead bg="orange.100">
            <Tr>
              <Th>Name</Th>
              <Th>Description</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {visaTypes.map(({ id, name, description }) => (
              <Tr key={id}>
                <Td>{name}</Td>
                <Td>{description}</Td>
                <Td>
                  <Button size="sm" mr="2" onClick={() => openEditModal({ id, name, description })}>
                    Edit
                  </Button>
                  <Button size="sm" colorScheme="red" onClick={() => handleDelete(id)}>
                    Delete
                  </Button>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      {/* Modal for Add/Edit */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{currentEdit ? "Edit Visa Type" : "Add Visa Type"}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Input
              placeholder="Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              mb="3"
            />
            <Textarea
              placeholder="Description"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
            />
          </ModalBody>
          <ModalFooter>
            <Button mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button colorScheme="orange" onClick={handleSubmit}>
              {currentEdit ? "Update" : "Add"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
