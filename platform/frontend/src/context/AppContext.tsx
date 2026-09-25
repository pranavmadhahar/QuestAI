import { createContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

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
        getAuthState();
    }, []);

    const value = {
        backendUrl,
        isLoggedIn,
        setIsLoggedIn,
        userData,
        setUserData,
        getUserData,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};