import createRabbitMQChannel from "./rabbitmq.js";

export async function publishRagJob(fileId: number, filePath: string, userId: number,) {
    const { connection, channel } = await createRabbitMQChannel();

    // create exchange, queue and routing key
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
            user_id: userId,
        };

        channel.publish(
            exchange,
            routingKey,
            Buffer.from(JSON.stringify(message))
        );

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