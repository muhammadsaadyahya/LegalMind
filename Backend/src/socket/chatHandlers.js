import {
  getChat,
  createChat,
  sendMessage,
  markSeen,
} from "../service/chatService.js";
import mongoose from "mongoose";
import { getAccessibleCase } from "../utils/caseAccess.js";

export default function chatHandlers(io, socket) {
  // socket.user is set by the JWT middleware in app.js
  socket.on("joinChat", async ({ caseId } = {}) => {
    if (!caseId) {
      console.log("joinChat event received with empty caseId");
      return;
    }

    try {
      const caseItem = await getAccessibleCase(socket.user, caseId);
      if (!caseItem) {
        socket.emit("errorMessage", "Case not found");
        return;
      }

      socket.join(String(caseId));
      console.log(`User ${socket.user.id} joined chat room: ${caseId}`);

      const chat = await getChat(caseId);
      socket.emit("chatHistory", chat ? chat.messages : []);
    } catch (error) {
      socket.emit("errorMessage", error.message);
    }
  });

  socket.on("createChat", async ({ caseId } = {}) => {
    if (!caseId) {
      console.log("createChat event received with empty caseId");
      return;
    }

    try {
      const caseItem = await getAccessibleCase(socket.user, caseId);
      if (!caseItem) {
        socket.emit("errorMessage", "Case not found");
        return;
      }
      caseId = new mongoose.Types.ObjectId(caseId);

      console.log(`Creating chat for caseId: ${caseId}`);
      const chat = await createChat(caseId);
      console.log("Chat created:", chat);
      socket.emit("chatCreated", chat);
    } catch (error) {
      console.error("Error in createChat handler:", error);
      socket.emit("errorMessage", error.message);
    }
  });

  socket.on("sendMessage", async ({ caseId, message } = {}) => {
    // Never trust a userId from the payload; use the authenticated user
    const userId = socket.user.id;
    console.log(
      `[sendMessage] Received - caseId: ${caseId}, userId: ${userId}, message: "${message}"`
    );

    if (!caseId || !message) {
      console.warn("[sendMessage] Missing caseId or message");
      return;
    }

    try {
      const caseItem = await getAccessibleCase(socket.user, caseId);
      if (!caseItem) {
        socket.emit("errorMessage", "Case not found");
        return;
      }

      // FIX: Map 'message' to 'messageText'
      const newMessage = await sendMessage({
        caseId,
        userId,
        messageText: message,
      });

      console.log("[sendMessage] Message sent successfully:", newMessage);
      io.to(String(caseId)).emit("newMessage", newMessage);
    } catch (error) {
      console.error("[sendMessage] Error sending message:", error);
      socket.emit("errorMessage", error.message);
    }
  });

  socket.on("markSeen", async ({ caseId } = {}) => {
    if (!caseId) return;

    try {
      const caseItem = await getAccessibleCase(socket.user, caseId);
      if (!caseItem) {
        socket.emit("errorMessage", "Case not found");
        return;
      }

      await markSeen(caseId);

      io.to(String(caseId)).emit("messagesSeen");
    } catch (error) {
      socket.emit("errorMessage", error.message);
    }
  });

  // Typing events only go to rooms this socket has joined (joinChat checks access)
  socket.on("typing", ({ caseId } = {}) => {
    if (!caseId || !socket.rooms.has(String(caseId))) return;

    socket.to(String(caseId)).emit("typing", { userId: socket.user.id });
  });

  socket.on("stopTyping", ({ caseId } = {}) => {
    if (!caseId || !socket.rooms.has(String(caseId))) return;

    socket.to(String(caseId)).emit("stopTyping", { userId: socket.user.id });
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
  });
}
