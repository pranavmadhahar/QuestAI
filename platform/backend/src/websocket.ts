import { WebSocket } from "ws";

const userConnections = new Map<number, Set<WebSocket>>();

export function addUserConnection(
    userId: number,
    ws: WebSocket,
) {
    let connections = userConnections.get(userId);

    if (!connections) {
        connections = new Set();
        userConnections.set(userId, connections);
    }

    connections.add(ws);
}

export function removeUserConnection(
    userId: number,
    ws: WebSocket,
) {
    const connections = userConnections.get(userId);

    if (!connections) return;

    connections.delete(ws);

    if (connections.size === 0) {
        userConnections.delete(userId);
    }
}

export function sendToUser(
    userId: number,
    event: unknown,
) {
    const connections = userConnections.get(userId);

    if (!connections) return;

    const payload = JSON.stringify(event);

    for (const client of connections) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
        }
    }
}