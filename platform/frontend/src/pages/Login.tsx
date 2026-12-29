
import { useContext, useState } from "react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContextDefinition";
import { toast } from "react-toastify";
import axios from "axios";

/** Handles account authentication, social login, and guest access. */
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

    const [state, setState] = useState<"Sign Up!" | "Login">("Login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // End an existing guest session before switching to another access mode.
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
    // Start a guest session or resume the existing one before entering the chat.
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
    // Handle registration or login after resolving any active guest session.
    const onSubmitHandler = async (
        e: React.SubmitEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        try {
            const guestEnded = await endCurrentGuestSession();

            if (!guestEnded) {
                toast.error(
                    "Unable to switch to your registered account. Please try again."
                );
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

    const inputClasses =
        "w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none";

    const inputContainerClasses =
        "flex items-center gap-3 rounded-xl border border-zinc-700/70 bg-zinc-900/80 px-4 py-3.5 transition-all duration-200 focus-within:border-teal-500/60 focus-within:ring-1 focus-within:ring-teal-500/20";

    return (
        <main className="relative min-h-dvh overflow-x-clip bg-[#090a0b] font-roboto text-zinc-100">

            {/* Subtle ambient background lighting */}
            <div className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-teal-500/[0.04] blur-[120px]" />
            <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-teal-500/[0.035] blur-[120px]" />

            <div className="relative mx-auto flex min-h-dvh max-w-7xl flex-col">

                <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">

                {/* LEFT: QuestAI introduction */}
                    <section className="order-1 flex flex-col justify-center px-7 py-12 sm:px-12 lg:order-1 lg:px-16 lg:pb-28 lg:pt-16">

                        {/* Branding */}
                        <div className="mb-16 lg:mb-20">
                            <div className="flex items-center gap-3">
                                <img
                                src={assets.logo}
                                alt="QuestAI"
                                className="h-10 w-10 object-contain"
                                />

                                <span className="font-orbitron text-5xl font-semibold tracking-tight">
                                Quest<span className="text-teal-400">AI</span>
                                </span>
                            </div>

                            <p className="mt-3 text-base leading-7 text-zinc-300">
                                Every <span className="font-orbitron text-teal-400">Quest</span> leads somewhere...
                            </p>
                        </div>

                        {/* Product introduction */}
                        <div className="max-w-lg">

                            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-500/20 bg-teal-500/[0.06] px-3 py-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                                <span className="text-xs font-medium tracking-wide text-teal-300">
                                    BUILT FOR THE CURIOUS
                                </span>
                            </div>

                            <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight text-zinc-100 sm:text-5xl lg:text-[3.4rem]">
                                Learn. Explore.
                                <span className="block origin-left text-zinc-400 transition-all duration-300 hover:scale-105 hover:text-teal-400">
                                    Level Up!
                                </span>
                            </h1>
                            <div className="mt-6 max-w-md space-y-3">
                            <p className="text-base leading-7 text-zinc-400">
                                A space to question, connect ideas and discover more.
                                Follow your curiosity and see where it takes you.
                                </p>
                            </div>

                            {/* Features */}
                            <div className="mt-14 space-y-8">

                                <div className="flex items-start gap-4">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-700/70 bg-zinc-900 text-teal-400">
                                        <span className="text-sm font-semibold">01</span>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-zinc-200">
                                            Question everything
                                        </h3>
                                        <p className="mt-1 text-sm leading-6 text-zinc-500">
                                            Curiosity is where every great discovery begins.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-700/70 bg-zinc-900 text-teal-400">
                                        <span className="text-sm font-semibold">02</span>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-zinc-200">
                                            Connect the dots
                                        </h3>
                                        <p className="mt-1 text-sm leading-6 text-zinc-500">
                                            Bring ideas together. See the bigger picture.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-700/70 bg-zinc-900 text-teal-400">
                                        <span className="text-sm font-semibold">03</span>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-zinc-200">
                                            Go beyond
                                        </h3>
                                        <p className="mt-1 text-sm leading-6 text-zinc-500">
                                            Discover what you know and what you have yet to explore.
                                        </p>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </section>

                    {/* RIGHT: Authentication */}
                    <section className="order-2 flex items-center justify-center px-5 pb-8 pt-16 sm:px-10 sm:py-16 lg:order-2 lg:px-12 lg:pb-28 lg:pt-16">

                        <div className="w-full max-w-lg">

                            {/* Authentication card */}
                            <div className="rounded-2xl border border-zinc-700/70 bg-[#141619]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8">

                                <div className="mb-8">
                                    <h2 className="text-2xl font-medium tracking-normal text-zinc-100">
                                        {state === "Sign Up!" ? "Create Account" : "Hey, learner!"}
                                    </h2>

                                    <p className="mt-2 text-sm text-zinc-400">
                                        {state === "Sign Up!" ? (
                                        "Create your account and start exploring."
                                        ) : (
                                        <>
                                            Sign in to continue your{" "}
                                            <span className="font-orbitron text-teal-400">Quest</span>.
                                        </>
                                        )}
                                    </p>
                                </div>

                                {/* Social login */}
                                {state === "Login" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-3">

                                            <button
                                                type="button"
                                                onClick={loginWithGoogle}
                                                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-transparent px-4 text-zinc-200 transition-colors hover:bg-zinc-800 active:bg-zinc-700"
                                            >
                                                <svg
                                                    width="33"
                                                    height="33"
                                                    viewBox="0 0 33 33"
                                                    fill="none"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    className="size-5"
                                                >
                                                    <path d="M30.5014 16.8109C30.5014 15.6598 30.4061 14.8198 30.1998 13.9487H16.7871V19.1442H24.6601C24.5014 20.4354 23.6442 22.3798 21.7394 23.6864L21.7127 23.8604L25.9536 27.08L26.2474 27.1087C28.9458 24.6665 30.5014 21.0731 30.5014 16.8109" fill="#4285F4"/>
                                                    <path d="M16.7853 30.4998C20.6424 30.4998 23.8804 29.2553 26.2456 27.1086L21.7377 23.6863C20.5313 24.5108 18.9123 25.0863 16.7853 25.0863C13.0076 25.0863 9.80128 22.6441 8.65832 19.2686L8.49078 19.2825L4.08111 22.627L4.02344 22.7841C6.37261 27.3574 11.198 30.4998 16.7853 30.4998Z" fill="#34A853"/>
                                                    <path d="M8.66062 19.269C8.35903 18.3979 8.1845 17.4645 8.1845 16.5001C8.1845 15.5356 8.35903 14.6023 8.64475 13.7312L8.63676 13.5456L4.17181 10.1475L4.02572 10.2156C3.05751 12.1134 2.50195 14.2445 2.50195 16.5001C2.50195 18.7556 3.05751 20.8867 4.02572 22.7845L8.66062 19.269" fill="#FBBC05"/>
                                                    <path d="M16.7854 7.9133C19.4679 7.9133 21.2774 9.04885 22.3092 9.9978L26.3409 6.14C23.8648 3.88445 20.6425 2.5 16.7854 2.5C11.198 2.5 6.37262 5.6422 4.02344 10.2155L8.64247 13.7311C9.80131 10.3555 13.0076 7.9133 16.7854 7.9133" fill="#EB4335"/>
                                                </svg>
                                                <span className="text-sm font-medium">Google</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={loginWithGitHub}
                                                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-transparent px-4 text-zinc-200 transition-colors hover:bg-zinc-800 active:bg-zinc-700"
                                            >
                                                <svg
                                                    width="33"
                                                    height="33"
                                                    viewBox="0 0 33 33"
                                                    fill="none"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    className="size-5"
                                                >
                                                    <path
                                                        d="M16.5 2.2207C14.5782 2.2207 12.6753 2.59922 10.8998 3.33465C9.1243 4.07008 7.51106 5.14801 6.15217 6.50691C3.40776 9.25131 1.86597 12.9735 1.86597 16.8547C1.86597 23.3229 6.06593 28.8107 11.8756 30.757C12.6073 30.8741 12.8415 30.4204 12.8415 30.0253V27.5522C8.78785 28.4302 7.92445 25.5912 7.92445 25.5912C7.25128 23.8937 6.30007 23.44 6.30007 23.44C4.96838 22.5327 6.40251 22.562 6.40251 22.562C7.86591 22.6644 8.64151 24.0693 8.64151 24.0693C9.91467 26.2936 12.0659 25.6351 12.9 25.2839C13.0317 24.3327 13.4122 23.6888 13.822 23.3229C10.5732 22.9571 7.16348 21.6986 7.16348 16.123C7.16348 14.4986 7.71957 13.1962 8.67078 12.1572C8.52444 11.7913 8.01225 10.2694 8.81712 8.29382C8.81712 8.29382 10.0464 7.8987 12.8415 9.78649C13.9976 9.46454 15.2561 9.30356 16.5 9.30356C17.7439 9.30356 19.0024 9.46454 20.1585 9.78649C22.9536 7.8987 24.1828 8.29382 24.1828 8.29382C24.9877 10.2694 24.4755 11.7913 24.3292 12.1572C25.2804 13.1962 25.8365 14.4986 25.8365 16.123C25.8365 21.7132 22.4121 22.9425 19.1487 23.3083C19.6756 23.762 20.1585 24.6546 20.1585 26.0156V30.0253C20.1585 30.4204 20.3926 30.8887 21.139 30.757C26.9487 28.7961 31.134 23.3229 31.134 16.8547C31.134 14.9329 30.7555 13.03 30.02 11.2545C29.2846 9.47904 28.2067 7.8658 26.8478 6.50691C25.4889 5.14801 23.8757 4.07008 22.1002 3.33465C20.3247 2.59922 18.4217 2.2207 16.5 2.2207Z"
                                                        fill="currentColor"
                                                    />
                                                </svg>
                                                <span className="text-sm font-medium">GitHub</span>
                                            </button>

                                        </div>

                                        <div className="my-6 flex items-center gap-4">
                                            <div className="h-px flex-1 bg-zinc-700/80" />
                                            <span className="text-[11px] font-medium tracking-wider text-zinc-500">
                                                OR CONTINUE WITH EMAIL
                                            </span>
                                            <div className="h-px flex-1 bg-zinc-700/80" />
                                        </div>
                                    </>
                                )}

                                {/* Authentication form */}
                                <form onSubmit={onSubmitHandler}>

                                    {state === "Sign Up!" && (
                                        <div className="mb-4">
                                            <label className="mb-2 block text-xs font-medium text-zinc-300">
                                                Full name
                                            </label>

                                            <div className={inputContainerClasses}>
                                                <img
                                                    src={assets.person_icon}
                                                    alt=""
                                                    className="h-4 w-4 opacity-60"
                                                />

                                                <input
                                                    onChange={(e) => setName(e.target.value)}
                                                    value={name}
                                                    className={inputClasses}
                                                    type="text"
                                                    placeholder="Enter your name"
                                                    autoComplete="name"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="mb-4">
                                        <label className="mb-2 block text-xs font-medium text-zinc-300">
                                            Email
                                        </label>

                                        <div className={inputContainerClasses}>
                                            <img
                                                src={assets.mail_icon}
                                                alt=""
                                                className="h-4 w-4 opacity-60"
                                            />

                                            <input
                                                onChange={(e) => setEmail(e.target.value)}
                                                value={email}
                                                className={inputClasses}
                                                type="email"
                                                placeholder="Enter your email"
                                                autoComplete="email"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="mb-2 block text-xs font-medium text-zinc-300">
                                            Password
                                        </label>

                                        <div className={inputContainerClasses}>
                                            <img
                                                src={assets.lock_icon}
                                                alt=""
                                                className="h-4 w-4 opacity-60"
                                            />

                                            <input
                                                onChange={(e) => setPassword(e.target.value)}
                                                value={password}
                                                className={inputClasses}
                                                type="password"
                                                placeholder="Enter your password"
                                                autoComplete={
                                                    state === "Login"
                                                        ? "current-password"
                                                        : "new-password"
                                                }
                                                required
                                            />
                                        </div>
                                    </div>

                                    {state === "Login" && (
                                        <div className="mb-6 text-right">
                                            <button
                                                type="button"
                                                onClick={() => navigate("/reset-password")}
                                                className="text-xs font-medium text-teal-400 transition-colors hover:text-teal-300"
                                            >
                                                Forgot password?
                                            </button>
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        className="w-full rounded-xl border border-teal-400/30 bg-teal-500/15 py-3 text-sm font-semibold text-teal-300 transition-all duration-200 hover:border-teal-400/50 hover:bg-teal-500/25 hover:text-teal-200 active:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
                                    >
                                        {state === "Login" ? "Sign In" : "Create Account"}
                                    </button>

                                </form>

                                {/* Login / signup toggle */}
                                <div className="mt-6 text-center text-sm text-zinc-400">
                                    {state === "Sign Up!"
                                        ? "Already have an account?"
                                        : "Don't have an account yet?"}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState(
                                                state === "Sign Up!" ? "Login" : "Sign Up!"
                                            )
                                        }
                                        className="ml-1.5 font-medium text-teal-400 transition-colors hover:text-teal-300"
                                    >
                                        {state === "Sign Up!" ? "Login" : "Sign Up"}
                                    </button>
                                </div>

                                {/* Guest mode */}
                                <div className="mt-7 border-t border-zinc-700/70 pt-6">
                                    <p className="mb-3 text-center text-xs text-zinc-400">
                                        Just exploring? You can try QuestAI without an account.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={handleGuestMode}
                                        className="w-full rounded-xl border border-zinc-700 py-3 text-sm font-medium text-zinc-300 transition-all duration-200 hover:border-zinc-500 hover:bg-zinc-800/70 hover:text-zinc-100 active:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
                                    >
                                        Continue as Guest
                                    </button>

                                    <p className="mt-3 text-center text-[11px] leading-5 text-zinc-500">
                                        Your work is temporary and will be deleted when
                                        your guest session ends. Creating an account later
                                        will not transfer guest data.
                                    </p>
                                </div>

                            </div>
                        </div>
                    </section>

                </div>

                {/* Shared footer */}
                <footer className="grid grid-cols-1 gap-3 px-5 py-5 text-center sm:grid-cols-2 sm:px-10 lg:grid-cols-2 lg:px-10">

                    <p className="text-xs text-zinc-600 lg:px-6 lg:text-left">
                        QuestAI · Learn something new every day.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-zinc-600 lg:justify-end lg:px-6">
                        <span>By continuing, you agree to use QuestAI responsibly.</span>

                        <a
                            href="/privacy/"
                            className="transition-colors hover:text-zinc-300"
                        >
                            Privacy Policy
                        </a>

                        <a
                            href="/terms/"
                            className="transition-colors hover:text-zinc-300"
                        >
                            Terms of Service
                        </a>
                    </div>

                </footer>

            </div>
        </main>
    );
};

export default Login;
