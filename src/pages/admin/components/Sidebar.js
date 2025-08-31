// src/pages/admin/components/Sidebar.js
import React from "react";
import { Box, VStack, Button, Text } from "@chakra-ui/react";
import { NavLink, useNavigate } from "react-router-dom";
import { getAuth, signOut } from "firebase/auth";
import { useAuth } from "../../../context/AuthContext";

const navLinks = [
  { path: "home", label: "Dashboard" },
  { path: "visa-types", label: "Visa Types" },
  { path: "fee-structures", label: "Fee Structures" },
  { path: "clients", label: "Clients" },
  { path: "financials", label: "Financial Tracker" },
  { path: "status", label: "Status Tracker" },
  { path: "reports", label: "Reports" },
];

export default function Sidebar() {
  const { role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const auth = getAuth();
    await signOut(auth);
    navigate("/login");
  };

  return (
    <Box
      w="250px"
      h="100vh"
      bg="gray.800"
      color="white"
      p="6"
      display="flex"
      flexDirection="column"
    >
      <Text fontSize="2xl" fontWeight="bold" mb="6" textAlign="center">
        Admin Panel
      </Text>
      <VStack align="stretch" spacing={3} flex="1">
        <Button as={NavLink} to="/admin/home" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Dashboard</Button>
        {role === "admin" && (
          <>
            <Button as={NavLink} to="/admin/visa-types" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Visa Types</Button>
            <Button as={NavLink} to="/admin/fee-structures" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Fee Structures</Button>
            <Button as={NavLink} to="/admin/financials" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Financial Tracker</Button>
            <Button as={NavLink} to="/admin/status" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Status Tracker</Button>
          </>
        )}
        <Button as={NavLink} to="/admin/clients" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Clients</Button>
        {(role === "admin" || role === "manager") && (
          <Button as={NavLink} to="/admin/reports" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Reports</Button>
        )}
      </VStack>
      <Button colorScheme="red" mt="auto" onClick={handleLogout}>
        Logout
      </Button>
    </Box>
  );
}
