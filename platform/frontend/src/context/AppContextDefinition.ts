
import { createContext } from "react";
import type { RagProgressMessage } from "../types/WebSocketMessage";

// Defines the profile information exposed by the application context.
export interface UserData {
    name: string;
    email: string;
    isAccountVerified: boolean;
    hasPassword: boolean;
}

// Defines the shared state and operations available through AppContext.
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
    isAuthLoading: boolean;
}

export const AppContext = createContext<AppContextType | null>(null);
