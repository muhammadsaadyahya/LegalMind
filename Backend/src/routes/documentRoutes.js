import express from "express";
import { auth } from "../middlewares/authMiddleware.js";
import { uploadDocument } from "../utils/uploadDocuments.js";
import {
  uploadDocumentController,
  getDocumentController,
  downloadDocumentController,
  deleteDocumentController,
  checkUploadCaseAccess,
} from "../controllers/documentController.js";

const router = express.Router();

// The frontend opens downloads with window.open(...?token=...), which cannot
// send an Authorization header, so accept the token from the query here only.
const tokenFromQuery = (req, res, next) => {
  if (!req.headers.authorization && req.query.token) {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
};

router.post(
  "/upload/:id",
  auth,
  checkUploadCaseAccess,
  uploadDocument.single("file"),
  uploadDocumentController
);

router.get("/", auth, getDocumentController);

router.get("/download/:id", tokenFromQuery, auth, downloadDocumentController);

router.delete("/:id", auth, deleteDocumentController);

export default router;
