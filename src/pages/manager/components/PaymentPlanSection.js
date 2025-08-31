import React from 'react';
import { Box, Heading, Table, Thead, Tbody, Tr, Th, Td, Text } from '@chakra-ui/react';

export default function PaymentPlanSection() {
  // Placeholder payment plan data
  const plan = {
    client: 'John Doe',
    visaCategory: "GIJINKOKU (Bachelor's pass visa)",
    steps: [
      { label: 'First Plan', state: 'Contract Letter Issued', status: 'Applying', amount: 200000, paymentStatus: 'Paid' },
      { label: 'Second Plan', state: 'Visa Applied', status: 'Applying', amount: 300000, paymentStatus: 'Pending' },
      { label: 'Final Plan', state: 'COE Received', status: 'Completed', amount: 700000, paymentStatus: 'Pending' },
    ]
  };

  return (
    <Box mb={8} p={4} bg="white" borderRadius="md" boxShadow="sm">
      <Heading size="md" mb={4}>Payment Plan for {plan.client} ({plan.visaCategory})</Heading>
      <Table size="sm" variant="striped">
        <Thead>
          <Tr>
            <Th>Step</Th>
            <Th>State</Th>
            <Th>Status</Th>
            <Th>Required Amount</Th>
            <Th>Payment Status</Th>
          </Tr>
        </Thead>
        <Tbody>
          {plan.steps.map((s, i) => (
            <Tr key={i}>
              <Td>{s.label}</Td>
              <Td>{s.state}</Td>
              <Td>{s.status}</Td>
              <Td>₹{s.amount}</Td>
              <Td><Text color={s.paymentStatus === 'Paid' ? 'green.500' : s.paymentStatus === 'Partially Paid' ? 'orange.500' : 'red.500'}>{s.paymentStatus}</Text></Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
} 