import amqp from "amqplib";

import { env } from "../config/env.js";

// Define the exchange, routing key, and queue used for RAG progress events.
const RABBITMQ_URL = env.RABBITMQ_URL;

const EXCHANGE = "rag";
const ROUTING_KEY = "progress";
const QUEUE = "rag-progress";

// Defines the message structure published by the RAG worker during document processing.
export type RagProgressEvent = {
    type: "rag_progress";
    file_id: number;
    file_name: string;
    user_id: number;
    stage: string;
    status: "started" | "completed" | "failed";
    message: string;
};

// Subscribe to RAG progress events and forward validated messages to the application.
export async function startRagProgressConsumer(
    onProgress: (event: RagProgressEvent) => void,
) {
    const connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertExchange(EXCHANGE, "direct", {
        durable: true,
    });

    await channel.assertQueue(QUEUE, {
        durable: true,
    });

    await channel.bindQueue(
        QUEUE,
        EXCHANGE,
        ROUTING_KEY,
    );

    // Limit unacknowledged messages to control concurrent message delivery.
    await channel.prefetch(20);

    const { consumerTag } = await channel.consume(QUEUE, (message) => {
        if (!message) return;

        try {
            const event = JSON.parse(
                message.content.toString(),
            ) as Partial<RagProgressEvent>;

            console.log("[RAG PROGRESS RECEIVED]", event);

            // Validate incoming event fields before forwarding them to the application.
            const valid =
                event.type === "rag_progress" &&
                Number.isSafeInteger(event.file_id) &&
                Number.isSafeInteger(event.user_id) &&
                typeof event.file_name === "string" &&
                event.file_name.trim().length > 0 &&
                typeof event.stage === "string" &&
                ["started", "completed", "failed"].includes(
                    event.status ?? "",
                ) &&
                typeof event.message === "string";

            if (!valid) {
                console.error("Invalid RAG progress event");
                channel.ack(message);
                return;
            }

            onProgress(event as RagProgressEvent);
            channel.ack(message);
        } catch (error) {
            console.error(
                "Failed to process RAG progress event:",
                error,
            );

            // Avoid endlessly redelivering malformed events.
            channel.ack(message);
        }
    });

    console.log("RAG progress consumer listening");

    return { connection, channel, consumerTag };
}