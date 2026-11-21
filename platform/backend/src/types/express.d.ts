// Extend Express's User type with the application's user ID.
declare global {
    namespace Express {

        interface User {
            id: number;
        }

    }
}

export {};