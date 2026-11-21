import { useCallback, useEffect, useState, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import type { RagProgressMessage } from "../types/WebSocketMessage";
import { AppContext } from "./AppContextDefinition";
import type { UserData } from "./AppContextDefinition";


// Attach the guest-session token to outgoing API requests when available.
axios.interceptors.request.use((config) => {
    const guestToken = sessionStorage.getItem("studyquest_guest_token");

    if (guestToken) {
        config.headers.set("x-guest-token", guestToken);
    }

    return config;
});

/** Provides shared authentication, user, and file-processing state to the application. */
export const AppContextProvider = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL;

    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userData, setUserData] = useState<UserData | null>(null);

    const [isGuest, setIsGuest] = useState(false);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    const clearGuestState = useCallback(() => {
        sessionStorage.removeItem("studyquest_guest_token");
        setIsGuest(false);
    }, []);

    // Retrieve the authenticated user's profile information.
    const getUserData = useCallback(async () => {
        try {
            const { data } = await axios.get(
                `${backendUrl}/api/user/data`,
                { withCredentials: true },
            );

            if (data.success) {
                setUserData(data.userData);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            }
        }
    }, [backendUrl]);

    // Validate the user's authentication state and load their profile.
    const getAuthState = useCallback(async () => {
        try {
            const { data } = await axios.get(
                `${backendUrl}/api/auth/is-auth`,
                { withCredentials: true },
            );

            if (data.success) {
                setIsLoggedIn(true);
                setIsGuest(false);
                await getUserData();
            } else {
                setIsLoggedIn(false);
                setUserData(null);
            }
        } catch (error) {
            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                setIsLoggedIn(false);
                setUserData(null);
                return;
            }

            if (error instanceof Error) {
                toast.error(error.message);
            }
        }
    }, [backendUrl, getUserData]);

    // Restore an existing guest session or check regular user authentication on startup.
    const initializeAuth = useCallback(async () => {
        try {
            const guestToken = sessionStorage.getItem(
                "studyquest_guest_token",
            );

            if (guestToken) {
                try {
                    const { data } = await axios.get(
                        `${backendUrl}/api/auth/guest-session`,
                        { withCredentials: true },
                    );

                    if (data.success) {
                        setIsGuest(true);
                        setIsLoggedIn(false);
                        setUserData(null);
                        return;
                    }

                    clearGuestState();
                } catch (error) {
                    if (
                        axios.isAxiosError(error) &&
                        error.response?.status === 401
                    ) {
                        // The guest token is invalid or expired.
                        clearGuestState();
                    } else {
                        // Preserve the token if validation failed because
                        // the server is unavailable or another error occurred.
                        if (error instanceof Error) {
                            toast.error(error.message);
                        }
                        return;
                    }
                }
            }

            // No valid guest session: check regular authentication.
            await getAuthState();
        } finally {
            setIsAuthLoading(false);
        }
    }, [backendUrl, clearGuestState, getAuthState]);

    useEffect(() => {
        void initializeAuth();
    }, [initializeAuth]);

    // Create a guest session and persist its token for subsequent API requests.
    const startGuestSession = async (): Promise<boolean> => {
        try {
            const { data } = await axios.post(
                `${backendUrl}/api/auth/guest-session`,
                {},
                { withCredentials: true },
            );

            if (data.success && data.guestToken) {
                sessionStorage.setItem(
                    "studyquest_guest_token",
                    data.guestToken,
                );

                setIsGuest(true);
                setIsLoggedIn(false);
                setUserData(null);

                return true;
            }

            toast.error(data.message ?? "Unable to start Guest Mode");
            return false;
        } catch {
            toast.error("Unable to start Guest Mode");
            return false;
        }
    };

    // End the current guest session and clear its local state.
    const endGuestSession = async (): Promise<boolean> => {
        try {
            const { data } = await axios.delete(
                `${backendUrl}/api/auth/guest-session`,
                { withCredentials: true },
            );

            if (data.success) {
                clearGuestState();
                return true;
            }

            toast.error(data.message ?? "Unable to end Guest Mode");
            return false;
        } catch (error) {
            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                // The guest session is already invalid or expired.
                clearGuestState();
                return true;
            }

            toast.error("Unable to end Guest Mode");
            return false;
        }
    };

    // Keep uploaded file names available for matching incoming RAG progress events.
    const fileNamesRef = useRef(new Map<number, string>());

    // Temporarily retain progress events received before their upload is registered.
    const pendingProgressRef = useRef(
        new Map<number, RagProgressMessage["data"]>(),
    );

    // Update the corresponding upload toast as the RAG pipeline progresses.
    const handleRagProgress = (
        event: RagProgressMessage["data"],
    ) => {
        const fileName = fileNamesRef.current.get(event.file_id);

        // Progress may arrive before the upload response reaches React.
        if (!fileName) {
            pendingProgressRef.current.set(event.file_id, event);
            return;
        }

        const toastId = `rag-file-${event.file_id}`;
        const isFailure = event.status === "failed";
        const isSuccess =
            event.stage === "pipeline" &&
            event.status === "completed";

        toast.update(toastId, {
            render: `${fileName}: ${event.message}`,
            type: isFailure
                ? "error"
                : isSuccess
                  ? "success"
                  : "info",
            isLoading: !isFailure && !isSuccess,
            autoClose: isFailure || isSuccess ? 5000 : false,
        });
    };
    // Register an uploaded file, create its progress toast, and process any pending event.
    const trackFileUpload = (
        fileId: number,
        fileName: string,
    ) => {
        fileNamesRef.current.set(fileId, fileName);

        const toastId = `rag-file-${fileId}`;

        toast.loading(`${fileName}: Upload accepted. Processing...`, {
            toastId,
            autoClose: false,
        });

        const pendingEvent = pendingProgressRef.current.get(fileId);

        if (pendingEvent) {
            pendingProgressRef.current.delete(fileId);
            handleRagProgress(pendingEvent);
        }
    };

    const value = {
        backendUrl,
        isAuthLoading,
        isLoggedIn,
        setIsLoggedIn,
        userData,
        setUserData,
        getUserData,
        isGuest,
        startGuestSession,
        clearGuestState,
        endGuestSession,
        trackFileUpload,
        handleRagProgress,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};