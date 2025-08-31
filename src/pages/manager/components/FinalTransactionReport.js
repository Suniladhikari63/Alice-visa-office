import React from 'react';
import { Box, Heading, Table, Thead, Tbody, Tr, Th, Td } from '@chakra-ui/react';

export default function FinalTransactionReport() {
  // Placeholder transaction data
  const transactions = [
    { id: '1', date: '2024-06-01', type: 'Client Payment', description: 'Payment from John Doe', credit: 10000, debit: '' },
    { id: '2', date: '2024-06-02', type: 'Plan Payment', description: 'First Plan for Jane Smith', credit: 200000, debit: '' },
    { id: '3', date: '2024-06-03', type: 'Office Expense', description: 'Office Rent', credit: '', debit: 5000 },
  ];

  return (
    <Box mb={8} p={4} bg="white" borderRadius="md" boxShadow="sm">
      <Heading size="md" mb={4}>Final Transaction Report</Heading>
      <Table size="sm" variant="striped">
        <Thead>
          <Tr>
            <Th>Date</Th>
            <Th>Type</Th>
            <Th>Description</Th>
            <Th>Credit</Th>
            <Th>Debit</Th>
          </Tr>
        </Thead>
        <Tbody>
          {transactions.map(tx => (
            <Tr key={tx.id}>
              <Td>{tx.date}</Td>
              <Td>{tx.type}</Td>
              <Td>{tx.description}</Td>
              <Td>{tx.credit ? `₹${tx.credit}` : ''}</Td>
              <Td>{tx.debit ? `₹${tx.debit}` : ''}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
} 