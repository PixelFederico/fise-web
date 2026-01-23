import { importPKCS8, exportJWK } from "jose";
import { readFileSync } from "fs";

const keyFile = readFileSync("./private/key.pem", "utf-8");

export async function getPrivateJWK() {
   return await importPKCS8(keyFile, "EdDSA");
}

export async function getPublicJWK() {
   const jwk = await importPKCS8(keyFile, "EdDSA", {
      extractable: true,
   });
   const jwkExport = await exportJWK(jwk);

   return { ...jwkExport, d: undefined };
}
