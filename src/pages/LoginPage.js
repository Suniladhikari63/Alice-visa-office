import React, { useState, useEffect } from "react";
import { Box, Button, Heading, Input, VStack, Text } from "@chakra-ui/react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { currentUser, role } = useAuth();

  useEffect(() => {
    if (currentUser && role) {
      if (role === "admin") navigate("/admin");
      else navigate("/dashboard");
    }
  }, [currentUser, role, navigate]);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      // Fetch user role from Firestore
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const role = docSnap.data().role;
        if (role === "admin") {
          navigate("/admin");
        } else if (role === "frontdesk") {
          navigate("/dashboard");
        } else if (role === "manager") {
          navigate("/manager");
        } else {
          navigate("/dashboard");
        }
      } else {
        // fallback if no role found
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <Box maxW="md" mx="auto" mt="20" p="6" borderWidth="1px" borderRadius="md" boxShadow="md">
      <Heading mb="6" textAlign="center" color="brand.500">
        Login
      </Heading>
      <VStack spacing={4}>
        <Input
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <Text color="red.500">{error}</Text>}
        <Button colorScheme="orange" w="full" onClick={handleLogin} isLoading={loading} isDisabled={loading}>
          Sign In
        </Button>
      </VStack>
    </Box>
  );
}
