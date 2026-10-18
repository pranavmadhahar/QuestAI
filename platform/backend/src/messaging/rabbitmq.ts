import amqp from "amqplib";

const RABBITMQ_URL =
    process.env.RABBITMQ_URL || "amqp://localhost:5672";

export default async function createRabbitMQChannel() {
    try {
        const connection = await amqp.connect(RABBITMQ_URL);
        const channel = await connection.createChannel();

        return { connection, channel };
    } catch (error) {
        console.error("Failed to connect to RabbitMQ:", error);
        throw error;
    }
}