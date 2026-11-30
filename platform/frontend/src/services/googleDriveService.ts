
import axios from "axios";
// Represents the possible outcomes when connecting Google Drive.
export type GoogleDriveConnectionResponse =
    | {
        status: "authorization_required";
        authorization_url: string;
    }
    | {
        status: "already_connected";
    };
// Initiate Google Drive OAuth and return the authorization status or URL.
export async function connectGoogleDrive(
    backendUrl: string,
): Promise<GoogleDriveConnectionResponse> {
    const { data } = await axios.post<GoogleDriveConnectionResponse>(
        `${backendUrl}/api/oauth/google-drive/start`,
        {},
        { withCredentials: true },
    );

    return data;
}
// Disconnect the user's Google Drive account from QuestAI.
export async function disconnectGoogleDrive(
    backendUrl: string,
): Promise<void> {
    await axios.delete(
        `${backendUrl}/api/oauth/google-drive`,
        { withCredentials: true },
    );
}


// Check whether the user's Google Drive account is connected.
export async function getGoogleDriveStatus(
    backendUrl: string,
): Promise<{ connected: boolean }> {
    const { data } = await axios.get<{ connected: boolean }>(
        `${backendUrl}/api/oauth/google-drive/status`,
        { withCredentials: true },
    );

    return data;
}
