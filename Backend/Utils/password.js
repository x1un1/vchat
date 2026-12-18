const {
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(scryptCallback);

const KEY_LENGTH = 64;

const SCRYPT_OPTIONS = {
  N: 2 ** 15,
  r: 8,
  p: 3,
  maxmem: 64 * 1024 * 1024,
};

const hashPassword = async (password) => {
  const salt = randomBytes(16).toString("hex");

  const derivedKey = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);

  return [
    "scrypt",
    SCRYPT_OPTIONS.N,
    SCRYPT_OPTIONS.r,
    SCRYPT_OPTIONS.p,
    salt,
    derivedKey.toString("hex"),
  ].join("$");
};

const verifyPassword = async (password, storedPassword) => {
  const [algorithm, n, r, p, salt, storedHash] = storedPassword.split("$");

  if (algorithm !== "scrypt" || !n || !r || !p || !salt || !storedHash) {
    return false;
  }

  const storedKey = Buffer.from(storedHash, "hex");

  const derivedKey = await scrypt(password, salt, storedKey.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });

  return (
    storedKey.length === derivedKey.length &&
    timingSafeEqual(storedKey, derivedKey)
  );
};

module.exports = {
  hashPassword,
  verifyPassword,
};
