import React from "react";
import { Box, Flex } from "@chakra-ui/react";
import Sidebar from "./components/Sidebar";
import { Outlet } from "react-router-dom";

export default function FrontDeskDashboard() {
  return (
    <Flex>
      <Sidebar />
      <Box flex="1" p="6" overflowY="auto" minH="100vh">
        <Outlet />
      </Box>
    </Flex>
  );
} 