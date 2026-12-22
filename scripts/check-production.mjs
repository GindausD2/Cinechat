import "dotenv/config";
import { productionConfigErrors } from "./production-config.mjs";
const errors = productionConfigErrors(process.env);
if (errors.length) { for (const error of errors) console.error(error); process.exit(1); }
console.log("Production configuration checks passed. Provider connectivity, sender ownership, legal review and physical devices require separate verification.");
