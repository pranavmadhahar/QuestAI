import 'dotenv/config';

import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy} from 'passport-github2';
import type { Profile } from 'passport-github2';
import pool from '../../config/database.js';



const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
    throw new Error("Missing Google OAuth environment variables");
}

// Google OAuth strategy
passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: GOOGLE_CALLBACK_URL,
  },
  // strategy callback
  async function(accessToken, refreshToken, profile, cb) {

    try {

      console.log(profile);

    // Find Google identity
    const identity = await pool.query(
        "SELECT user_id FROM common.identities WHERE provider = $1 AND provider_id = $2",
        ["google", profile.id]
    );

    const userIdentity = identity.rows[0]?.user_id;

    // Identity exists → return linked User
    if(userIdentity){
        const user = await pool.query(
            "SELECT * FROM common.users WHERE id = $1",
            [userIdentity]
        );
        return cb(null, user.rows[0]);
    }

    // Identity doesn't exist → find User by email
    const email = profile.emails?.[0]?.value ?? null;
    const userName = profile.displayName;

    const user = await pool.query(
        "SELECT * FROM common.users WHERE email = $1",
        [email]
    );

    const userId = user.rows[0]?.id;

    // User doesn't exist → create User and Identity
    if(!userId){
      const newUser = await pool.query(
       `INSERT INTO common.users (name, email) 
        VALUES ($1, $2)
        RETURNING *`,
        [userName, email]
      );

      const newUserId = newUser.rows[0]?.id;

      await pool.query(
        "INSERT INTO common.identities (user_id, provider, provider_id) VALUES ($1, $2, $3)",
        [newUserId, "google", profile.id]

      );
      return cb(null, newUser.rows[0]);
    }

    // User exists → attach Google Identity
    await pool.query(
        "INSERT INTO common.identities (user_id, provider, provider_id) VALUES ($1, $2, $3)",
        [userId, "google", profile.id]

    );

    return cb(null, user.rows[0]);


      
    } catch (error) {
      return cb(error);
      
    }


  }
));


const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;

if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !GITHUB_CALLBACK_URL) {
    throw new Error("GitHub OAuth environment variables are missing");
}


// GitHub OAuth strategy
passport.use(new GitHubStrategy({
    clientID: GITHUB_CLIENT_ID,
    clientSecret: GITHUB_CLIENT_SECRET,
    callbackURL: GITHUB_CALLBACK_URL
    
  },
  // strategy callback
async function(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    cb: (err?: Error | null | unknown, user?: Express.User | false, info?: object) => void
) {

    try {

          // Get GitHub email addresses using access token
    const response = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });

    if (!response.ok) {
      return cb(new Error("Failed to fetch GitHub email"));
    }

    interface Email {
      email: string;
      primary: boolean;
      verified: boolean;
    }

    const emails: Email[] = await response.json();

    // Select primary verified email
    const primaryEmail = emails.find(
      email => email.primary && email.verified
    );

    const email = primaryEmail?.email ?? null;


    // Find GitHub identity
    const identity = await pool.query(
      "SELECT user_id FROM common.identities WHERE provider = $1 AND provider_id = $2",
      ["github", profile.id]
    );

    const userIdentity = identity.rows[0]?.user_id;

    // Identity exists → return linked User
    if (userIdentity) {
      const user = await pool.query(
        "SELECT * FROM common.users WHERE id = $1",
        [userIdentity]
      );
      return cb(null, user.rows[0]);
    }

    // Identity doesn't exist → find User by email
    const user = await pool.query(
      "SELECT * FROM common.users WHERE email = $1",
      [email]
    );

    const userId = user.rows[0]?.id;

    // User doesn't exist → create User and Identity
    if (!userId) {
      const newUser = await pool.query(
        `INSERT INTO common.users (name, email)
         VALUES ($1, $2)
         RETURNING *`,
         [profile.username, email]

      );

      const newUserId = newUser.rows[0]?.id;

      await pool.query(
        `INSERT INTO common.identities (user_id, provider, provider_id)
         VALUES ($1, $2, $3)`,
         [newUserId, "github", profile.id]
      );

      return cb(null, newUser.rows[0]);

    }

    // User exists → attach GitHub Identity
    await pool.query(
        "INSERT INTO common.identities (user_id, provider, provider_id) VALUES ($1, $2, $3)",
        [userId, "github", profile.id]

    );

    return cb(null, user.rows[0]);
      
    } catch (error) {
      return cb(error);
      
    }

  }
));


export default passport;

