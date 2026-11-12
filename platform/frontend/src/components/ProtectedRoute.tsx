
import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AppContext } from "../context/AppContextDefinition";

const ProtectedRoute = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    const context = useContext(AppContext);

    if (!context) {
        throw new Error("ProtectedRoute must be used within AppContextProvider");
    }

    const { isAuthLoading, isLoggedIn, isGuest } = context;

    if (isAuthLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
                Loading...
            </div>
        );
    }

    if (!isLoggedIn && !isGuest) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;
