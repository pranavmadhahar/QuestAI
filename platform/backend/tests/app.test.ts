import "dotenv/config";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import request from "supertest";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

// Configure test environment before importing the app.
Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: "4000",

    DB_NAME: "questai_test",

    JWT_SECRET: "test-jwt-secret",
    INTERNAL_SERVICE_TOKEN: "test-internal-service-token",

    GOOGLE_CLIENT_ID: "test-google-client-id",
    GOOGLE_CLIENT_SECRET: "test-google-client-secret",
    GOOGLE_CALLBACK_URL: "http://localhost:4000/api/oauth/google/callback",

    GITHUB_CLIENT_ID: "test-github-client-id",
    GITHUB_CLIENT_SECRET: "test-github-client-secret",
    GITHUB_CALLBACK_URL: "http://localhost:4000/api/oauth/github/callback",

    SMTP_USER: "test@example.com",
    SMTP_PASS: "test-password",
    SENDER_EMAIL: "test@example.com",

    FRONTEND_URL: "http://localhost:5173",
    STUDYQUEST_STORAGE_ROOT: "/tmp/questai-test-storage",
});

// Import after setting test environment variables.
const { default: pool } = await import("../src/config/database.js");
const { default: app } = await import("../src/app.js");

after(async () => {
    await pool.end();
});

test("GET / returns the backend health message", async () => {
    const response = await request(app).get("/");

    assert.equal(response.status, 200);
    assert.equal(response.text, "QuestAI backend is running");
});

test("GET /api/user/data rejects unauthenticated requests", async () => {
    const response = await request(app).get("/api/user/data");

    assert.equal(response.status, 401);
});

test("GET /api/user/data rejects an invalid authentication token", async () => {
    const response = await request(app)
        .get("/api/user/data")
        .set("Cookie", "token=invalid-token");

    assert.equal(response.status, 401);
});

test("GET /api/user/data queries the test database for an authenticated user", async () => {
    const token = jwt.sign(
        { id: 2000000000 },
        process.env.JWT_SECRET!,
    );

    const response = await request(app)
        .get("/api/user/data")
        .set("Cookie", `token=${token}`);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
        success: false,
        message: "User not found",
    });
});

test("GET /api/user/data returns data for an authenticated user", async () => {
    const email = `test-user-${Date.now()}@example.com`;

    const result = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES ($1, $2)
        RETURNING id
        `,
        ["Test User", email],
    );

    const userId = result.rows[0].id;

    try {
        const token = jwt.sign(
            { id: userId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .get("/api/user/data")
            .set("Cookie", `token=${token}`);

        assert.equal(response.status, 200);
        assert.deepEqual(response.body, {
            success: true,
            userData: {
                name: "Test User",
                isAccountVerified: false,
                hasPassword: false,
            },
        });
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = $1",
            [userId],
        );
    }
});

test("POST /api/studyquest/notes creates a note for an authenticated user", async () => {
    const email = `test-note-user-${Date.now()}@example.com`;

    const result = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES ($1, $2)
        RETURNING id
        `,
        ["Test Note User", email],
    );

    const userId = result.rows[0].id;

    try {
        const token = jwt.sign(
            { id: userId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .post("/api/studyquest/notes")
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!)
            .send({
                title: "Test Note",
                content: "This is a test note.",
            });

        assert.equal(response.status, 201);
        assert.equal(response.body.message, "Note created successfully");
        assert.equal(response.body.note.user_id, userId);
        assert.equal(response.body.note.title, "Test Note");
        assert.equal(response.body.note.content, "This is a test note.");

        const savedNote = await pool.query(
            `
            SELECT id
            FROM studyquest.notes
            WHERE id = $1 AND user_id = $2
            `,
            [response.body.note.id, userId],
        );

        assert.equal(savedNote.rowCount, 1);
    } finally {
        await pool.query(
            "DELETE FROM studyquest.notes WHERE user_id = $1",
            [userId],
        );

        await pool.query(
            "DELETE FROM common.users WHERE id = $1",
            [userId],
        );
    }
});

