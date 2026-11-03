
import axios from "axios";

export type GoogleDriveConnectionResponse =
    | {
        status: "authorization_required";
        authorization_url: string;
    }
    | {
        status: "already_connected";
    };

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

export async function disconnectGoogleDrive(
    backendUrl: string,
): Promise<void> {
    await axios.delete(
        `${backendUrl}/api/oauth/google-drive`,
        { withCredentials: true },
    );
}
