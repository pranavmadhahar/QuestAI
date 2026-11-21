// HTML email template for account verification using a one-time password.
export const EMAIL_VERIFY_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Verify your email | QuestAI</title>

  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Orbitron:wght@500;600;700&display=swap" rel="stylesheet">

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090a0b;
      font-family: 'Roboto', Arial, sans-serif;
    }

    table {
      border-spacing: 0;
      border-collapse: collapse;
    }

    @media only screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
      }

      .email-content {
        padding: 32px 24px !important;
      }
    }
  </style>
</head>

<body style="margin:0; padding:0; background-color:#090a0b;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#090a0b">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="email-container" width="520" cellpadding="0" cellspacing="0" border="0"
          style="width:100%; max-width:520px; background-color:#141619; border:1px solid #303438; border-radius:14px; overflow:hidden;">

          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:30px 24px; border-bottom:1px solid #303438;">

              <div style="font-family:'Orbitron',Arial,sans-serif; font-size:28px; font-weight:600; letter-spacing:-1px; color:#f4f4f5;">
                Quest<span style="color:#5EEAD4;">AI</span>
              </div>

              <p style="margin:10px 0 0; font-family:'Roboto',Arial,sans-serif; font-size:11px; letter-spacing:2px; color:#71717a;">
                EVERY QUEST LEADS SOMEWHERE
              </p>

            </td>
          </tr>

          <!-- Email Content -->
          <tr>
            <td class="email-content" style="padding:40px 40px 36px; font-family:'Roboto',Arial,sans-serif; color:#27272a;">

              <h1 style="margin:0 0 18px; font-size:23px; line-height:1.4; font-weight:600; color:#f4f4f5;">
                Verify your email
              </h1>

              <p style="margin:0 0 14px; font-size:15px; line-height:1.7; color:#a1a1aa;">
                Welcome to QuestAI! You're just one step away from getting started.
              </p>

              <p style="margin:0 0 26px; font-size:15px; line-height:1.7; color:#a1a1aa;">
                Use the verification code below to confirm your email address:
                <br>
                <span style="color:#e4e4e7; font-weight:500;">{{email}}</span>
              </p>

              <!-- OTP -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding:0 0 26px;">

                    <div style="display:inline-block; padding:17px 32px; background-color:#202629; border:1px solid #3f5e5b; border-radius:9px; color:#5EEAD4; font-family:'Roboto',Arial,sans-serif; font-size:30px; font-weight:700; letter-spacing:9px;">
                      {{otp}}
                    </div>

                  </td>
                </tr>
              </table>

              <p style="margin:0 0 14px; font-size:13px; line-height:1.7; color:#a1a1aa;">
                This verification code is valid for <strong style="color:#e4e4e7;">15 minutes</strong>.
              </p>

              <p style="margin:0; font-size:13px; line-height:1.7; color:#71717a;">
                If you didn't create a QuestAI account, you can safely ignore this email.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:22px 24px; border-top:1px solid #303438;">

              <p style="margin:0; font-family:'Roboto',Arial,sans-serif; font-size:12px; line-height:1.6; color:#71717a;">
                This is an automated message from QuestAI.
              </p>

              <p style="margin:7px 0 0; font-family:'Roboto',Arial,sans-serif; font-size:11px; color:#52525b;">
                &copy; QuestAI. All rights reserved.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;

// HTML email template for password reset using a one-time password.
export const PASSWORD_RESET_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Reset your password | QuestAI</title>

  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Orbitron:wght@500;600;700&display=swap" rel="stylesheet">

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090a0b;
      font-family: 'Roboto', Arial, sans-serif;
    }

    table {
      border-spacing: 0;
      border-collapse: collapse;
    }

    @media only screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
      }

      .email-content {
        padding: 32px 24px !important;
      }
    }
  </style>
</head>

<body style="margin:0; padding:0; background-color:#090a0b;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#090a0b">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="email-container" width="520" cellpadding="0" cellspacing="0" border="0"
          style="width:100%; max-width:520px; background-color:#141619; border:1px solid #303438; border-radius:14px; overflow:hidden;">

          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:30px 24px; border-bottom:1px solid #303438;">

              <div style="font-family:'Orbitron',Arial,sans-serif; font-size:28px; font-weight:600; letter-spacing:-1px; color:#f4f4f5;">
                Quest<span style="color:#5EEAD4;">AI</span>
              </div>

              <p style="margin:10px 0 0; font-family:'Roboto',Arial,sans-serif; font-size:11px; letter-spacing:2px; color:#71717a;">
                EVERY QUEST LEADS SOMEWHERE
              </p>

            </td>
          </tr>

          <!-- Email Content -->
          <tr>
            <td class="email-content" style="padding:40px 40px 36px; font-family:'Roboto',Arial,sans-serif; color:#27272a;">

              <h1 style="margin:0 0 18px; font-size:23px; line-height:1.4; font-weight:600; color:#f4f4f5;">
                Reset your password
              </h1>

              <p style="margin:0 0 14px; font-size:15px; line-height:1.7; color:#a1a1aa;">
                We received a request to reset the password associated with your QuestAI account.
              </p>

              <p style="margin:0 0 26px; font-size:15px; line-height:1.7; color:#a1a1aa;">
                Account:
                <br>
                <span style="color:#e4e4e7; font-weight:500;">{{email}}</span>
              </p>

              <p style="margin:0 0 18px; font-size:14px; line-height:1.7; color:#a1a1aa;">
                Use the following code to reset your password:
              </p>

              <!-- OTP -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding:0 0 26px;">

                    <div style="display:inline-block; padding:17px 32px; background-color:#202629; border:1px solid #3f5e5b; border-radius:9px; color:#5EEAD4; font-family:'Roboto',Arial,sans-serif; font-size:30px; font-weight:700; letter-spacing:9px;">
                      {{otp}}
                    </div>

                  </td>
                </tr>
              </table>

              <p style="margin:0 0 14px; font-size:13px; line-height:1.7; color:#a1a1aa;">
                This password reset code is valid for <strong style="color:#e4e4e7;">15 minutes</strong>.
              </p>

              <p style="margin:0; font-size:13px; line-height:1.7; color:#71717a;">
                If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:22px 24px; border-top:1px solid #303438;">

              <p style="margin:0; font-family:'Roboto',Arial,sans-serif; font-size:12px; line-height:1.6; color:#71717a;">
                This is an automated message from QuestAI.
              </p>

              <p style="margin:7px 0 0; font-family:'Roboto',Arial,sans-serif; font-size:11px; color:#52525b;">
                &copy; QuestAI. All rights reserved.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;
