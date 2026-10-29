import { publishRagJob } from "./rag-publisher.js";

await publishRagJob(
    2,
    "/home/pranav/Downloads/books/tao-te-ching.pdf",
    7, // Replace with file 2's actual user_id
);