test("GET /api/studyquest/notes returns only the authenticated user's notes", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Notes User A",
            `notes-user-a-${timestamp}@example.com`,
            "Notes User B",
            `notes-user-b-${timestamp}@example.com`,
        ],
    );

    const userAId = users.rows[0].id;
    const userBId = users.rows[1].id;

    try {
        const notes = await pool.query(
            `
            INSERT INTO studyquest.notes (user_id, title, content)
            VALUES
                ($1, $2, $3),
                ($1, $4, $5),
                ($6, $7, $8)
            RETURNING id, user_id, title
            `,
            [
                userAId,
                "User A Note 1",
                "Content A1",
                "User A Note 2",
                "Content A2",
                userBId,
                "User B Note",
                "Content B",
            ],
        );

        const token = jwt.sign(
            { id: userAId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .get("/api/studyquest/notes")
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 200);
        assert.equal(response.body.notes.length, 2);

        assert.deepEqual(
            response.body.notes
                .map((note: { id: number; user_id: number; title: string }) => ({
                    id: note.id,
                    user_id: note.user_id,
                    title: note.title,
                }))
                .sort((
                    a: { id: number; user_id: number; title: string },
                    b: { id: number; user_id: number; title: string },
                ) => a.title.localeCompare(b.title)),
            [
                {
                    id: notes.rows.find(
                        (note) => note.title === "User A Note 1",
                    )!.id,
                    user_id: userAId,
                    title: "User A Note 1",
                },
                {
                    id: notes.rows.find(
                        (note) => note.title === "User A Note 2",
                    )!.id,
                    user_id: userAId,
                    title: "User A Note 2",
                },
            ],
        );
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[userAId, userBId]],
        );
    }
});


test("Notes API prevents users from accessing or modifying another user's note", async () => {
    const email = `note-access-${Date.now()}@example.com`;

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Note Owner",
            `owner-${email}`,
            "Other User",
            `other-${email}`,
        ],
    );

    const ownerId = users.rows[0].id;
    const otherUserId = users.rows[1].id;

    try {
        const result = await pool.query(
            `
            INSERT INTO studyquest.notes (user_id, title, content)
            VALUES ($1, $2, $3)
            RETURNING id
            `,
            [ownerId, "Private Note", "Original content"],
        );

        const noteId = result.rows[0].id;

        const token = jwt.sign(
            { id: otherUserId },
            process.env.JWT_SECRET!,
        );

        const noteUrl = `/api/studyquest/notes/${noteId}`;

        const headers = {
            Cookie: `token=${token}`,
            Origin: process.env.FRONTEND_URL!,
        };

        const readResponse = await request(app)
            .get(noteUrl)
            .set(headers);

        const updateResponse = await request(app)
            .patch(noteUrl)
            .set(headers)
            .send({
                title: "Modified Note",
                content: "Modified content",
            });

        const deleteResponse = await request(app)
            .delete(noteUrl)
            .set(headers);

        assert.equal(readResponse.status, 404);
        assert.equal(updateResponse.status, 404);
        assert.equal(deleteResponse.status, 404);

        const savedNote = await pool.query(
            `
            SELECT title, content
            FROM studyquest.notes
            WHERE id = $1 AND user_id = $2
            `,
            [noteId, ownerId],
        );

        assert.equal(savedNote.rowCount, 1);
        assert.equal(savedNote.rows[0].title, "Private Note");
        assert.equal(savedNote.rows[0].content, "Original content");
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[ownerId, otherUserId]],
        );
    }
});


test("GET /api/studyquest/chat/history returns only the authenticated user's conversations", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Conversation User A",
            `conversation-a-${timestamp}@example.com`,
            "Conversation User B",
            `conversation-b-${timestamp}@example.com`,
        ],
    );

    const userAId = users.rows[0].id;
    const userBId = users.rows[1].id;

    try {
        const conversationA1 = randomUUID();
        const conversationA2 = randomUUID();
        const conversationB = randomUUID();

        await pool.query(
            `
            INSERT INTO studyquest.conversations (id, user_id, title)
            VALUES
                ($1, $2, $3),
                ($4, $2, $5),
                ($6, $7, $8)
            `,
            [
                conversationA1,
                userAId,
                "User A Conversation 1",
                conversationA2,
                "User A Conversation 2",
                conversationB,
                userBId,
                "User B Conversation",
            ],
        );

        const token = jwt.sign(
            { id: userAId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .get("/api/studyquest/chat/history")
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 200);
        assert.equal(response.body.conversations.length, 2);

        assert.deepEqual(
            response.body.conversations
                .map((conversation: { id: string }) => conversation.id)
                .sort(),
            [conversationA1, conversationA2].sort(),
        );
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[userAId, userBId]],
        );
    }
});


