import { useContext, useState } from "react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContextDefinition";
import { toast } from "react-toastify";
import axios from "axios";

const Login = () => {

    const navigate = useNavigate();

    const context = useContext(AppContext);

    if (!context) {
        throw new Error("Login must be used inside AppContextProvider");
    }

    const {
        backendUrl,
        setIsLoggedIn,
        getUserData,
        startGuestSession,
        endGuestSession,
        isGuest,
    } = context;

    // Controls whether the form is used for registration or login.
    const [state, setState] = useState<"Sign Up!" | "Login">("Sign Up!");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const endCurrentGuestSession = async (): Promise<boolean> => {
        const guestToken = sessionStorage.getItem("studyquest_guest_token");

        if (!guestToken) return true;

        return await endGuestSession();
    };

    const loginWithGoogle = async () => {
        const success = await endCurrentGuestSession();

        if (success) {
            window.location.href = backendUrl + "/api/oauth/google";
        }
    };

    const loginWithGitHub = async () => {
        const success = await endCurrentGuestSession();

        if (success) {
            window.location.href = backendUrl + "/api/oauth/github";
        }
    };

    const handleGuestMode = async () => {
        if (isGuest) {
            navigate("/chat", { replace: true });
            return;
        }

        const guestEnded = await endCurrentGuestSession();

        if (!guestEnded) return;

        const success = await startGuestSession();

        if (success) {
            navigate("/chat", { replace: true });
        }
    };

    const onSubmitHandler = async (
        e: React.SubmitEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        try {
            const guestEnded = await endCurrentGuestSession();

            if (!guestEnded) {
                toast.error("Unable to switch to your registered account. Please try again.");
                return;
            }

            if (state === "Sign Up!") {
                const { data } = await axios.post(
                    backendUrl + "/api/auth/register",
                    { name, email, password },
                    { withCredentials: true }
                );

                if (data.success) {
                    setIsLoggedIn(true);
                    getUserData();
                    navigate("/chat", { replace: true });
                } else {
                    toast.error(data.message);
                }
            } else {
                const { data } = await axios.post(
                    backendUrl + "/api/auth/login",
                    { email, password },
                    { withCredentials: true }
                );

                if (data.success) {
                    setIsLoggedIn(true);
                    getUserData();
                    navigate("/chat", { replace: true });
                } else {
                    toast.error(data.message);
                }
            }
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("Something went wrong");
            }
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen px-6 sm:px-0 bg-gradient-to-br from-slate-900 to-gray-300">
            <div className='text-white flex justify-center flex-col text-2xl'>
                <img
                    onClick={() => navigate("/")}
                    src={assets.logo}
                    alt=""
                    className="absolute left-5 sm:left-20 top-5 cursor-pointer"
                />  
                {/* w-28 sm:w-32  */}

                <span className='absolute left-5 top-21 sm:left-20 mt-1.5'>QuestAI</span>
            </div>

            <div className="bg-slate-900 p-10 rounded-lg shadow-lg w-full sm:w-96 text-indigo-300 text-sm">

                <h2 className="text-3xl font-semibold text-white text-center mb-3">
                    {state === "Sign Up!" ? "Create Account" : "Login"}
                </h2>

                <p className="text-center text-sm mb-6">
                    {state === "Sign Up!"
                        ? "Create Your Account"
                        : "Login To Your Account"}
                </p>

                {state === "Login" && (
                    <>
                        <div className="flex gap-3 mb-4">

                            <button
                                type="button"
                                onClick={loginWithGoogle}
                                className="w-full py-2.5 rounded-full bg-white text-gray-800 cursor-pointer"
                            >
                                Google
                            </button>

                            <button
                                type="button"
                                onClick={loginWithGitHub}
                                className="w-full py-2.5 rounded-full bg-white text-gray-800 cursor-pointer"
                            >
                                GitHub
                            </button>

                        </div>

                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex-1 h-px bg-gray-600" />
                            <span className="text-gray-400 text-xs">OR</span>
                            <div className="flex-1 h-px bg-gray-600" />
                        </div>
                    </>
                )}

                <form onSubmit={onSubmitHandler}>

                    {/* Name field is shown only during registration. */}
                    {state === "Sign Up!" && (
                        <div className="flex items-center mb-4 gap-3 w-full px-5 rounded-full bg-[#333A5C]">

                            <img src={assets.person_icon} alt="" />

                            <input
                                onChange={(e) => setName(e.target.value)}
                                value={name}
                                className="bg-transparent outline-none p-1.5"
                                type="text"
                                placeholder="Full Name"
                                required
                            />

                        </div>
                    )}

                    <div className="flex items-center mb-4 gap-3 w-full px-5 rounded-full bg-[#333A5C]">

                        <img src={assets.mail_icon} alt="" />

                        <input
                            onChange={(e) => setEmail(e.target.value)}
                            value={email}
                            className="bg-transparent outline-none p-1.5"
                            type="email"
                            placeholder="Email Id"
                            required
                        />

                    </div>

                    <div className="flex items-center mb-4 gap-3 w-full px-5 rounded-full bg-[#333A5C]">

                        <img src={assets.lock_icon} alt="" />

                        <input
                            onChange={(e) => setPassword(e.target.value)}
                            value={password}
                            className="bg-transparent outline-none p-1.5"
                            type="password"
                            placeholder="Password"
                            required
                        />

                    </div>

                    <p
                        onClick={() => navigate("/reset-password")}
                        className="mb-4 text-indigo-500 cursor-pointer"
                    >
                        Forgot Password?
                    </p>

                    <button className="w-full py-2.5 rounded-full bg-gradient-to-r from-teal-500 to-indigo-900 cursor-pointer text-white font-medium">
                        {state}
                    </button>

                </form>

                {/* Toggle between registration and login modes. */}
                {state === "Sign Up!" ? (

                    <p className="text-gray-100 text-center text-xs mt-4">
                        Already have an account?{" "}

                        <span
                            onClick={() => setState("Login")}
                            className="text-blue-400 cursor-pointer underline"
                        >
                            Login here!
                        </span>

                    </p>

                ) : (

                    <p className="text-gray-100 text-center text-xs mt-4">
                        Don't have an account yet?{" "}

                        <span
                            onClick={() => setState("Sign Up!")}
                            className="text-blue-400 cursor-pointer underline"
                        >
                            Sign Up!
                        </span>

                    </p>

                )}

                <div className="mt-6 border-t border-gray-700 pt-5">
                    <p className="mb-3 text-center text-xs text-gray-300">
                        Just exploring? Try Guest Mode.
                    </p>

                    <button
                        type="button"
                        onClick={handleGuestMode}
                        className="w-full rounded-full border border-gray-600 py-2.5 text-white hover:bg-slate-800 cursor-pointer"
                    >
                        Continue as Guest
                    </button>

                    <p className="mt-3 text-center text-xs text-gray-400">
                        Your work is temporary and will be deleted when your guest session ends.
                        Creating an account later will not transfer guest data.
                    </p>
                </div>

            </div>

        </div>
    );
};

export default Login;

