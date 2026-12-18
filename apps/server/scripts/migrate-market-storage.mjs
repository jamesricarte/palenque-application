import { migrateLocalImageStorage } from "./migrate-local-image-storage.mjs";

await migrateLocalImageStorage({
  tableName: "markets",
  bucketName: "markets",
  imageFolder: "market-images",
  entityName: "market",
  entityLabel: "Market",
  commandName: "storage:migrate-markets",
  journalFilename: "market-storage-migration.json",
  invalidIdMessage: "A valid integer market ID is required before migrating storage.",
});
