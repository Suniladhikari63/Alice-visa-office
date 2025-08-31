import React, { useEffect, useState } from 'react';
import { Box, Heading, SimpleGrid, Stat, StatLabel, StatNumber, Flex } from '@chakra-ui/react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#FF8042', '#0088FE', '#00C49F', '#FFBB28', '#FF6666', '#A28EFF'];

export default function DashboardHome() {
  const [clients, setClients] = useState([]);
  useEffect(() => {
    async function fetchClients() {
      const snapshot = await getDocs(collection(db, 'clients'));
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }
    fetchClients();
  }, []);

  // Stats
  const totalClients = clients.length;
  const pendingDues = clients.filter(c => (Number(c.languageFee) || 0) - (Number(c.amountPaid) || 0) > 0).length;

  // Desired country distribution
  const countryCounts = clients.reduce((acc, c) => {
    acc[c.country] = (acc[c.country] || 0) + 1;
    return acc;
  }, {});
  const countryData = Object.entries(countryCounts).map(([country, count]) => ({ country, count }));

  // Visa type distribution
  const visaCounts = clients.reduce((acc, c) => {
    acc[c.visaType] = (acc[c.visaType] || 0) + 1;
    return acc;
  }, {});
  const visaData = Object.entries(visaCounts).map(([visaType, count]) => ({ visaType, count }));

  return (
    <Box p={4}>
      <Heading mb={6}>Dashboard</Heading>
      <SimpleGrid columns={[1, 2, 4]} spacing={6} mb={8} maxW="1000px">
        <Stat>
          <StatLabel>Total Clients</StatLabel>
          <StatNumber>{totalClients}</StatNumber>
        </Stat>
        <Stat>
          <StatLabel>Pending Dues</StatLabel>
          <StatNumber>{pendingDues}</StatNumber>
        </Stat>
      </SimpleGrid>
      <Flex wrap="wrap" gap={8}>
        <Box w={["100%", "48%", "32%"]} h="320px" bg="white" borderRadius="md" boxShadow="sm" p={4}>
          <Heading size="sm" mb={2}>Clients by Desired Country</Heading>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={countryData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="country" />
              <YAxis allowDecimals={false} />
              <RechartsTooltip />
              <Bar dataKey="count" fill="#3182CE" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <Box w={["100%", "48%", "32%"]} h="320px" bg="white" borderRadius="md" boxShadow="sm" p={4}>
          <Heading size="sm" mb={2}>Clients by Visa Type</Heading>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={visaData} dataKey="count" nameKey="visaType" cx="50%" cy="50%" outerRadius={80} label>
                {visaData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <RechartsTooltip />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      </Flex>
    </Box>
  );
} 