// socket-test.js
const { io } = require("socket.io-client");

const BASE_URL = "http://localhost:3000";
const TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczovL2QudHJhZGVyYmIuY29tL2FwaS9hdXRoL2xvZ2luL3VzZXIiLCJpYXQiOjE3NjEyMDUzODgsImV4cCI6MTc2MTgxMDE4OCwibmJmIjoxNzYxMjA1Mzg4LCJqdGkiOiJ1Z3JMRk01OENZQ0Z5UWJtIiwic3ViIjoiNzAiLCJwcnYiOiIyM2JkNWM4OTQ5ZjYwMGFkYjM5ZTcwMWM0MDA4NzJkYjdhNTk3NmY3IiwidmVyc2lvbiI6M30.EQ0Fb7FAdxkwt-wfp9iLkV65WkAha5fLt0y32hgrEko";

const socket = io(BASE_URL, {
  auth: { token: TOKEN },
});

console.log("⏳ Tentative de connexion au serveur Socket.IO...");

socket.on("connect", () => {
  console.log("✅ Connecté au serveur Socket.IO :", socket.id);

  const chatId = "chat-uuid-abc123";
  socket.emit("join_chat", chatId);
  console.log(`📨 Rejoint le chat : ${chatId}`);

  // Envoi de message test
  socket.emit("send_message", {
    chatId,
    content: "Message de test depuis socket-test.js"
  });
});

socket.on("new_message", (data) => {
  console.log("💬 Nouveau message reçu :", data);
});

socket.on("user_typing", (data) => {
  console.log("✏️ Utilisateur en train d'écrire :", data);
});

socket.on("disconnect", () => {
  console.log("❌ Déconnecté du serveur Socket.IO");
});

socket.on("connect_error", (err) => {
  console.error("🚨 Erreur de connexion :", err.message);
});
