import crypto from "crypto";

export default function generarNfcCode() {
  return "CTR_" + crypto.randomBytes(4).toString("hex").toUpperCase();
}