test("GET conversation messages prevents access to another user's conversation", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Conversation Owner",
            `conversation-owner-${timestamp}@example.com`,
            "Other User",
            `conversation-other-${timestamp}@example.com`,
        ],
    );

    const ownerId = users.rows[0].id;
    const otherUserId = users.rows[1].id;

    try {
        const conversationId = randomUUID();

        await pool.query(
            `
            INSERT INTO studyquest.conversations (id, user_id, title)
            VALUES ($1, $2, $3)
            `,
            [conversationId, ownerId, "Private Conversation"],
        );

        await pool.query(
            `
            INSERT INTO studyquest.conversation_messages
                (conversation_id, role, content)
            VALUES ($1, 'user', $2)
            `,
            [conversationId, "Private message"],
        );

        const token = jwt.sign(
            { id: otherUserId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .get(`/api/studyquest/chat/history/${conversationId}`)
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 404);
        assert.deepEqual(response.body, {
            message: "Conversation not found",
        });
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[ownerId, otherUserId]],
        );
    }
});


test("DELETE conversation prevents deletion of another user's conversation", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Conversation Owner",
            `conversation-delete-owner-${timestamp}@example.com`,
            "Other User",
            `conversation-delete-other-${timestamp}@example.com`,
        ],
    );

    const ownerId = users.rows[0].id;
    const otherUserId = users.rows[1].id;

    try {
        const conversationId = randomUUID();

        await pool.query(
            `
            INSERT INTO studyquest.conversations (id, user_id, title)
            VALUES ($1, $2, $3)
            `,
            [conversationId, ownerId, "Private Conversation"],
        );

        const token = jwt.sign(
            { id: otherUserId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .delete(`/api/studyquest/chat/${conversationId}`)
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 404);
        assert.deepEqual(response.body, {
            message: "Conversation not found",
        });

        const result = await pool.query(
            `
            SELECT id, user_id
            FROM studyquest.conversations
            WHERE id = $1
            `,
            [conversationId],
        );

        assert.equal(result.rowCount, 1);
        assert.equal(result.rows[0].user_id, ownerId);
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[ownerId, otherUserId]],
        );
    }
});


test("GET /api/studyquest/domains returns only the authenticated user's domains", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Domain User A",
            `domain-user-a-${timestamp}@example.com`,
            "Domain User B",
            `domain-user-b-${timestamp}@example.com`,
        ],
    );

    const userAId = users.rows[0].id;
    const userBId = users.rows[1].id;

    try {
        const domains = await pool.query(
            `
            INSERT INTO studyquest.domains (user_id, name)
            VALUES
                ($1, $2),
                ($1, $3),
                ($4, $5)
            RETURNING id, user_id, name
            `,
            [
                userAId,
                "User A Domain One",
                "User A Domain Two",
                userBId,
                "User B Domain",
            ],
        );

        const expectedDomainIds = domains.rows
            .filter((domain) => domain.user_id === userAId)
            .map((domain) => domain.id)
            .sort((a, b) => a - b);

        const token = jwt.sign(
            { id: userAId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .get("/api/studyquest/domains")
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 200);

        const actualDomainIds = response.body.domains
            .map((domain: { id: number }) => domain.id)
            .sort((a: number, b: number) => a - b);

        assert.deepEqual(actualDomainIds, expectedDomainIds);
        assert.equal(response.body.domains.length, 2);
        assert.ok(
            response.body.domains.every(
                (domain: { user_id: number }) => domain.user_id === userAId,
            ),
        );
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[userAId, userBId]],
        );
    }
});


