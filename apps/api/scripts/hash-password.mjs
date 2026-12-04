// Prints an ADMIN_PASSWORD_HASH for the CMS. The password is read from the terminal, never from argv,
// so it does not end up in shell history.
import { createInterface } from "node:readline";
import { hashPassword } from "../src/admin/admin.auth.ts";

const MIN_PASSWORD_LENGTH = 12;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
// Hide what is typed after the prompt.
rl._writeToOutput = (text) => {
  if (text.startsWith("CMS password")) process.stdout.write(text);
};

rl.question("CMS password: ", (password) => {
  rl.close();
  process.stdout.write("\n");
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }
  console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`);
});
