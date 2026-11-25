import fs from "fs";
import path from "path";
import {
  createDocument,
  getDocumentsForUserService,
  deleteDocumentById,
  addHistory,
} from "../service/documentService.js";
import { ingestDocument } from "../service/ai/ingestionService.js";
import { extractText } from "../utils/extractText.js";
import { getAllCases } from "./caseController.js";
import {
  getAccessibleCase,
  getAccessibleDocument,
} from "../utils/caseAccess.js";

// Runs before multer so no file is written for a case the user can't access
export const checkUploadCaseAccess = async (req, res, next) => {
  try {
    const caseItem = await getAccessibleCase(req.user, req.params.id);
    if (!caseItem) return res.status(404).json({ message: "Case not found" });
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const uploadDocumentController = async (req, res) => {
  try {
    const file = req.file;
    const caseId = req.params.id;
    if (!file) return res.status(400).json({ message: "No file uploaded" });

    const doc = await createDocument({
      fileName: file.originalname,
      caseId: caseId,
      filePath: file.path,
      uploadedBy: req.user.id,
      fileSize: file.size,
      fileType: file.fileType,
      // extractedText,
      history: [{ action: "Uploaded", date: new Date() }],
    });
    const extractedText = await extractText(file.path);
    // Indexing runs in the background; log failures instead of crashing the server.
    ingestDocument(doc._id, extractedText).catch((err) =>
      console.error("Document ingestion failed:", err),
    );

    res.status(201).json({ message: "Document uploaded", doc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getDocumentController = async (req, res) => {
  try {
    const documents = await getDocumentsForUserService(req.user);

    res.json(documents);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: err.message });
  }
};

export const downloadDocumentController = async (req, res) => {
  try {
    const doc = await getAccessibleDocument(req.user, req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });

    const filePath = path.resolve(doc.filePath);
    return res.download(filePath, doc.fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteDocumentController = async (req, res) => {
  try {
    const doc = await getAccessibleDocument(req.user, req.params.id);
    if (!doc) return res.status(404).json({ message: "Not found" });

    fs.unlinkSync(doc.filePath);

    await deleteDocumentById(req.params.id);

    res.json({ message: "Document deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
