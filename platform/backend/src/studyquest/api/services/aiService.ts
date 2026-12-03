/**
 * Handles HTTP communication between the Express backend and the AI service,
 * including chat requests, test submissions, and streamed responses.
 */

import type { Request, Response } from "express";
import axios from 'axios';
import { env } from "../../../config/env.js";

// Forward a chat request to the AI service and return its response.
export async function requestAiService(
    query: string,
    conversationId: string,
    userId: number | null,
) {
    const response = await axios.post(
        `${env.AI_SERVICE_URL}/ai-service/chat/${conversationId}`,
        {
            query,
            user_id: userId,
        }
    );

    return response.data;
}

export async function callAiService(
    req: Request,
    res: Response
) {
    try {
        const { query } = req.body;
        const { conversation_id } = req.params;

        if (
            typeof query !== "string" || !query.trim()
        ) {
            return res.status(400).json({
                message: "A valid query is required",
            });
        }

        if (
            typeof conversation_id !== "string" || !conversation_id.trim()
        ) {
            return res.status(400).json({
                message: "Valid conversation_id is required",
            });
        }

        const data = await requestAiService(
            query,
            conversation_id,
            req.user?.id ?? null,
        );

        return res.json(data);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to get AI response",
        });
    }
}

// Submit a test answer to the AI service using trusted internal-service credentials.
export async function requestTestService(
    answer: string,
    sessionId: string,
    conversationId: string,
    userId: number,
) {
    const response = await axios.post(
        `${env.AI_SERVICE_URL}/ai-service/test/${sessionId}/answer`,
        { answer },
        {
            params: { conversation_id: conversationId },
            headers: {
                "x-internal-service-token": env.INTERNAL_SERVICE_TOKEN,
                "x-user-id": String(userId),
            },
        }
    );

    return response.data;
}


export async function callTestService(
    req: Request,
    res: Response
) {
    try {
        const { answer } = req.body;
        const { session_id } = req.params;
        const { conversation_id } = req.query;
        const userId = req.user?.id;

        if (typeof userId !== "number") {
            return res.status(401).json({
                message: "Authentication required",
            });
        }

        if (
            typeof answer !== "string" || !answer.trim()
        ) {
            return res.status(400).json({
                message: "A valid answer is required",
            });
        }


        if (
            typeof session_id !== "string" || !session_id.trim()
        ) {
            return res.status(400).json({
                message: "Valid session_id is required",
            });
        }

        if (
            typeof conversation_id !== "string" ||
            !conversation_id.trim()
        ) {
            return res.status(400).json({
                message: "Valid conversation_id is required",
            });
        }



        const data = await requestTestService(answer, session_id, conversation_id, userId)

        return res.json(data);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to submit test answer",
        });
    }
}


// Stream AI responses from FastAPI and process incoming Server-Sent Events.
export async function requestAiServiceStream(
    query: string,
    conversationId: string,
    userId: number | null,
    onDelta: (text: string) => void,
): Promise<unknown> {
    const response = await axios.post(
        `${env.AI_SERVICE_URL}/ai-service/chat/${conversationId}/stream`,
        {
            query,
            user_id: userId,
        },
        {
            responseType: "stream",
            headers: {
                Accept: "text/event-stream",
            },
        },
    );

    let buffer = "";
    let completePayload: unknown;
    let receivedComplete = false;

    // Parse an SSE event block and handle delta, completion, and error events.
    const processEvent = (block: string) => {
        let eventName = "message";
        const dataLines: string[] = [];

        for (const line of block.split("\n")) {
            if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trimStart());
            }
        }

        if (dataLines.length === 0) return;

        const rawData = dataLines.join("\n");
        const payload: unknown = JSON.parse(rawData);

        if (
            typeof payload === "object" &&
            payload !== null &&
            !Array.isArray(payload)
        ) {
            const data = payload as Record<string, unknown>;

            if (eventName === "delta") {
                if (typeof data.text === "string") {
                    onDelta(data.text);
                }
            } else if (eventName === "complete") {
                completePayload = payload;
                receivedComplete = true;
            } else if (eventName === "error") {
                throw new Error(`AI streaming failed: ${JSON.stringify(data)}`);
            }
        } else if (eventName === "error") {
            throw new Error(`AI streaming failed: ${JSON.stringify(payload)}`);
        }
    };

    for await (const chunk of response.data as AsyncIterable<Buffer | string>) {
        buffer +=
            typeof chunk === "string"
                ? chunk
                : chunk.toString("utf8");

        buffer = buffer.replace(/\r\n/g, "\n");

        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
            processEvent(block);
        }
    }

    if (buffer.trim()) {
        processEvent(buffer);
    }

    if (!receivedComplete) {
        throw new Error("AI stream ended without a complete event");
    }

    return completePayload;
}

// recognize and map the error
export function isContentPolicyViolation(error: unknown): boolean {
    return (
        axios.isAxiosError(error) &&
        error.response?.status === 400 &&
        error.response.headers?.["x-error-code"] ===
            "CONTENT_POLICY_VIOLATION"
    );
}