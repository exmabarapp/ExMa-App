/* Entschlüsselt sicherung.enc (siehe scripts/sicherung.mjs): BACKUP_KEY=… node scripts/entschluesseln.mjs sicherung.enc > sicherung.json */
import { readFileSync } from "node:fs";
import { scryptSync, createDecipheriv } from "node:crypto";
const b = readFileSync(process.argv[2] || "sicherung.enc");
if (b.subarray(0, 5).toString() !== "EXMA1") throw new Error("Keine EXMA-Sicherung");
const salz = b.subarray(5, 21), iv = b.subarray(21, 33), tag = b.subarray(33, 49), daten = b.subarray(49);
const d = createDecipheriv("aes-256-gcm", scryptSync(process.env.BACKUP_KEY, salz, 32), iv); d.setAuthTag(tag);
process.stdout.write(Buffer.concat([d.update(daten), d.final()]));
