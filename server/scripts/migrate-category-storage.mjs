import { migrateLocalImageStorage } from "./migrate-local-image-storage.mjs";

await migrateLocalImageStorage({
  tableName: "categories",
  bucketName: "categories",
  imageFolder: "category-images",
  entityName: "category",
  entityLabel: "Category",
  commandName: "storage:migrate-categories",
  journalFilename: "category-storage-migration.json",
  invalidIdMessage: "Apply the integer category key migration before migrating storage.",
});
