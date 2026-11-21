import createRabbitMQChannel from "./rabbitmq.js";

/**
 * Publish a document-processing job to the RAG pipeline.
 */
export async function publishRagJob(fileId: number, filePath: string, fileName: string, userId: number,) {
    const { connection, channel } = await createRabbitMQChannel();

    // Define the exchange, processing queue, and routing key for RAG jobs.
    const exchange = 'rag';
    const queue = 'rag-pipeline';
    const routingKey = 'embeddings';

    try {
        await channel.assertExchange(exchange, "direct", {
            durable: true,
        });

        await channel.assertQueue(queue, {
            durable: true,
            arguments: {
                "x-dead-letter-exchange": exchange,
                "x-dead-letter-routing-key": "retry",
            },
        });

        await channel.bindQueue(queue, exchange, routingKey);

        const message = {
            file_id: fileId,
            file_path: filePath,
            file_name: fileName,
            user_id: userId,
        };

        channel.publish(
            exchange,
            routingKey,
            Buffer.from(JSON.stringify(message))
        );

        // Wait for RabbitMQ to acknowledge the published message before returning.
        await channel.waitForConfirms();

        console.log("RAG job published successfully");

    } catch (error) {
        console.error("Failed to publish RAG job:", error);
        throw error;

    } finally {
        await channel.close();
        await connection.close();
    }
}