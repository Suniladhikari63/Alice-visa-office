import React from "react";
import { Box, VStack, Button, Text } from "@chakra-ui/react";
import { NavLink, useNavigate } from "react-router-dom";
import { getAuth, signOut } from "firebase/auth";

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    const auth = getAuth();
    await signOut(auth);
    navigate("/login");
  };

  return (
    <Box
      w="220px"
      h="100vh"
      bg="gray.700"
      color="white"
      p="6"
      display="flex"
      flexDirection="column"
    >
      <Text fontSize="2xl" fontWeight="bold" mb="6" textAlign="center">
        Front Desk
      </Text>
      <VStack align="stretch" spacing={3} flex="1">
        <Button as={NavLink} to="/dashboard" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Dashboard</Button>
        <Button as={NavLink} to="/dashboard/add-client" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Add Client</Button>
        <Button as={NavLink} to="/dashboard/clients" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>View Clients</Button>
        <Button as={NavLink} to="/dashboard/payments" variant="ghost" colorScheme="orange" justifyContent="start" _activeLink={{ bg: "orange.400", color: "white" }}>Payments</Button>
      </VStack>
      <Button colorScheme="red" mt="auto" onClick={handleLogout}>
        Logout
      </Button>
    </Box>
  );
} 