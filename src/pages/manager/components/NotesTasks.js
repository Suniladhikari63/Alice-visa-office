import React, { useEffect, useState } from 'react';
import { Box, Heading, VStack, Textarea, Button, List, ListItem, Text, Spinner, useToast, HStack, Select } from '@chakra-ui/react';
import { collection, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { useAuth } from '../../../context/AuthContext';

export default function NotesTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newTask, setNewTask] = useState('');
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState('');
  const toast = useToast();
  const { currentUser } = useAuth();

  // Fetch tasks
  useEffect(() => {
    async function fetchTasks() {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, 'tasks'));
        setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setError(null);
      } catch (err) {
        setError('Failed to fetch tasks');
      }
      setLoading(false);
    }
    fetchTasks();
    // Fetch clients for dropdown
    async function fetchClients() {
      const snap = await getDocs(collection(db, 'clients'));
      setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }
    fetchClients();
  }, []);

  // Add new task
  const handleAddTask = async () => {
    if (!newTask.trim() || !selectedClient) return;
    try {
      const client = clients.find(c => c.id === selectedClient);
      await addDoc(collection(db, 'tasks'), {
        content: newTask,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        clientEmail: client?.email || '',
        clientId: client?.id || '',
        clientName: client?.name || '',
        sender: currentUser?.email || 'Manager',
      });
      setNewTask('');
      setSelectedClient('');
      const snap = await getDocs(collection(db, 'tasks'));
      setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      toast({ title: 'Task sent to front desk', status: 'success' });
    } catch {
      toast({ title: 'Error adding task', status: 'error' });
    }
  };

  // Mark as completed
  const handleComplete = async (task) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), { status: 'Completed' });
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: 'Completed' } : t));
      toast({ title: 'Task marked as completed', status: 'success' });
    } catch {
      toast({ title: 'Error updating task', status: 'error' });
    }
  };

  return (
    <Box mb={8} p={4} bg="white" borderRadius="md" boxShadow="sm">
      <Heading size="md" mb={4}>Notes / Tasks for Front Desk</Heading>
      <VStack align="start" spacing={2} mb={4}>
        <Select placeholder="Select Client" value={selectedClient} onChange={e => setSelectedClient(e.target.value)}>
          {clients.map(client => (
            <option key={client.id} value={client.id}>{client.name} ({client.email})</option>
          ))}
        </Select>
        <Textarea placeholder="Enter a new task for front desk..." value={newTask} onChange={e => setNewTask(e.target.value)} />
        <Button colorScheme="orange" onClick={handleAddTask}>Send Task</Button>
      </VStack>
      <Heading size="sm" mb={2}>Existing Tasks</Heading>
      {loading ? <Spinner /> : error ? <Box color="red.500">{error}</Box> : (
        <List spacing={2}>
          {tasks.map(task => (
            <ListItem key={task.id}>
              <HStack>
                <Text as={task.status === 'Completed' ? 's' : undefined}>{task.content}</Text>
                <Text fontSize="xs" color={task.status === 'Completed' ? 'green.500' : 'orange.500'}>{task.status}</Text>
                {task.status !== 'Completed' && (
                  <Button size="xs" colorScheme="green" onClick={() => handleComplete(task)}>Mark Completed</Button>
                )}
              </HStack>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
} 