import { createContext, useEffect, useState, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import type { RagProgressMessage } from "../types/WebSocketMessage";

axios.interceptors.request.use((config) => {
    const guestToken = sessionStorage.getItem("studyquest_guest_token");

    if (guestToken) {
        config.headers.set("x-guest-token", guestToken);
    }

    return config;
});

interface UserData {
    name: string;
    email: string;
    isAccountVerified: boolean;
}

interface AppContextType {
    backendUrl: string;
    isLoggedIn: boolean;
    setIsLoggedIn: React.Dispatch<React.SetStateAction<boolean>>;
    userData: UserData | null;
    setUserData: React.Dispatch<React.SetStateAction<UserData | null>>;
    getUserData: () => Promise<void>;
    isGuest: boolean;
    startGuestSession: () => Promise<boolean>;
    clearGuestState: () => void;
    endGuestSession: () => Promise<boolean>;
    trackFileUpload: (fileId: number, fileName: string) => void;
    handleRagProgress: (event: RagProgressMessage["data"]) => void;
}

export const AppContext = createContext<AppContextType | null>(null);

export const AppContextProvider = ({
    children,
}: {
    children: React.ReactNode;
}) => {
   
    const backendUrl = import.meta.env.VITE_BACKEND_URL;

    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userData, setUserData] = useState<UserData | null>(null);

    const getAuthState = async () => {
        try {
            const { data } = await axios.get(
                backendUrl + "/api/auth/is-auth",
                { withCredentials: true }
            );

            if (data.success) {
                setIsLoggedIn(true);
                await getUserData();
            }
        } catch (error) {
            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                // No authenticated session; remain logged out.
                setIsLoggedIn(false);
                setUserData(null);
                return;
            }

            if (error instanceof Error) {
                toast.error(error.message);
            }
        }

    };

    const getUserData = async () => {
        try {
            const { data } = await axios.get(
                backendUrl + "/api/user/data",
                { withCredentials: true }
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
    };

    useEffect(() => {
        if (!sessionStorage.getItem("studyquest_guest_token")) {
            void getAuthState();
        }
    }, []);

    const [isGuest, setIsGuest] = useState(
        () => Boolean(sessionStorage.getItem("studyquest_guest_token")),
    );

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

    const clearGuestState = () => {
        sessionStorage.removeItem("studyquest_guest_token");
        setIsGuest(false);
    };

    const endGuestSession = async (): Promise<boolean> => {
        try {
            const { data } = await axios.delete(
            `${backendUrl}/api/auth/guest-session`,
            { withCredentials: true },
            )

            if (data.success) {
            clearGuestState()
            return true
            }

            toast.error(data.message ?? "Unable to end Guest Mode")
            return false
        } catch {
            toast.error("Unable to end Guest Mode")
            return false
        }
    }

    const fileNamesRef = useRef(new Map<number, string>());
    const pendingProgressRef = useRef(
        new Map<number, RagProgressMessage["data"]>(),
    );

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