test("PATCH domain prevents renaming another user's domain", async () => {
    const timestamp = Date.now();

    const users = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES
            ($1, $2),
            ($3, $4)
        RETURNING id
        `,
        [
            "Domain Owner",
            `domain-owner-${timestamp}@example.com`,
            "Other User",
            `domain-other-${timestamp}@example.com`,
        ],
    );

    const ownerId = users.rows[0].id;
    const otherUserId = users.rows[1].id;

    try {
        const domain = await pool.query(
            `
            INSERT INTO studyquest.domains (user_id, name)
            VALUES ($1, $2)
            RETURNING id
            `,
            [ownerId, "Protected Domain"],
        );

        const domainId = domain.rows[0].id;

        const token = jwt.sign(
            { id: otherUserId },
            process.env.JWT_SECRET!,
        );

        const response = await request(app)
            .patch(`/api/studyquest/domains/${domainId}`)
            .set("Cookie", `token=${token}`)
            .set("Origin", process.env.FRONTEND_URL!)
            .send({ name: "Renamed Domain" });

        assert.equal(response.status, 404);
        assert.deepEqual(response.body, {
            message: "Domain not found",
        });

        const savedDomain = await pool.query(
            `
            SELECT name, user_id
            FROM studyquest.domains
            WHERE id = $1
            `,
            [domainId],
        );

        assert.equal(savedDomain.rowCount, 1);
        assert.equal(savedDomain.rows[0].name, "Protected Domain");
        assert.equal(savedDomain.rows[0].user_id, ownerId);
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = ANY($1::int[])",
            [[ownerId, otherUserId]],
        );
    }
});


test("POST /api/auth/guest-session creates and validates a guest session", async () => {
    let guestId: number | undefined;

    try {
        const response = await request(app)
            .post("/api/auth/guest-session")
            .set("Origin", process.env.FRONTEND_URL!);

        assert.equal(response.status, 201);
        assert.equal(response.body.success, true);
        assert.equal(typeof response.body.guestToken, "string");
        assert.ok(Date.parse(response.body.expiresAt) > Date.now());

        const decoded = jwt.verify(
            response.body.guestToken,
            process.env.JWT_SECRET!,
        ) as { id: number; guest: boolean };

        guestId = decoded.id;

        assert.equal(decoded.guest, true);

        const guest = await pool.query(
            `
            SELECT id
            FROM common.users
            WHERE id = $1
              AND is_guest = TRUE
              AND guest_expires_at > NOW()
            `,
            [guestId],
        );

        assert.equal(guest.rowCount, 1);

        const validation = await request(app)
            .get("/api/auth/guest-session")
            .set("x-guest-token", response.body.guestToken);

        assert.equal(validation.status, 200);
        assert.deepEqual(validation.body, {
            success: true,
        });
    } finally {
        if (guestId !== undefined) {
            await pool.query(
                `
                DELETE FROM common.users
                WHERE id = $1 AND is_guest = TRUE
                `,
                [guestId],
            );
        }
    }
});


test("Guest authentication rejects a token after its session is deleted", async () => {
    const email = `test-deleted-guest-${Date.now()}@guest.invalid`;

    const result = await pool.query(
        `
        INSERT INTO common.users (
            name,
            email,
            is_guest,
            guest_expires_at
        )
        VALUES ('Guest', $1, TRUE, NOW() + INTERVAL '24 hours')
        RETURNING id
        `,
        [email],
    );

    const guestId = result.rows[0].id;

    const guestToken = jwt.sign(
        { id: guestId, guest: true },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" },
    );

    try {
        await pool.query(
            `
            DELETE FROM common.users
            WHERE id = $1 AND is_guest = TRUE
            `,
            [guestId],
        );

        const response = await request(app)
            .get("/api/auth/guest-session")
            .set("x-guest-token", guestToken);

        assert.equal(response.status, 401);
        assert.deepEqual(response.body, {
            success: false,
            message: "Guest session expired",
        });
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = $1",
            [guestId],
        );
    }
});


test("Domains API rejects an invalid internal-service token", async () => {
    const response = await request(app)
        .get("/api/studyquest/domains")
        .set("x-internal-service-token", "invalid-internal-service-token")
        .set("x-user-id", "1");

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, {
        success: false,
        message: "Unauthorized internal request",
    });
});


test("Domains API accepts valid internal-service credentials and uses the supplied user ID", async () => {
    const email = `test-service-user-${Date.now()}@example.com`;

    const userResult = await pool.query(
        `
        INSERT INTO common.users (name, email)
        VALUES ($1, $2)
        RETURNING id
        `,
        ["Test Service User", email],
    );

    const userId = userResult.rows[0].id;

    try {
        const domainResult = await pool.query(
            `
            INSERT INTO studyquest.domains (user_id, name)
            VALUES ($1, $2)
            RETURNING id
            `,
            [userId, "Service Test Domain"],
        );

        const domainId = domainResult.rows[0].id;

        const response = await request(app)
            .get("/api/studyquest/domains")
            .set(
                "x-internal-service-token",
                process.env.INTERNAL_SERVICE_TOKEN!,
            )
            .set("x-user-id", String(userId));

        assert.equal(response.status, 200);
        assert.equal(response.body.domains.length, 1);
        assert.equal(response.body.domains[0].id, domainId);
        assert.equal(response.body.domains[0].user_id, userId);
        assert.equal(response.body.domains[0].name, "Service Test Domain");
    } finally {
        await pool.query(
            "DELETE FROM common.users WHERE id = $1",
            [userId],
        );
    }
});
