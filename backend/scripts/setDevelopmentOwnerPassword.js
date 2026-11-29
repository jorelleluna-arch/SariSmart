
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

const bcrypt = require("bcryptjs");
const db = require("../config/db");

async function main() {
  const rl = readline.createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    const password = await rl.question(
      "Enter your new development owner password: "
    );

    const confirmation = await rl.question(
      "Confirm your new password: "
    );

    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    if (
      Buffer.byteLength(password, "utf8") < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(
        "Password must be at least 8 characters and no more than 72 bytes."
      );
    }

    // Find the existing development owner
    const [owners] = await db.execute(
      `SELECT id FROM users
       WHERE email = ?
         AND role = 'owner'`,
      ["dev-owner@sarismart.local"]
    );

    if (owners.length === 0) {
      throw new Error("Development owner account not found.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Update the existing account without changing its ID
    await db.execute(
      "UPDATE users SET password_hash = ? WHERE id = ?",
      [passwordHash, owners[0].id]
    );

    console.log("\nDevelopment owner password updated!");
    console.log("Owner ID:", owners[0].id);
    console.log("Email: dev-owner@sarismart.local");

  } finally {
    rl.close();
  }
}

main()
  .catch((error) => {
    console.error("\nSetup error:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });
