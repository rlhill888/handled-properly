import "server-only";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";

const region = process.env.AWS_REGION ?? "us-east-1";

// Deployed on Vercel, AWS_ROLE_ARN is set: the function's short-lived Vercel
// OIDC token is exchanged (sts:AssumeRoleWithWebIdentity) for temporary
// credentials of an IAM role that may only send from SES_FROM_EMAIL, so no
// AWS keys are stored anywhere. Locally it is unset and the SDK's default
// credential chain uses AWS_PROFILE.
const roleArn = process.env.AWS_ROLE_ARN;

const client = new SESv2Client({
  region,
  ...(roleArn && {
    credentials: awsCredentialsProvider({ roleArn, clientConfig: { region } }),
  }),
});

// SES v2 has no single call that sends distinct content to many
// recipients — SendBulkEmail exists but requires a saved template, which
// is out of scope until #14. Looping individual sends is fine at this
// admin-only, low-volume scale.
export async function sendEmail(input: { to: string; subject: string; bodyHtml: string }) {
  const from = process.env.SES_FROM_EMAIL;
  if (!from) throw new Error("SES_FROM_EMAIL is not configured.");

  await client.send(
    new SendEmailCommand({
      FromEmailAddress: from,
      Destination: { ToAddresses: [input.to] },
      Content: {
        Simple: {
          Subject: { Data: input.subject, Charset: "UTF-8" },
          Body: { Html: { Data: input.bodyHtml, Charset: "UTF-8" } },
        },
      },
    })
  );
}
