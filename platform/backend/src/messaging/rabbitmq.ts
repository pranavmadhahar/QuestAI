import amqp from "amqplib";
import { env } from "../config/env.js";


/**
 * Establish a RabbitMQ connection and create a publisher-confirm channel.
 */
export default async function createRabbitMQChannel() {
    try {
        const connection = await amqp.connect(env.RABBITMQ_URL);
        const channel = await connection.createConfirmChannel();

        return { connection, channel };
    } catch (error) {
        console.error("Failed to connect to RabbitMQ:", error);
        throw error;
    }
}