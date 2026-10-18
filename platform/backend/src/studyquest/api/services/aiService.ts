import type { Request, Response } from "express";
import axios from 'axios';


export async function requestAiService(
    query: string,
    conversationId: string
) 
{
    try {
        const response = await axios.post(
            `http://127.0.0.1:8000/ai-service/chat/${conversationId}`,
            { query }
        );

    return response.data;
        
    } catch (error: unknown) {
        throw error;
    }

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
            conversation_id
        );

        return res.json(data);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to get AI response",
        });
    }
}


export async function requestTestService(
    answer: string,
    sessionId: string
){
    try {
        const response = await axios.post(
            `http://127.0.0.1:8000/ai-service/test/${sessionId}/answer`,
            { answer }
        );

        return response.data
        
    } catch (error: unknown) {
        throw error;
    }

}


export async function callTestService(
    req: Request,
    res: Response
) {
    try {
        const { answer } = req.body;
        const { session_id } = req.params;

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

        const data = await requestTestService(answer, session_id)

        return res.json(data);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to submit test answer",
        });
    }
}