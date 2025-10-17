import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(
  suppliedPassword: string,
  storedPassword: string,
): Promise<boolean> {
  // Handle invalid password format (missing salt)
  if (!storedPassword || !storedPassword.includes(".")) {
    console.error("Invalid stored password format - missing salt");
    return false;
  }
  
  const [hashedPassword, salt] = storedPassword.split(".");
  
  // Extra validation to ensure salt exists
  if (!salt || !hashedPassword) {
    console.error("Invalid stored password format - incomplete hash or salt");
    return false;
  }
  
  const buf = (await scryptAsync(suppliedPassword, salt, 64)) as Buffer;
  return buf.toString("hex") === hashedPassword;
}
