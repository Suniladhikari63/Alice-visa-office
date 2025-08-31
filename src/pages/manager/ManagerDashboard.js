import React from 'react';
import { Tabs, TabList, TabPanels, Tab, TabPanel, Box, Heading } from '@chakra-ui/react';
import ClientManagement from './components/ClientManagement';
import ClientsPayment from './components/FrontDeskPayments';
import NotesTasks from './components/NotesTasks';
import PaymentPlanSection from './components/PaymentPlanSection';
import FinalTransactionReport from './components/FinalTransactionReport';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function ManagerDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };
  return (
    <Box p={4}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={6}>
        <Heading size="lg">Manager Dashboard</Heading>
        <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#FF8800', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Logout</button>
      </Box>
      <Tabs variant="enclosed-colored" colorScheme="orange" isFitted>
        <TabList>
          <Tab>Client Management</Tab>
          <Tab>Clients Payment</Tab>
          <Tab>Notes / Tasks</Tab>
          <Tab>Payment Plan</Tab>
          <Tab>Final Transaction Report</Tab>
        </TabList>
        <TabPanels>
          <TabPanel><ClientManagement /></TabPanel>
          <TabPanel><ClientsPayment /></TabPanel>
          <TabPanel><NotesTasks /></TabPanel>
          <TabPanel><PaymentPlanSection /></TabPanel>
          <TabPanel><FinalTransactionReport /></TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
} 