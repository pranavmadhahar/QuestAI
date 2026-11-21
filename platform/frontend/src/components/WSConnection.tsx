import { useEffect, useRef } from "react";

/** Demonstrates a basic WebSocket connection between React and Express. */
function WSConnection() {
  const socketRef = useRef<WebSocket | null>(null);

  // Establish the connection, register event handlers, and close it on cleanup.
  useEffect(() => {
    const socket = new WebSocket("ws://localhost:4000");
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("Connected to Express WebSocket server");
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log("Message from backend:", data);
    };

    socket.onclose = () => {
      console.log("WebSocket connection closed");
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, []);

  const sendMessage = () => {
    const socket = socketRef.current;

    if (socket?.readyState === WebSocket.OPEN) {
      const message = { message: "Hello from React!" };
      socket.send(JSON.stringify(message));
      console.log("Message sent to backend:", message);
    }
  };

  return (
    <button onClick={sendMessage}>
      Send test message
    </button>
  );
}

export default WSConnection;